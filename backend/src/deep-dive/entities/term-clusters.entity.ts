export class TermClusterEntity {
    id!: string;
    description!: string;
    centroidEmbedding!: number[];
    status!: 'AUTO' | 'REVIEWED' | 'REJECTED' | 'MERGED';
    createdAt!: Date;
    updatedAt!: Date;
}