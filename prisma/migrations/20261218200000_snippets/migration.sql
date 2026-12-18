-- Snapshots are renamed snippets, with an optional name and description.
ALTER TABLE "snapshots" RENAME TO "snippets";
ALTER TABLE "snippets" RENAME CONSTRAINT "snapshots_pkey" TO "snippets_pkey";
ALTER TABLE "snippets" RENAME CONSTRAINT "snapshots_owner_id_fkey" TO "snippets_owner_id_fkey";
ALTER INDEX "snapshots_owner_id_created_at_idx" RENAME TO "snippets_owner_id_created_at_idx";
ALTER INDEX "snapshots_last_accessed_at_idx" RENAME TO "snippets_last_accessed_at_idx";
ALTER TABLE "snippets" ADD COLUMN "name" TEXT, ADD COLUMN "description" TEXT;

ALTER TABLE "snapshot_comments" RENAME TO "snippet_comments";
ALTER TABLE "snippet_comments" RENAME COLUMN "snapshot_id" TO "snippet_id";
ALTER TABLE "snippet_comments" RENAME CONSTRAINT "snapshot_comments_pkey" TO "snippet_comments_pkey";
ALTER TABLE "snippet_comments" RENAME CONSTRAINT "snapshot_comments_snapshot_id_fkey" TO "snippet_comments_snippet_id_fkey";
ALTER TABLE "snippet_comments" RENAME CONSTRAINT "snapshot_comments_thread_id_fkey" TO "snippet_comments_thread_id_fkey";
ALTER TABLE "snippet_comments" RENAME CONSTRAINT "snapshot_comments_author_id_fkey" TO "snippet_comments_author_id_fkey";
ALTER TABLE "snippet_comments" RENAME CONSTRAINT "snapshot_comments_done_by_id_fkey" TO "snippet_comments_done_by_id_fkey";
ALTER INDEX "snapshot_comments_snapshot_id_created_at_idx" RENAME TO "snippet_comments_snippet_id_created_at_idx";
