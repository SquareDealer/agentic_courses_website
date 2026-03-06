export type KnowledgeNodeTreeItemDto = {
  id: string;
  label: string;
  parentNodeId: string | null;
  depth: number;
  hasChildren: boolean;
  isActive?: boolean;
};
