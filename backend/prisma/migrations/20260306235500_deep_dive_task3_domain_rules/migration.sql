-- AlterTable
ALTER TABLE "knowledge_nodes"
ADD COLUMN "whyItMatters" TEXT,
ADD COLUMN "explorableTerms" JSONB;
