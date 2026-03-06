import type { KnowledgeNodeDto } from './knowledge-node.dto';
import type { KnowledgeNodeTreeItemDto } from './knowledge-node-tree-item.dto';

export type OpenDeepDiveResponseDto = {
  action: 'CREATED_ROOT' | 'CREATED_CHILD' | 'REUSED_EXISTING_NODE';
  node: KnowledgeNodeDto;
  rootTree: KnowledgeNodeTreeItemDto[];
};
