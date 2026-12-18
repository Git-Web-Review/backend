import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, UserRole, type User } from "@prisma/client";
import { AppException } from "../common/app.exception";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ErrorCode } from "../common/error-code.enum";
import { PrismaService } from "../prisma/prisma.service";
import { GitwebMetadataService } from "../reviews/gitweb/gitweb-metadata.service";
import { toUserSummary, userSummarySelect } from "../reviews/review-queries";
import { CreateSnapshotDto } from "./dto/create-snapshot.dto";
import {
  SnapshotResponseDto,
  SnapshotSummaryResponseDto,
} from "./dto/snapshot-response.dto";
import { SNAPSHOT_TTL_MS, snapshotContent } from "./snapshot-content";

const summarySelect = {
  id: true,
  title: true,
  gitwebUrl: true,
  sourceProject: true,
  sourceBranch: true,
  ownerId: true,
  owner: { select: userSummarySelect },
  createdAt: true,
  lastAccessedAt: true,
} as const;

type SnapshotRow = {
  id: string;
  title: string;
  gitwebUrl: string | null;
  sourceProject: string | null;
  sourceBranch: string | null;
  owner: Parameters<typeof toUserSummary>[0];
  createdAt: Date;
  lastAccessedAt: Date;
};

const toSummary = (row: SnapshotRow): SnapshotSummaryResponseDto => ({
  id: row.id,
  title: row.title,
  gitwebUrl: row.gitwebUrl,
  sourceProject: row.sourceProject,
  sourceBranch: row.sourceBranch,
  owner: toUserSummary(row.owner),
  createdAt: row.createdAt,
  expiresAt: new Date(row.lastAccessedAt.getTime() + SNAPSHOT_TTL_MS),
});

const notFound = () =>
  new AppException(
    ErrorCode.SNAPSHOT_NOT_FOUND,
    HttpStatus.NOT_FOUND,
    "Snapshot not found: it may have expired after a week without visits",
  );

/** Saved commits and patches, readable by any signed-in user with the link. */
@Injectable()
export class SnapshotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gitwebMetadata: GitwebMetadataService,
  ) {}

  async create(
    user: User,
    dto: CreateSnapshotDto,
  ): Promise<SnapshotSummaryResponseDto> {
    if (!dto.gitwebUrl === !dto.content?.trim()) {
      throw new AppException(
        ErrorCode.UNKNOWN_ERROR,
        HttpStatus.BAD_REQUEST,
        "Give either a git-web link or pasted content",
      );
    }

    const data = dto.gitwebUrl
      ? await this.fromLink(dto.gitwebUrl)
      : {
          title: dto.title?.trim() || "Patch",
          content: dto.content ?? "",
        };
    const row = await this.prisma.snapshot.create({
      data: { ...data, ownerId: user.id },
      select: summarySelect,
    });
    return toSummary(row);
  }

  private async fromLink(gitwebUrl: string) {
    const { metadata, commits } =
      await this.gitwebMetadata.linkCommits(gitwebUrl);
    const branch = metadata.sourceBranch ?? "master";
    return {
      title:
        commits.length === 1
          ? commits[0].title
          : `${branch} (${commits.length} commits)`,
      gitwebUrl,
      sourceProject: metadata.sourceProject,
      sourceBranch: metadata.sourceBranch,
      content: snapshotContent(commits),
    };
  }

  /** Opening a snapshot pushes its deletion back by a week. */
  async getOne(id: string): Promise<SnapshotResponseDto> {
    const row = await this.prisma.snapshot
      .update({
        where: { id },
        data: { lastAccessedAt: new Date() },
        select: { ...summarySelect, content: true },
      })
      .catch((error: unknown) => {
        throw error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2025"
          ? notFound()
          : error;
      });
    return { ...toSummary(row), content: row.content };
  }

  async listOwn(user: User): Promise<SnapshotSummaryResponseDto[]> {
    const rows = await this.prisma.snapshot.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: summarySelect,
    });
    return rows.map(toSummary);
  }

  async delete(user: User, id: string): Promise<DeletionResponseDto> {
    const row = await this.prisma.snapshot.findUnique({
      where: { id },
      select: { ownerId: true },
    });
    if (!row) {
      throw notFound();
    }
    if (row.ownerId !== user.id && user.role !== UserRole.ADMIN) {
      throw new AppException(
        ErrorCode.ROLE_FORBIDDEN,
        HttpStatus.FORBIDDEN,
        "Only the snapshot's author can delete it",
      );
    }
    await this.prisma.snapshot.delete({ where: { id } });
    return { id, deleted: true };
  }

  /** Deletes the snapshots nobody opened for a week. */
  async purgeExpired(): Promise<number> {
    const { count } = await this.prisma.snapshot.deleteMany({
      where: { lastAccessedAt: { lt: new Date(Date.now() - SNAPSHOT_TTL_MS) } },
    });
    return count;
  }
}
