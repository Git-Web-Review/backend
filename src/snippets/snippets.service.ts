import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, UserRole, type User } from "@prisma/client";
import { AppException } from "../common/app.exception";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ErrorCode } from "../common/error-code.enum";
import { PrismaService } from "../prisma/prisma.service";
import { GitwebMetadataService } from "../reviews/gitweb/gitweb-metadata.service";
import { toUserSummary, userSummarySelect } from "../reviews/review-queries";
import { CreateSnippetDto } from "./dto/create-snippet.dto";
import {
  SnippetResponseDto,
  SnippetSummaryResponseDto,
} from "./dto/snippet-response.dto";
import { SnippetNotificationsService } from "./snippet-notifications.service";
import { SNIPPET_TTL_MS, snippetContent } from "./snippet-content";

const summarySelect = {
  id: true,
  title: true,
  name: true,
  description: true,
  repository: true,
  gitwebUrl: true,
  sourceProject: true,
  sourceBranch: true,
  ownerId: true,
  owner: { select: userSummarySelect },
  createdAt: true,
  lastAccessedAt: true,
} as const;

type SnippetRow = {
  id: string;
  title: string;
  name: string | null;
  description: string | null;
  repository: string | null;
  gitwebUrl: string | null;
  sourceProject: string | null;
  sourceBranch: string | null;
  owner: Parameters<typeof toUserSummary>[0];
  createdAt: Date;
  lastAccessedAt: Date;
};

const toSummary = (row: SnippetRow): SnippetSummaryResponseDto => ({
  id: row.id,
  title: row.title,
  name: row.name,
  description: row.description,
  repository: row.repository,
  gitwebUrl: row.gitwebUrl,
  sourceProject: row.sourceProject,
  sourceBranch: row.sourceBranch,
  owner: toUserSummary(row.owner),
  createdAt: row.createdAt,
  expiresAt: new Date(row.lastAccessedAt.getTime() + SNIPPET_TTL_MS),
});

const notFound = () =>
  new AppException(
    ErrorCode.SNIPPET_NOT_FOUND,
    HttpStatus.NOT_FOUND,
    "Snippet not found: it may have expired after a week without visits",
  );

/** Saved commits and patches, readable by any signed-in user with the link. */
@Injectable()
export class SnippetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gitwebMetadata: GitwebMetadataService,
    private readonly notifications: SnippetNotificationsService,
  ) {}

  async create(
    user: User,
    dto: CreateSnippetDto,
  ): Promise<SnippetSummaryResponseDto> {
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
    const row = await this.prisma.snippet.create({
      data: {
        ...data,
        name: dto.name?.trim() || null,
        description: dto.description?.trim() || null,
        repository:
          dto.repository?.trim() ||
          ("sourceProject" in data ? data.sourceProject : null),
        ownerId: user.id,
      },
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
      content: snippetContent(commits),
    };
  }

  /** Opening a snippet pushes its deletion back by a week. */
  async getOne(user: User, id: string): Promise<SnippetResponseDto> {
    const row = await this.prisma.snippet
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
    this.notifications.viewed(id, user.id);
    return { ...toSummary(row), content: row.content };
  }

  async listOwn(user: User): Promise<SnippetSummaryResponseDto[]> {
    const rows = await this.prisma.snippet.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: summarySelect,
    });
    return rows.map(toSummary);
  }

  async delete(user: User, id: string): Promise<DeletionResponseDto> {
    const row = await this.prisma.snippet.findUnique({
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
        "Only the snippet's author can delete it",
      );
    }
    await this.prisma.snippet.delete({ where: { id } });
    return { id, deleted: true };
  }

  /** Deletes the snippets nobody opened for a week. */
  async purgeExpired(): Promise<number> {
    const { count } = await this.prisma.snippet.deleteMany({
      where: { lastAccessedAt: { lt: new Date(Date.now() - SNIPPET_TTL_MS) } },
    });
    return count;
  }
}
