import assert from "node:assert/strict";
import { test } from "node:test";
import { snapshotContent } from "./snapshot-content.ts";

test("a link's commits are written as git log -p prints them", () => {
  const patch = "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-a\n+b\n";
  const content = snapshotContent([
    {
      hash: "a".repeat(40),
      title: "fix: x",
      body: "Why.",
      message: "fix: x\n\nWhy.",
      authorName: "A",
      authorEmail: "a@x",
      gitDiff: {
        files: [
          {
            path: "x",
            oldPath: null,
            status: "MODIFIED",
            additions: 1,
            deletions: 1,
            patch,
          },
        ],
      },
    },
  ]);
  assert.equal(
    content,
    `commit ${"a".repeat(40)}\nAuthor: A <a@x>\n\n    fix: x\n\n    Why.\n\n${patch.trimEnd()}\n`,
  );
});
