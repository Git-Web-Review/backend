import assert from "node:assert/strict";
import { test } from "node:test";
import { ackedByAllReviewers } from "./commit-acks.ts";

const reviewers = [{ userId: "alice" }, { userId: "bob" }];
const acks = (...userIds: string[]) => ({
  acks: userIds.map((userId) => ({ userId })),
});

test("a commit acked by every reviewer is acked", () => {
  assert.equal(ackedByAllReviewers(acks("bob", "alice"), reviewers), true);
});

test("a commit acked by some reviewers only is not acked", () => {
  assert.equal(ackedByAllReviewers(acks("alice"), reviewers), false);
  assert.equal(ackedByAllReviewers(acks(), reviewers), false);
});

test("an ack from someone no longer reviewing does not count", () => {
  assert.equal(ackedByAllReviewers(acks("alice", "carol"), reviewers), false);
});

test("a review without reviewers is never acked", () => {
  assert.equal(ackedByAllReviewers(acks("alice"), []), false);
});
