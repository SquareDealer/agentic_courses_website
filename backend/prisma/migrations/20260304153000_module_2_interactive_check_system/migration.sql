CREATE TABLE "task_submissions" (
  "id" UUID NOT NULL,
  "taskId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "specMarkdown" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "task_submissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "planner_outputs" (
  "id" UUID NOT NULL,
  "submissionId" UUID NOT NULL,
  "planMarkdown" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "planner_outputs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reviewer_outputs" (
  "id" UUID NOT NULL,
  "submissionId" UUID NOT NULL,
  "scorePercent" INTEGER NOT NULL,
  "summary" TEXT NOT NULL,
  "issuesJson" JSONB NOT NULL,
  "suggestionsJson" JSONB NOT NULL,
  "ambiguitiesJson" JSONB NOT NULL,
  "missingRequirementsJson" JSONB NOT NULL,
  "strongPointsJson" JSONB NOT NULL,
  "rawJson" JSONB NOT NULL,
  "model" TEXT NOT NULL,
  "promptVersion" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "reviewer_outputs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "planner_outputs_submissionId_key"
  ON "planner_outputs"("submissionId");

CREATE UNIQUE INDEX "reviewer_outputs_submissionId_key"
  ON "reviewer_outputs"("submissionId");

CREATE INDEX "task_submissions_userId_taskId_createdAt_idx"
  ON "task_submissions"("userId", "taskId", "createdAt" DESC);

ALTER TABLE "task_submissions"
  ADD CONSTRAINT "task_submissions_taskId_fkey"
  FOREIGN KEY ("taskId") REFERENCES "tasks"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "task_submissions"
  ADD CONSTRAINT "task_submissions_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "planner_outputs"
  ADD CONSTRAINT "planner_outputs_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "task_submissions"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reviewer_outputs"
  ADD CONSTRAINT "reviewer_outputs_submissionId_fkey"
  FOREIGN KEY ("submissionId") REFERENCES "task_submissions"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
