import { HttpStatus, Injectable } from "@nestjs/common";
import { ReviewCommentSide, UserRole, type User } from "@prisma/client";
import { AppException } from "../common/app.exception";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ErrorCode } from "../common/error-code.enum";
import { PrismaService } from "../prisma/prisma.service";
import { toUserSummary, userSummarySelect } from "../reviews/review-queries";
import { SnippetNotificationsService } from "./snippet-notifications.service";
import {
  CreateSnippetCommentDto,
  SnippetCommentResponseDto,
} from "./dto/snippet-comment.dto";

const commentInclude = {
  author: { select: userSummarySelect },
  doneBy: { select: userSummarySelect },
  thread: {
    include: { doneBy: { select: userSummarySelect } },
  },
} as const;

type CommentRow = {
  id: string;
  threadId: string | null;
  commitHash: string | null;
  filePath: string | null;
  lineNumber: number | null;
  side: ReviewCommentSide;
  message: string;
  done: boolean;
  doneAt: Date | null;
  createdAt: Date;
  author: Parameters<typeof toUserSummary>[0];
  doneBy: Parameters<typeof toUserSummary>[0] | null;
  thread:
    | (Omit<CommentRow, "author" | "doneBy" | "thread"> & {
        doneBy: Parameters<typeof toUserSummary>[0] | null;
      })
    | null;
};

/** A message carries its thread's location and resolved state. */
const toResponse = (row: CommentRow): SnippetCommentResponseDto => {
  const root = row.thread ?? row;
  return {
    id: row.id,
    commentId: root.id,
    commitHash: root.commitHash,
    filePath: root.filePath,
    lineNumber: root.lineNumber,
    side: root.side,
    author: toUserSummary(row.author),
    done: root.done,
    doneBy: root.doneBy ? toUserSummary(root.doneBy) : null,
    doneAt: root.doneAt,
    message: row.message,
    createdAt: row.createdAt,
  };
};

const notFound = () =>
  new AppException(
    ErrorCode.COMMENT_NOT_FOUND,
    HttpStatus.NOT_FOUND,
    "Comment not found",
  );

const forbidden = (message: string) =>
  new AppException(ErrorCode.ROLE_FORBIDDEN, HttpStatus.FORBIDDEN, message);

/** Threads on the lines and files of a snippet, open to every signed-in user. */
@Injectable()
export class SnippetCommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: SnippetNotificationsService,
  ) {}

  async list(snippetId: string): Promise<SnippetCommentResponseDto[]> {
    await this.snippetOrThrow(snippetId);
    const rows = await this.prisma.snippetComment.findMany({
      where: { snippetId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: commentInclude,
    });
    return rows.map(toResponse);
  }

  async create(
    user: User,
    snippetId: string,
    dto: CreateSnippetCommentDto,
  ): Promise<SnippetCommentResponseDto> {
    await this.snippetOrThrow(snippetId);
    const row = await this.prisma.snippetComment.create({
      data: {
        snippetId,
        authorId: user.id,
        commitHash: dto.commitHash ?? null,
        filePath: dto.filePath,
        lineNumber: dto.lineNumber ?? null,
        side: dto.side ?? ReviewCommentSide.AFTER,
        message: dto.message.trim(),
      },
      include: commentInclude,
    });
    await this.notifications.notifyComment(
      { ...row, snippetId },
      row.id,
      row.message,
      null,
      user.id,
    );
    await this.notifications.publishUpdated(snippetId);
    return toResponse(row);
  }

  async reply(
    user: User,
    snippetId: string,
    threadId: string,
    message: string,
  ): Promise<SnippetCommentResponseDto> {
    const comment = await this.commentOrThrow(snippetId, threadId);
    const root = comment.threadId
      ? await this.commentOrThrow(snippetId, comment.threadId)
      : comment;
    const row = await this.prisma.snippetComment.create({
      data: {
        snippetId,
        threadId: root.id,
        authorId: user.id,
        message: message.trim(),
      },
      include: commentInclude,
    });
    await this.notifications.notifyComment(
      root,
      row.id,
      row.message,
      null,
      user.id,
    );
    await this.notifications.publishUpdated(snippetId);
    return toResponse(row);
  }

  async updateMessage(
    user: User,
    snippetId: string,
    commentId: string,
    message: string,
  ): Promise<SnippetCommentResponseDto> {
    const comment = await this.commentOrThrow(snippetId, commentId);
    if (comment.authorId !== user.id) {
      throw forbidden("Only its author can edit a comment");
    }
    const row = await this.prisma.snippetComment.update({
      where: { id: commentId },
      data: { message: message.trim() },
      include: commentInclude,
    });
    const root = comment.threadId
      ? await this.commentOrThrow(snippetId, comment.threadId)
      : comment;
    await this.notifications.notifyComment(
      root,
      row.id,
      row.message,
      comment.message,
      user.id,
    );
    await this.notifications.publishUpdated(snippetId);
    return toResponse(row);
  }

  /** Deleting the first message of a thread deletes the thread. */
  async delete(
    user: User,
    snippetId: string,
    commentId: string,
  ): Promise<DeletionResponseDto> {
    const comment = await this.commentOrThrow(snippetId, commentId);
    if (comment.authorId !== user.id && user.role !== UserRole.ADMIN) {
      throw forbidden("Only its author can delete a comment");
    }
    await this.prisma.snippetComment.delete({ where: { id: commentId } });
    await this.notifications.publishUpdated(snippetId);
    return { id: commentId, deleted: true };
  }

  /** Anyone who reads the snippet resolves or reopens a thread. */
  async setDone(
    user: User,
    snippetId: string,
    threadId: string,
    done: boolean,
  ): Promise<SnippetCommentResponseDto> {
    const root = await this.commentOrThrow(snippetId, threadId);
    if (root.threadId) {
      throw notFound();
    }
    const row = await this.prisma.snippetComment.update({
      where: { id: threadId },
      data: done
        ? { done, doneById: user.id, doneAt: new Date() }
        : { done, doneById: null, doneAt: null },
      include: commentInclude,
    });
    await this.notifications.notifyResolved(root, done, user.id);
    await this.notifications.publishUpdated(snippetId);
    return toResponse(row);
  }

  private async snippetOrThrow(snippetId: string) {
    const snippet = await this.prisma.snippet.findUnique({
      where: { id: snippetId },
      select: { ownerId: true },
    });
    if (!snippet) {
      throw new AppException(
        ErrorCode.SNIPPET_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        "Snippet not found",
      );
    }
    return snippet;
  }

  private async commentOrThrow(snippetId: string, commentId: string) {
    const comment = await this.prisma.snippetComment.findUnique({
      where: { id: commentId },
    });
    if (!comment || comment.snippetId !== snippetId) {
      throw notFound();
    }
    return comment;
  }
}
