import { ConflictException } from '@nestjs/common';

import type { AuthUser } from '../auth/types/auth-user.type';
import { DeepDiveService } from './deep-dive.service';
import { DeepDiveSourceType } from './dto/open-root-request.dto';
import type { DeepDiveGenerationService } from './generation/deep-dive-generation.service';

const user: AuthUser = {
  id: 'user-1',
  role: 'USER',
  email: 'user@example.com',
};

const makeKnowledgeNode = (overrides: Record<string, unknown> = {}) => ({
  id: 'node-1',
  userId: user.id,
  label: 'Node',
  normalizedLabel: 'node',
  parentNodeId: null,
  rootNodeId: 'node-1',
  depth: 0,
  shortDefinition: 'short',
  explanation: 'full',
  whyItMatters: null,
  explorableTerms: [],
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

describe('DeepDiveService', () => {
  it('reuses an existing node when opening the same root term', async () => {
    const existingNode = makeKnowledgeNode({
      id: 'existing-root',
      rootNodeId: 'existing-root',
      label: 'Quantum Mechanics',
      normalizedLabel: 'quantum mechanics',
      explorableTerms: [{ label: 'Wave function', normalizedLabel: 'wave function' }],
    });
    const prisma = {
      module: {
        findUnique: jest.fn().mockResolvedValue({ id: 'module-1', courseId: 'course-1' }),
      },
      knowledgeNode: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(existingNode)
          .mockResolvedValueOnce(existingNode),
        findMany: jest.fn().mockResolvedValue([existingNode]),
        create: jest.fn(),
      },
    };
    const accessService = {
      assertModuleReadAccess: jest.fn().mockResolvedValue(undefined),
    };
    const generationService: DeepDiveGenerationService = {
      generate: jest.fn(),
    };

    const service = new DeepDiveService(
      prisma as never,
      accessService as never,
      generationService,
      {} as never,
      {} as never,
    );

    const result = await service.openRoot(user, {
      term: '  QUANTUM   Mechanics ',
      contextText: 'context',
      sourceType: DeepDiveSourceType.MODULE_TERM,
      courseId: 'course-1',
      moduleId: 'module-1',
    });

    expect(result.action).toBe('REUSED_EXISTING_NODE');
    expect(result.node.id).toBe('existing-root');
    expect(prisma.knowledgeNode.create).not.toHaveBeenCalled();
    expect(generationService.generate).not.toHaveBeenCalled();
  });

  it('reuses an existing node when opening the same child term', async () => {
    const parentNode = makeKnowledgeNode({
      id: 'parent-1',
      rootNodeId: 'parent-1',
      normalizedLabel: 'parent',
    });
    const existingNode = makeKnowledgeNode({
      id: 'existing-child',
      parentNodeId: 'parent-1',
      rootNodeId: 'parent-1',
      depth: 1,
      normalizedLabel: 'event loop',
    });
    const prisma = {
      knowledgeNode: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(parentNode)
          .mockResolvedValueOnce(existingNode),
        findMany: jest
          .fn()
          .mockResolvedValueOnce([
            { id: 'parent-1', parentNodeId: null },
            { id: 'existing-child', parentNodeId: 'parent-1' },
          ])
          .mockResolvedValueOnce([parentNode, existingNode]),
        create: jest.fn(),
      },
    };
    const generationService: DeepDiveGenerationService = {
      generate: jest.fn(),
    };

    const service = new DeepDiveService(
      prisma as never,
      {} as never,
      generationService,
      {} as never,
      {} as never,
    );

    const result = await service.openChild(user, {
      term: ' Event   Loop ',
      contextText: 'context',
      parentNodeId: 'parent-1',
    });

    expect(result.action).toBe('REUSED_EXISTING_NODE');
    expect(result.node.id).toBe('existing-child');
    expect(prisma.knowledgeNode.create).not.toHaveBeenCalled();
    expect(generationService.generate).not.toHaveBeenCalled();
  });

  it('blocks cycle creation when trying to attach an ancestor as a child', async () => {
    const parentNode = makeKnowledgeNode({
      id: 'node-b',
      parentNodeId: 'node-a',
      rootNodeId: 'node-root',
      depth: 2,
    });
    const existingAncestorNode = makeKnowledgeNode({
      id: 'node-a',
      parentNodeId: 'node-root',
      rootNodeId: 'node-root',
      depth: 1,
      normalizedLabel: 'ancestor',
    });
    const prisma = {
      knowledgeNode: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(parentNode)
          .mockResolvedValueOnce(existingAncestorNode),
        findMany: jest.fn().mockResolvedValue([
          { id: 'node-root', parentNodeId: null },
          { id: 'node-a', parentNodeId: 'node-root' },
          { id: 'node-b', parentNodeId: 'node-a' },
        ]),
        create: jest.fn(),
      },
    };

    const service = new DeepDiveService(
      prisma as never,
      {} as never,
      { generate: jest.fn() },
      {} as never,
      {} as never,
    );

    await expect(
      service.openChild(user, {
        term: 'ancestor',
        contextText: 'context',
        parentNodeId: 'node-b',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
