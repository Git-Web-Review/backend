-- CreateTable
CREATE TABLE "snapshot_comments" (
    "id" TEXT NOT NULL,
    "snapshot_id" TEXT NOT NULL,
    "thread_id" TEXT,
    "commit_hash" TEXT,
    "file_path" TEXT,
    "line_number" INTEGER,
    "side" "ReviewCommentSide" NOT NULL DEFAULT 'AFTER',
    "author_id" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "done_by_id" TEXT,
    "done_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "snapshot_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "snapshot_comments_snapshot_id_created_at_idx" ON "snapshot_comments"("snapshot_id", "created_at");

-- AddForeignKey
ALTER TABLE "snapshot_comments" ADD CONSTRAINT "snapshot_comments_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "snapshots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snapshot_comments" ADD CONSTRAINT "snapshot_comments_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "snapshot_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snapshot_comments" ADD CONSTRAINT "snapshot_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "snapshot_comments" ADD CONSTRAINT "snapshot_comments_done_by_id_fkey" FOREIGN KEY ("done_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

