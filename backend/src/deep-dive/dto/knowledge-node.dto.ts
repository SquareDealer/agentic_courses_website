import type { ExplorableTermDto } from './explorable-term.dto';

export type KnowledgeNodeDto = {
  id: string;
  label: string;
  normalizedLabel: string;
  parentNodeId: string | null;
  rootNodeId: string;
  depth: number;
  shortDefinition: string;
  explanation: string;
  whyItMatters?: string;
  explorableTerms: ExplorableTermDto[];
  createdAt: string;
  updatedAt: string;
};
