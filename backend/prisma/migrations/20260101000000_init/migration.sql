-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "TaskType" AS ENUM ('SPEC_MD');

-- CreateEnum
CREATE TYPE "AccessType" AS ENUM ('DEMO', 'FULL');

-- CreateTable
CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courses" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "demoModuleId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "modules" (
  "id" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "order" INTEGER NOT NULL,
  "contentMarkdown" TEXT NOT NULL,
  "finalTaskId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
  "id" UUID NOT NULL,
  "moduleId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "taskType" "TaskType" NOT NULL,
  "promptMarkdown" TEXT NOT NULL,
  "rubricMarkdown" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_access" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "accessType" "AccessType" NOT NULL,
  "grantedByUserId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "course_access_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "courses_demoModuleId_key" ON "courses"("demoModuleId");

-- CreateIndex
CREATE UNIQUE INDEX "modules_finalTaskId_key" ON "modules"("finalTaskId");

-- CreateIndex
CREATE INDEX "modules_courseId_order_idx" ON "modules"("courseId", "order");

-- CreateIndex
CREATE INDEX "tasks_moduleId_idx" ON "tasks"("moduleId");

-- CreateIndex
CREATE UNIQUE INDEX "course_access_userId_courseId_key" ON "course_access"("userId", "courseId");

-- CreateIndex
CREATE INDEX "course_access_courseId_idx" ON "course_access"("courseId");

-- AddForeignKey
ALTER TABLE "courses"
  ADD CONSTRAINT "courses_demoModuleId_fkey"
  FOREIGN KEY ("demoModuleId") REFERENCES "modules"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modules"
  ADD CONSTRAINT "modules_courseId_fkey"
  FOREIGN KEY ("courseId") REFERENCES "courses"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modules"
  ADD CONSTRAINT "modules_finalTaskId_fkey"
  FOREIGN KEY ("finalTaskId") REFERENCES "tasks"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks"
  ADD CONSTRAINT "tasks_moduleId_fkey"
  FOREIGN KEY ("moduleId") REFERENCES "modules"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_access"
  ADD CONSTRAINT "course_access_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_access"
  ADD CONSTRAINT "course_access_courseId_fkey"
  FOREIGN KEY ("courseId") REFERENCES "courses"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_access"
  ADD CONSTRAINT "course_access_grantedByUserId_fkey"
  FOREIGN KEY ("grantedByUserId") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
