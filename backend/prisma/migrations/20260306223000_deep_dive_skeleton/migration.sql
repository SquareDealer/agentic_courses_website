-- CreateTable
CREATE TABLE "knowledge_nodes" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "normalizedLabel" TEXT NOT NULL,
    "parentNodeId" UUID,
    "rootNodeId" UUID NOT NULL,
    "depth" INTEGER NOT NULL,
    "shortDefinition" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knowledge_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "knowledge_nodes_userId_rootNodeId_idx" ON "knowledge_nodes"("userId", "rootNodeId");

-- CreateIndex
CREATE INDEX "knowledge_nodes_rootNodeId_depth_idx" ON "knowledge_nodes"("rootNodeId", "depth");

-- AddForeignKey
ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_parentNodeId_fkey" FOREIGN KEY ("parentNodeId") REFERENCES "knowledge_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_rootNodeId_fkey" FOREIGN KEY ("rootNodeId") REFERENCES "knowledge_nodes"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
