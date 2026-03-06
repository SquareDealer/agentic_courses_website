import type { KnowledgeNodeDto } from './knowledge-node.dto';
import type { KnowledgeNodeTreeItemDto } from './knowledge-node-tree-item.dto';

export type GetKnowledgeNodeResponseDto = {
  node: KnowledgeNodeDto;
  rootTree: KnowledgeNodeTreeItemDto[];
};
