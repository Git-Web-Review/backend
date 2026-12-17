/**
 * What a review notification says about the review itself, as its Overview
 * tab shows it. Kept free of runtime imports so the relays' contract can be
 * tested without a database.
 */

type UserLike = {
  email: string;
  hostname: string;
  settings: { nickname: string | null } | null;
};

type ReviewLike = {
  id: string;
  title: string | null;
  description: string | null;
  gitwebLog: string | null;
  status: string;
  version: number;
  gitwebUrl: string;
  gitwebTitle: string | null;
  sourceProject: string | null;
  sourceBranch: string | null;
  sourceCommit: string | null;
  owner: UserLike;
  reviewers: { userId: string; user: UserLike }[];
  commits: { rawMessage: string; acks: { userId: string }[] }[];
};

const DESCRIPTION_MAX_LENGTH = 1000;

/** A user as the web pages name them: never a service account's email. */
export function userLabel(user: UserLike): string {
  return user.settings?.nickname || user.hostname || user.email;
}

/** Each reviewer and how many of the review's commits they acked. */
export function reviewerAckStates(review: ReviewLike) {
  return review.reviewers.map((reviewer) => {
    const ackedCount = review.commits.filter((commit) =>
      commit.acks.some((ack) => ack.userId === reviewer.userId),
    ).length;
    return {
      name: userLabel(reviewer.user),
      ackedCount,
      done: review.commits.length > 0 && ackedCount === review.commits.length,
    };
  });
}

/** The fields every review notification carries. */
export function reviewPayload(review: ReviewLike) {
  // The Overview tab falls back the same way when nobody wrote a description.
  const description =
    [review.description, review.gitwebLog, review.commits[0]?.rawMessage]
      .map((text) => text?.trim())
      .find(Boolean) ?? null;
  return {
    reviewId: review.id,
    title: review.title,
    description:
      description && description.length > DESCRIPTION_MAX_LENGTH
        ? `${description.slice(0, DESCRIPTION_MAX_LENGTH)}...`
        : description,
    status: review.status,
    version: review.version,
    gitwebUrl: review.gitwebUrl,
    ownerEmail: review.owner.email,
    ownerName: userLabel(review.owner),
    sourceProject: review.sourceProject,
    sourceBranch: review.sourceBranch,
    sourceCommit: review.sourceCommit,
    gitwebTitle: review.gitwebTitle,
    // `commitCount` already means "commits this event is about".
    reviewCommitCount: review.commits.length,
    reviewers: reviewerAckStates(review),
  };
}
