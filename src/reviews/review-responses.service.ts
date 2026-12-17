import { Injectable } from "@nestjs/common";
import type { GitwebUrlRule } from "@prisma/client";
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
    // The snapshot holds the whole diff again, already sent as `gitDiff`.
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
      gitDiff: withoutPatches(gitDiffFromSnapshot(gitwebSnapshot)),
      owner: toUserSummary(review.owner),
      commits: review.commits.map((commit) => ({
        ...commit,
        gitDiff: withoutPatches(gitDiffFromJson(commit.gitDiff)),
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
   * The diff of one commit, patches included. A review of a single commit
   * without a diff of its own shows the diff of the whole review.
   */
  commitDiff(
    review: ReviewWithRelations,
    commitId: string,
  ): ReviewDiffResponseDto {
    const diff = gitDiffFromJson(findCommitOrThrow(review, commitId).gitDiff);
    return diff.files.length || review.commits.length > 1
      ? diff
      : gitDiffFromSnapshot(review.gitwebSnapshot);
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
