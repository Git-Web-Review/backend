import type { GitCommitMetadata } from "../reviews/git/git-remote";

/** A snapshot nobody opened for this long is deleted. */
export const SNAPSHOT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Commits as `git log -p` prints them, the one format the viewer reads for
 * links and pasted text alike.
 */
export function snapshotContent(commits: GitCommitMetadata[]): string {
  return commits
    .map((commit) =>
      [
        `commit ${commit.hash}`,
        `Author: ${commit.authorName} <${commit.authorEmail}>`,
        "",
        ...commit.message.split("\n").map((line) => `    ${line}`.trimEnd()),
        "",
        ...commit.gitDiff.files.map((file) => file.patch.trimEnd()),
        "",
      ].join("\n"),
    )
    .join("\n");
}
