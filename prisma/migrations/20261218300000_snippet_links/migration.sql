-- AlterTable
ALTER TABLE "snippets" ADD COLUMN "repository" TEXT;

-- CreateTable
CREATE TABLE "snippet_link_rules" (
    "id" TEXT NOT NULL,
    "label" TEXT,
    "regex" TEXT NOT NULL,
    "link_template" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "snippet_link_rules_pkey" PRIMARY KEY ("id")
);

-- Link snippets made before this column know their project already.
UPDATE "snippets" SET "repository" = "source_project" WHERE "source_project" IS NOT NULL;
