import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewPayload, userLabel } from "./review-notification-payload.ts";

const user = (
  email: string,
  nickname: string | null = null,
  hostname = "",
) => ({
  email,
  hostname,
  settings: nickname === null ? null : { nickname },
});

const review = {
  id: "r1",
  title: "Fix login",
  description: "x".repeat(1200),
  gitwebLog: null as string | null,
  status: "IN_REVIEW",
  version: 2,
  gitwebUrl: "https://git/?p=a.git",
  gitwebTitle: null,
  sourceProject: "auth",
  sourceBranch: "main",
  sourceCommit: "abc",
  owner: user("ci@service.local", "CI bot"),
  reviewers: [
    { userId: "alice", user: user("alice@x", "alice") },
    { userId: "bob", user: user("bob@x", null, "bob-host") },
    { userId: "carol", user: user("carol@x") },
  ],
  commits: [
    {
      rawMessage: "fix: first\n\nBody",
      acks: [{ userId: "alice" }, { userId: "bob" }],
    },
    { rawMessage: "fix: second", acks: [{ userId: "alice" }] },
  ],
};

test("a user is named by nickname, then hostname, then email", () => {
  assert.equal(userLabel(user("a@x", "nick", "host")), "nick");
  assert.equal(userLabel(user("a@x", "", "host")), "host");
  assert.equal(userLabel(user("a@x")), "a@x");
});

test("the payload carries the review summary", () => {
  const payload = reviewPayload(review);
  assert.equal(payload.ownerName, "CI bot");
  assert.equal(payload.status, "IN_REVIEW");
  assert.equal(payload.version, 2);
  assert.equal(payload.reviewCommitCount, 2);
  assert.equal(payload.description?.length, 1003);
  assert.deepEqual(payload.reviewers, [
    { name: "alice", ackedCount: 2, done: true },
    { name: "bob-host", ackedCount: 1, done: false },
    { name: "carol@x", ackedCount: 0, done: false },
  ]);
});

test("without a description, the git-web log then the first commit stand in", () => {
  const blank = { ...review, description: "  " };
  assert.equal(
    reviewPayload({ ...blank, gitwebLog: "log" }).description,
    "log",
  );
  assert.equal(reviewPayload(blank).description, "fix: first\n\nBody");
  assert.equal(reviewPayload({ ...blank, commits: [] }).description, null);
});
