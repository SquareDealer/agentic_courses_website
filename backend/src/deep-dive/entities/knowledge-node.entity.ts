export class KnowledgeNodeEntity {
  id!: string;
  userId!: string;
  label!: string;
  normalizedLabel!: string;
  parentNodeId!: string | null;
  rootNodeId!: string;
  depth!: number;
  shortDefinition!: string;
  explanation!: string;
  whyItMatters!: string | null;
  explorableTerms!: unknown;
  createdAt!: Date;
  updatedAt!: Date;
}
