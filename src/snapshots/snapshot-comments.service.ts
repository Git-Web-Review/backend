import { HttpStatus, Injectable } from "@nestjs/common";
import { ReviewCommentSide, UserRole, type User } from "@prisma/client";
import { AppException } from "../common/app.exception";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ErrorCode } from "../common/error-code.enum";
import { PrismaService } from "../prisma/prisma.service";
import { toUserSummary, userSummarySelect } from "../reviews/review-queries";
import {
  CreateSnapshotCommentDto,
  SnapshotCommentResponseDto,
} from "./dto/snapshot-comment.dto";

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
const toResponse = (row: CommentRow): SnapshotCommentResponseDto => {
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

/** Threads on the lines and files of a snapshot, open to every signed-in user. */
@Injectable()
export class SnapshotCommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(snapshotId: string): Promise<SnapshotCommentResponseDto[]> {
    await this.snapshotOrThrow(snapshotId);
    const rows = await this.prisma.snapshotComment.findMany({
      where: { snapshotId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: commentInclude,
    });
    return rows.map(toResponse);
  }

  async create(
    user: User,
    snapshotId: string,
    dto: CreateSnapshotCommentDto,
  ): Promise<SnapshotCommentResponseDto> {
    await this.snapshotOrThrow(snapshotId);
    const row = await this.prisma.snapshotComment.create({
      data: {
        snapshotId,
        authorId: user.id,
        commitHash: dto.commitHash ?? null,
        filePath: dto.filePath,
        lineNumber: dto.lineNumber ?? null,
        side: dto.side ?? ReviewCommentSide.AFTER,
        message: dto.message.trim(),
      },
      include: commentInclude,
    });
    return toResponse(row);
  }

  async reply(
    user: User,
    snapshotId: string,
    threadId: string,
    message: string,
  ): Promise<SnapshotCommentResponseDto> {
    const root = await this.commentOrThrow(snapshotId, threadId);
    const row = await this.prisma.snapshotComment.create({
      data: {
        snapshotId,
        threadId: root.threadId ?? root.id,
        authorId: user.id,
        message: message.trim(),
      },
      include: commentInclude,
    });
    return toResponse(row);
  }

  async updateMessage(
    user: User,
    snapshotId: string,
    commentId: string,
    message: string,
  ): Promise<SnapshotCommentResponseDto> {
    const comment = await this.commentOrThrow(snapshotId, commentId);
    if (comment.authorId !== user.id) {
      throw forbidden("Only its author can edit a comment");
    }
    const row = await this.prisma.snapshotComment.update({
      where: { id: commentId },
      data: { message: message.trim() },
      include: commentInclude,
    });
    return toResponse(row);
  }

  /** Deleting the first message of a thread deletes the thread. */
  async delete(
    user: User,
    snapshotId: string,
    commentId: string,
  ): Promise<DeletionResponseDto> {
    const comment = await this.commentOrThrow(snapshotId, commentId);
    if (comment.authorId !== user.id && user.role !== UserRole.ADMIN) {
      throw forbidden("Only its author can delete a comment");
    }
    await this.prisma.snapshotComment.delete({ where: { id: commentId } });
    return { id: commentId, deleted: true };
  }

  /** Anyone who reads the snapshot resolves or reopens a thread. */
  async setDone(
    user: User,
    snapshotId: string,
    threadId: string,
    done: boolean,
  ): Promise<SnapshotCommentResponseDto> {
    const root = await this.commentOrThrow(snapshotId, threadId);
    if (root.threadId) {
      throw notFound();
    }
    const row = await this.prisma.snapshotComment.update({
      where: { id: threadId },
      data: done
        ? { done, doneById: user.id, doneAt: new Date() }
        : { done, doneById: null, doneAt: null },
      include: commentInclude,
    });
    return toResponse(row);
  }

  private async snapshotOrThrow(snapshotId: string) {
    const snapshot = await this.prisma.snapshot.findUnique({
      where: { id: snapshotId },
      select: { ownerId: true },
    });
    if (!snapshot) {
      throw new AppException(
        ErrorCode.SNAPSHOT_NOT_FOUND,
        HttpStatus.NOT_FOUND,
        "Snapshot not found",
      );
    }
    return snapshot;
  }

  private async commentOrThrow(snapshotId: string, commentId: string) {
    const comment = await this.prisma.snapshotComment.findUnique({
      where: { id: commentId },
    });
    if (!comment || comment.snapshotId !== snapshotId) {
      throw notFound();
    }
    return comment;
  }
}
