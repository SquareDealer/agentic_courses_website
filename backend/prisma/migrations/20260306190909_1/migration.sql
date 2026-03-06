-- DropForeignKey
ALTER TABLE "knowledge_nodes" DROP CONSTRAINT "knowledge_nodes_rootNodeId_fkey";

-- AddForeignKey
ALTER TABLE "knowledge_nodes" ADD CONSTRAINT "knowledge_nodes_rootNodeId_fkey" FOREIGN KEY ("rootNodeId") REFERENCES "knowledge_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
