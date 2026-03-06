DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'knowledge_nodes'
  ) AND EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'knowledge_nodes'
      AND constraint_name = 'knowledge_nodes_rootNodeId_fkey'
  ) THEN
    ALTER TABLE "knowledge_nodes" DROP CONSTRAINT "knowledge_nodes_rootNodeId_fkey";
    ALTER TABLE "knowledge_nodes"
      ADD CONSTRAINT "knowledge_nodes_rootNodeId_fkey"
      FOREIGN KEY ("rootNodeId")
      REFERENCES "knowledge_nodes"("id")
      ON DELETE RESTRICT
      ON UPDATE CASCADE;
  END IF;
END $$;
