export class TermClusterMembersEntity {
    id!: string;
    termClusterId!: string;
    knowledgeNodeId!: string;
    assignmentType!: 'AUTO' | 'MANUAL';
    similarityScore!: number;
    createdAt!: Date;
    updatedAt!: Date;
}