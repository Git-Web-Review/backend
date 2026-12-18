import { Injectable } from "@nestjs/common";
import { NotificationType, Prisma } from "@prisma/client";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";
import { reviewRecipients } from "../reviews/comment-recipients";
import { mentionedUserIds, replaceMentions } from "../reviews/mentions";
import { userLabel } from "../reviews/review-notification-payload";
import { userSummarySelect } from "../reviews/review-queries";

type ThreadRoot = {
  id: string;
  snippetId: string;
  commitHash: string | null;
  filePath: string | null;
  lineNumber: number | null;
  side: string;
};

/** How long a page that opened a snippet keeps getting its live updates. */
const VIEWER_TTL_MS = 12 * 60 * 60 * 1000;

/**
 * Snippet comments reach people the way review comments do: the same
 * notification types (so IRC, mail and webhooks relay them), with a
 * `snippetId` instead of a `reviewId`. Every change is also pushed live to
 * the pages that show the snippet.
 */
@Injectable()
export class SnippetNotificationsService {
  // ponytail: per-process memory, lost on restart and not shared between
  // backend replicas; move to Redis if the backend ever scales out.
  private readonly viewers = new Map<string, Map<string, number>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** A user opened the snippet: their pages get its live updates. */
  viewed(snippetId: string, userId: string): void {
    const users = this.viewers.get(snippetId) ?? new Map<string, number>();
    users.set(userId, Date.now());
    this.viewers.set(snippetId, users);
  }

  /** Tells the pages showing the snippet to reload its comments. */
  async publishUpdated(snippetId: string): Promise<void> {
    const [snippet, authors] = await Promise.all([
      this.prisma.snippet.findUnique({
        where: { id: snippetId },
        select: { ownerId: true },
      }),
      this.prisma.snippetComment.findMany({
        where: { snippetId },
        distinct: ["authorId"],
        select: { authorId: true },
      }),
    ]);
    const now = Date.now();
    const viewers = [...(this.viewers.get(snippetId) ?? [])]
      .filter(([, seenAt]) => now - seenAt < VIEWER_TTL_MS)
      .map(([userId]) => userId);
    const userIds = new Set([
      ...(snippet ? [snippet.ownerId] : []),
      ...authors.map((row) => row.authorId),
      ...viewers,
    ]);
    await this.notifications.publishRealtime([...userIds], "SNIPPET_UPDATED", {
      snippetId,
    });
  }

  /**
   * A new thread or a reply: the users it newly mentions get COMMENT_MENTION;
   * the snippet's owner and the thread's other authors get COMMENT_RECEIVED.
   */
  async notifyComment(
    root: ThreadRoot,
    messageId: string,
    message: string,
    previousMessage: string | null,
    actorId: string,
  ): Promise<void> {
    const base = await this.basePayload(root, actorId);
    if (!base) {
      return;
    }
    const payload = {
      ...base,
      messageId,
      isReply: messageId !== root.id,
      commentExcerpt: await this.excerpt(message),
    };

    const already = new Set(
      previousMessage === null ? [] : mentionedUserIds(previousMessage),
    );
    const mentionCandidates = mentionedUserIds(message).filter(
      (userId) => userId !== actorId && !already.has(userId),
    );
    const mentioned = mentionCandidates.length
      ? (
          await this.prisma.user.findMany({
            where: { id: { in: mentionCandidates } },
            select: { id: true },
          })
        ).map((user) => user.id)
      : [];
    await Promise.all(
      mentioned.map((userId) =>
        this.notifications.createForUser(
          userId,
          NotificationType.COMMENT_MENTION,
          {
            ...payload,
            recipientRole: userId === base.ownerId ? "owner" : "participant",
          },
        ),
      ),
    );

    // An edit only tells the users it newly mentions.
    if (previousMessage !== null) {
      return;
    }
    const recipients = reviewRecipients({
      ownerId: base.ownerId,
      reviewerIds: [],
      threadAuthorIds: await this.threadAuthorIds(root.id),
      actorId,
      excludedIds: mentioned,
    });
    await this.send(recipients, NotificationType.COMMENT_RECEIVED, payload);
  }

  async notifyResolved(root: ThreadRoot, done: boolean, actorId: string) {
    const base = await this.basePayload(root, actorId);
    if (!base) {
      return;
    }
    const recipients = reviewRecipients({
      ownerId: base.ownerId,
      reviewerIds: [],
      threadAuthorIds: await this.threadAuthorIds(root.id),
      actorId,
    });
    await this.send(recipients, NotificationType.COMMENT_RESOLVED, {
      ...base,
      done,
    });
  }

  private async send(
    recipients: Map<string, string>,
    type: NotificationType,
    payload: Prisma.InputJsonObject,
  ) {
    await Promise.all(
      [...recipients].map(([userId, recipientRole]) =>
        this.notifications.createForUser(userId, type, {
          ...payload,
          recipientRole,
        }),
      ),
    );
  }

  private async threadAuthorIds(threadId: string): Promise<string[]> {
    const rows = await this.prisma.snippetComment.findMany({
      where: { OR: [{ id: threadId }, { threadId }] },
      select: { authorId: true },
    });
    return rows.map((row) => row.authorId);
  }

  /** What every snippet comment notification says, `ownerId` aside. */
  private async basePayload(root: ThreadRoot, actorId: string) {
    const [snippet, actor] = await Promise.all([
      this.prisma.snippet.findUnique({
        where: { id: root.snippetId },
        include: { owner: { select: userSummarySelect } },
      }),
      this.prisma.user.findUnique({
        where: { id: actorId },
        select: userSummarySelect,
      }),
    ]);
    if (!snippet) {
      return null;
    }
    return {
      ownerId: snippet.ownerId,
      snippetId: snippet.id,
      title: snippet.name ?? snippet.title,
      description: snippet.description,
      gitwebUrl: snippet.gitwebUrl,
      sourceProject: snippet.sourceProject,
      sourceBranch: snippet.sourceBranch,
      ownerEmail: snippet.owner.email,
      ownerName: userLabel(snippet.owner),
      commentId: root.id,
      commitHash: root.commitHash,
      filePath: root.filePath,
      lineNumber: root.lineNumber,
      side: root.side,
      actorEmail: actor?.email ?? null,
      actorNickname: actor?.settings?.nickname ?? null,
      actorName: actor ? userLabel(actor) : null,
    } satisfies Prisma.InputJsonObject;
  }

  /** A message as notifications quote it: mentions named, then cut short. */
  private async excerpt(message: string): Promise<string> {
    const ids = mentionedUserIds(message);
    const users = ids.length
      ? await this.prisma.user.findMany({
          where: { id: { in: ids } },
          select: userSummarySelect,
        })
      : [];
    const text = replaceMentions(
      message,
      new Map(users.map((user) => [user.id, userLabel(user)])),
    );
    return text.length > 300 ? `${text.slice(0, 300)}...` : text;
  }
}
