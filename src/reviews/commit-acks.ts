/**
 * A commit is acked once every reviewer of the review acked it: one ack out
 * of several reviewers leaves it under review.
 */
export function ackedByAllReviewers(
  commit: { acks: { userId: string }[] },
  reviewers: { userId: string }[],
): boolean {
  return (
    reviewers.length > 0 &&
    reviewers.every((reviewer) =>
      commit.acks.some((ack) => ack.userId === reviewer.userId),
    )
  );
}
