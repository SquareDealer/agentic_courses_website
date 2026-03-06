-- DropIndex
DROP INDEX "task_submissions_userId_taskId_createdAt_idx";

-- CreateIndex
CREATE INDEX "task_submissions_userId_taskId_createdAt_idx" ON "task_submissions"("userId", "taskId", "createdAt");
