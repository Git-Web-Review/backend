import { Injectable } from "@nestjs/common";
import type { GitwebUrlRule, Prisma } from "@prisma/client";
import { GitwebUrlRulesService } from "../gitweb-url-rules/gitweb-url-rules.service";
import { PrismaService } from "../prisma/prisma.service";
import { projectOwnerIdsFor } from "../project-owners/project-owners.service";
import { ReviewCommentResponseDto } from "./dto/review-comment-response.dto";
import { ReviewResponseDto } from "./dto/review-response.dto";
import { ReviewDiffResponseDto } from "./dto/review-diff-file-response.dto";
import {
  gitDiffFromJson,
  gitDiffFromSnapshot,
  withoutPatches,
} from "./git/git-diff";
import { findCommitOrThrow } from "./review-access";
import { mentionedUserIds } from "./mentions";
import {
  mentionedUsersById,
  toUserSummary,
  type ReviewCommentWithMessages,
  type ReviewWithAccess,
  type ReviewWithRelations,
} from "./review-queries";

/** Turns review and comment records into the API response shapes. */
/**
 * The diff of a commit. A review of a single commit without a diff of its
 * own shows the diff of the whole review, kept in its gitweb snapshot.
 */
function commitGitDiff(
  commitCount: number,
  gitDiff: Prisma.JsonValue,
  gitwebSnapshot: Prisma.JsonValue,
): ReviewDiffResponseDto {
  const diff = gitDiffFromJson(gitDiff);
  return diff.files.length || commitCount > 1
    ? diff
    : gitDiffFromSnapshot(gitwebSnapshot);
}

@Injectable()
export class ReviewResponsesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gitwebUrlRules: GitwebUrlRulesService,
  ) {}

  async toResponse(
    review: ReviewWithRelations | ReviewWithAccess,
    gitwebUrlRules?: GitwebUrlRule[],
  ): Promise<ReviewResponseDto> {
    // The snapshot holds the whole diff again, sent per commit instead.
    const {
      gitwebRawHtml: _gitwebRawHtml,
      gitwebSnapshot,
      ...reviewWithoutRawHtml
    } = review;

    return {
      ...reviewWithoutRawHtml,
      projectOwnerIds:
        "projectOwnerIds" in review
          ? review.projectOwnerIds
          : await projectOwnerIdsFor(this.prisma, review.sourceProject),
      gitwebProjectUrl: await this.gitwebUrlRules.gitwebProjectUrl(
        review.gitwebUrl,
        gitwebUrlRules,
      ),
      gitwebRawHtml: null,
      gitwebSnapshot: null,
      owner: toUserSummary(review.owner),
      commits: review.commits.map((commit) => ({
        ...commit,
        gitDiff: withoutPatches(
          commitGitDiff(review.commits.length, commit.gitDiff, gitwebSnapshot),
        ),
        acks: commit.acks.map((ack) => ({
          ...ack,
          user: toUserSummary(ack.user),
        })),
      })),
      reviewers: review.reviewers.map((reviewer) => ({
        ...reviewer,
        user: toUserSummary(reviewer.user),
      })),
    };
  }

  /**
   * The diff of one commit, patches included: of the files at `paths`, or of
   * every file without them.
   */
  commitDiff(
    review: ReviewWithRelations,
    commitId: string,
    paths: string[],
  ): ReviewDiffResponseDto {
    const { files } = commitGitDiff(
      review.commits.length,
      findCommitOrThrow(review, commitId).gitDiff,
      review.gitwebSnapshot,
    );
    return {
      files: paths.length
        ? files.filter((file) => paths.includes(file.path))
        : files,
    };
  }

  async toCommentResponses(
    comments: ReviewCommentWithMessages[],
  ): Promise<ReviewCommentResponseDto[]> {
    const usersById = await mentionedUsersById(
      this.prisma,
      comments.flatMap((comment) =>
        comment.messages.map((message) => message.message),
      ),
    );

    return comments.flatMap((comment) =>
      comment.messages.map((message) => ({
        id: message.id,
        commentId: comment.id,
        commentNumber: comment.number,
        reviewId: comment.reviewId,
        commitHash: comment.commitHash,
        filePath: comment.filePath,
        lineNumber: comment.lineNumber,
        side: comment.side,
        author: toUserSummary(message.from),
        done: comment.done,
        doneBy: comment.doneBy ? toUserSummary(comment.doneBy) : null,
        doneAt: comment.doneAt,
        message: message.message,
        mentions: mentionedUserIds(message.message).flatMap((userId) => {
          const mentionedUser = usersById.get(userId);
          return mentionedUser ? [toUserSummary(mentionedUser)] : [];
        }),
        createdAt: message.createdAt,
      })),
    );
  }
}
