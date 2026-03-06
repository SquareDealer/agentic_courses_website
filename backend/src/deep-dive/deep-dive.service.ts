import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';

import { AccessService } from '../access/access.service';
import type { AuthUser } from '../auth/types/auth-user.type';
import { PrismaService } from '../prisma/prisma.service';
import type { ExplorableTermDto } from './dto/explorable-term.dto';
import type { GetKnowledgeNodeResponseDto } from './dto/get-knowledge-node-response.dto';
import type { KnowledgeNodeDto } from './dto/knowledge-node.dto';
import type { KnowledgeNodeTreeItemDto } from './dto/knowledge-node-tree-item.dto';
import type { OpenChildRequestDto } from './dto/open-child-request.dto';
import type { OpenDeepDiveResponseDto } from './dto/open-deep-dive-response.dto';
import type { OpenRootRequestDto } from './dto/open-root-request.dto';
import {
  DEEP_DIVE_GENERATION_SERVICE,
  type DeepDiveGenerationService,
} from './generation/deep-dive-generation.service';
import { normalizeTerm } from './utils/normalize-term';

type KnowledgeNodeRecord = {
  id: string;
  label: string;
  normalizedLabel: string;
  parentNodeId: string | null;
  rootNodeId: string;
  depth: number;
  shortDefinition: string;
  explanation: string;
  whyItMatters: string | null;
  explorableTerms: Prisma.JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class DeepDiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
    @Inject(DEEP_DIVE_GENERATION_SERVICE)
    private readonly generationService: DeepDiveGenerationService,
  ) {}

  async openRoot(
    user: AuthUser,
    input: OpenRootRequestDto,
  ): Promise<OpenDeepDiveResponseDto> {
    await this.accessService.assertModuleReadAccess(user.id, input.moduleId, user.role);

    const moduleRecord = await this.prisma.module.findUnique({
      where: {
        id: input.moduleId,
      },
      select: {
        id: true,
        courseId: true,
        title: true,
        course: {
          select: {
            title: true,
          },
        },
      },
    });

    if (!moduleRecord) {
      throw new NotFoundException('Module not found');
    }

    if (moduleRecord.courseId !== input.courseId) {
      throw new ForbiddenException('Module does not belong to the requested course');
    }

    const normalizedLabel = this.normalizeTerm(input.term);
    const existingNode = await this.findByNormalizedLabel(user.id, normalizedLabel);
    if (existingNode) {
      return {
        action: 'REUSED_EXISTING_NODE',
        node: this.toKnowledgeNodeDto(existingNode),
        rootTree: await this.getRootTree(user.id, existingNode.rootNodeId, existingNode.id),
      };
    }

    const generated = await this.generationService.generate({
      term: input.term.trim(),
      contextText: input.contextText,
      sourceType: input.sourceType,
      courseTitle: moduleRecord.course.title,
      moduleTitle: moduleRecord.title,
    });
    const label = generated.title.trim() || input.term.trim();
    const nodeId = randomUUID();
    const explorableTerms = this.normalizeExplorableTerms(generated.explorableTerms);

    const node = await this.prisma.knowledgeNode.create({
      data: {
        id: nodeId,
        userId: user.id,
        label,
        normalizedLabel,
        parentNodeId: null,
        rootNodeId: nodeId,
        depth: 0,
        shortDefinition: generated.shortDefinition,
        explanation: generated.explanation,
        whyItMatters: generated.whyItMatters ?? null,
        explorableTerms: explorableTerms as Prisma.InputJsonValue,
      },
    });

    return {
      action: 'CREATED_ROOT',
      node: this.toKnowledgeNodeDto(node),
      rootTree: await this.getRootTree(user.id, node.rootNodeId, node.id),
    };
  }

  async openChild(
    user: AuthUser,
    input: OpenChildRequestDto,
  ): Promise<OpenDeepDiveResponseDto> {
    const parentNode = await this.prisma.knowledgeNode.findFirst({
      where: {
        id: input.parentNodeId,
        userId: user.id,
      },
    });

    if (!parentNode) {
      throw new NotFoundException('Parent node not found');
    }

    const normalizedLabel = this.normalizeTerm(input.term);
    const existingNode = await this.findByNormalizedLabel(user.id, normalizedLabel);
    if (existingNode) {
      await this.assertNoInvalidChildRelation(user.id, parentNode.id, existingNode);
      return {
        action: 'REUSED_EXISTING_NODE',
        node: this.toKnowledgeNodeDto(existingNode),
        rootTree: await this.getRootTree(user.id, existingNode.rootNodeId, existingNode.id),
      };
    }

    const generated = await this.generationService.generate({
      term: input.term.trim(),
      contextText: input.contextText,
      parentTerm: parentNode.label,
    });
    const label = generated.title.trim() || input.term.trim();
    const nodeId = randomUUID();
    const explorableTerms = this.normalizeExplorableTerms(generated.explorableTerms);

    const node = await this.prisma.knowledgeNode.create({
      data: {
        id: nodeId,
        userId: user.id,
        label,
        normalizedLabel,
        parentNodeId: parentNode.id,
        rootNodeId: parentNode.rootNodeId,
        depth: parentNode.depth + 1,
        shortDefinition: generated.shortDefinition,
        explanation: generated.explanation,
        whyItMatters: generated.whyItMatters ?? null,
        explorableTerms: explorableTerms as Prisma.InputJsonValue,
      },
    });

    return {
      action: 'CREATED_CHILD',
      node: this.toKnowledgeNodeDto(node),
      rootTree: await this.getRootTree(user.id, node.rootNodeId, node.id),
    };
  }

  async getKnowledgeNode(
    user: AuthUser,
    nodeId: string,
  ): Promise<GetKnowledgeNodeResponseDto> {
    const node = await this.prisma.knowledgeNode.findFirst({
      where: {
        id: nodeId,
        userId: user.id,
      },
    });

    if (!node) {
      throw new NotFoundException('Knowledge node not found');
    }

    return {
      node: this.toKnowledgeNodeDto(node),
      rootTree: await this.getRootTree(user.id, node.rootNodeId, node.id),
    };
  }

  async getKnowledgeTree(user: AuthUser, rootNodeId: string): Promise<{ rootTree: KnowledgeNodeTreeItemDto[] }> {
    const rootNode = await this.prisma.knowledgeNode.findFirst({
      where: {
        id: rootNodeId,
        userId: user.id,
      },
      select: {
        id: true,
        rootNodeId: true,
      },
    });

    if (!rootNode || rootNode.id !== rootNode.rootNodeId) {
      throw new NotFoundException('Root node not found');
    }

    return {
      rootTree: await this.getRootTree(user.id, rootNodeId),
    };
  }

  private normalizeTerm(term: string): string {
    const normalized = normalizeTerm(term);
    if (!normalized) {
      throw new BadRequestException('Term must include non-whitespace characters');
    }

    return normalized;
  }

  private async findByNormalizedLabel(
    userId: string,
    normalizedLabel: string,
  ): Promise<KnowledgeNodeRecord | null> {
    return this.prisma.knowledgeNode.findFirst({
      where: {
        userId,
        normalizedLabel,
      },
      orderBy: [
        {
          createdAt: 'asc',
        },
        {
          id: 'asc',
        },
      ],
    });
  }

  private async assertNoInvalidChildRelation(
    userId: string,
    parentNodeId: string,
    existingNode: KnowledgeNodeRecord,
  ): Promise<void> {
    if (existingNode.id === parentNodeId) {
      throw new ConflictException('A node cannot become a child of itself');
    }

    if (existingNode.rootNodeId !== existingNode.id) {
      const wouldCreateCycle = await this.wouldCreateCycle(
        userId,
        parentNodeId,
        existingNode.id,
        existingNode.rootNodeId,
      );
      if (wouldCreateCycle) {
        throw new ConflictException(
          'Invalid child relation: this would create a cycle in the knowledge tree',
        );
      }
    } else {
      const wouldCreateCycle = await this.wouldCreateCycle(
        userId,
        parentNodeId,
        existingNode.id,
        existingNode.id,
      );
      if (wouldCreateCycle) {
        throw new ConflictException(
          'Invalid child relation: this would create a cycle in the knowledge tree',
        );
      }
    }
  }

  private async wouldCreateCycle(
    userId: string,
    parentNodeId: string,
    candidateNodeId: string,
    rootNodeId: string,
  ): Promise<boolean> {
    const treeNodes = await this.prisma.knowledgeNode.findMany({
      where: {
        userId,
        rootNodeId,
      },
      select: {
        id: true,
        parentNodeId: true,
      },
    });

    const parentByNodeId = new Map(
      treeNodes.map((node) => [node.id, node.parentNodeId] as const),
    );

    let cursor: string | null = parentNodeId;
    while (cursor) {
      if (cursor === candidateNodeId) {
        return true;
      }
      cursor = parentByNodeId.get(cursor) ?? null;
    }

    return false;
  }

  private normalizeExplorableTerms(terms: ExplorableTermDto[]): ExplorableTermDto[] {
    return terms
      .filter((term) => Boolean(term?.label?.trim()))
      .slice(0, 12)
      .map((term) => ({
        label: term.label.trim(),
        normalizedLabel: this.normalizeTerm(term.normalizedLabel || term.label),
        reason: term.reason?.trim() || undefined,
      }));
  }

  private toKnowledgeNodeDto(node: KnowledgeNodeRecord): KnowledgeNodeDto {
    return {
      id: node.id,
      label: node.label,
      normalizedLabel: node.normalizedLabel,
      parentNodeId: node.parentNodeId,
      rootNodeId: node.rootNodeId,
      depth: node.depth,
      shortDefinition: node.shortDefinition,
      explanation: node.explanation,
      whyItMatters: node.whyItMatters ?? undefined,
      explorableTerms: this.parseExplorableTerms(node.explorableTerms),
      createdAt: node.createdAt.toISOString(),
      updatedAt: node.updatedAt.toISOString(),
    };
  }

  private parseExplorableTerms(value: Prisma.JsonValue | null): ExplorableTermDto[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.flatMap((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return [];
      }

      const maybeLabel = (item as Record<string, unknown>).label;
      const maybeNormalizedLabel = (item as Record<string, unknown>).normalizedLabel;
      const maybeReason = (item as Record<string, unknown>).reason;

      if (typeof maybeLabel !== 'string' || typeof maybeNormalizedLabel !== 'string') {
        return [];
      }

      return [
        {
          label: maybeLabel,
          normalizedLabel: maybeNormalizedLabel,
          reason: typeof maybeReason === 'string' ? maybeReason : undefined,
        },
      ];
    });
  }

  private async getRootTree(
    userId: string,
    rootNodeId: string,
    activeNodeId?: string,
  ): Promise<KnowledgeNodeTreeItemDto[]> {
    const nodes = await this.prisma.knowledgeNode.findMany({
      where: {
        userId,
        rootNodeId,
      },
      orderBy: [
        {
          depth: 'asc',
        },
        {
          createdAt: 'asc',
        },
        {
          id: 'asc',
        },
      ],
    });

    const nodesWithChildren = new Set(
      nodes
        .filter((node) => node.parentNodeId !== null)
        .map((node) => node.parentNodeId as string),
    );

    return nodes.map((node) => ({
      id: node.id,
      label: node.label,
      parentNodeId: node.parentNodeId,
      depth: node.depth,
      hasChildren: nodesWithChildren.has(node.id),
      isActive: activeNodeId ? node.id === activeNodeId : undefined,
    }));
  }
}
