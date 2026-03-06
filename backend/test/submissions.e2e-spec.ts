import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import {
  createAuthCookie,
  createPrismaMock,
  createTestApp,
} from './helpers/test-app';

const userId = '11111111-1111-4111-8111-111111111111';
const taskId = '66666666-6666-4666-8666-666666666666';
const moduleId = '33333333-3333-4333-8333-333333333333';
const courseId = '22222222-2222-4222-8222-222222222222';
const submissionId = '99999999-9999-4999-8999-999999999999';

function mockTaskAccess(prisma: ReturnType<typeof createPrismaMock>) {
  prisma.task.findUnique.mockResolvedValue({
    id: taskId,
    moduleId,
  });
  prisma.module.findUnique.mockResolvedValue({
    id: moduleId,
    courseId,
    course: {
      demoModuleId: moduleId,
    },
  });
  prisma.courseAccess.findUnique.mockResolvedValue({
    accessType: 'FULL',
  });
}

describe('Submissions (e2e)', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('submits spec markdown for an authorized learner', async () => {
    const prisma = createPrismaMock();

    mockTaskAccess(prisma);
    prisma.taskSubmission.create.mockResolvedValue({
      id: submissionId,
    });

    app = await createTestApp(prisma);

    const response = await request(app.getHttpServer())
      .post(`/tasks/${taskId}/submit`)
      .set('Cookie', createAuthCookie())
      .send({
        specMarkdown: '# My spec',
      })
      .expect(201);

    expect(response.body).toEqual({
      submissionId,
    });
    expect(prisma.taskSubmission.create).toHaveBeenCalledWith({
      data: {
        taskId,
        userId,
        specMarkdown: '# My spec',
      },
      select: {
        id: true,
      },
    });
  });

  it('generates and caches planner output', async () => {
    const prisma = createPrismaMock();
    const llmService = {
      createChatCompletion: jest.fn().mockResolvedValue(
        [
          '# Overview',
          '## Assumptions',
          '## Steps',
          '## Data model',
          '## API',
          '## Edge cases',
          '## Open questions',
        ].join('\n'),
      ),
    };

    mockTaskAccess(prisma);
    prisma.taskSubmission.findFirst
      .mockResolvedValueOnce({
        id: submissionId,
        userId,
        specMarkdown: '# Spec',
        task: {
          id: taskId,
          promptMarkdown: 'Task prompt',
          rubricMarkdown: 'Task rubric',
        },
        plannerOutput: null,
        reviewerOutput: null,
      })
      .mockResolvedValueOnce({
        id: submissionId,
        userId,
        specMarkdown: '# Spec',
        task: {
          id: taskId,
          promptMarkdown: 'Task prompt',
          rubricMarkdown: 'Task rubric',
        },
        plannerOutput: {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          submissionId,
          planMarkdown: '# Cached plan',
          model: 'test-planner',
          promptVersion: 'planner-v1',
          createdAt: new Date('2026-03-04T12:00:00.000Z'),
        },
        reviewerOutput: null,
      });
    prisma.plannerOutput.create.mockResolvedValue({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      submissionId,
      planMarkdown: '# Overview\n## Assumptions\n## Steps\n## Data model\n## API\n## Edge cases\n## Open questions',
      model: 'gpt-4o-mini',
      promptVersion: 'planner-v1',
      createdAt: new Date('2026-03-04T12:00:00.000Z'),
    });

    app = await createTestApp(prisma, { llmService });
    const agent = request(app.getHttpServer());
    const cookie = createAuthCookie();

    const firstResponse = await agent
      .post(`/submissions/${submissionId}/plan`)
      .set('Cookie', cookie)
      .expect(200);

    expect(firstResponse.body).toEqual({
      planMarkdown:
        '# Overview\n## Assumptions\n## Steps\n## Data model\n## API\n## Edge cases\n## Open questions',
    });
    expect(prisma.plannerOutput.create).toHaveBeenCalledTimes(1);
    expect(llmService.createChatCompletion).toHaveBeenCalledTimes(1);

    const secondResponse = await agent
      .post(`/submissions/${submissionId}/plan`)
      .set('Cookie', cookie)
      .expect(200);

    expect(secondResponse.body).toEqual({
      planMarkdown: '# Cached plan',
    });
    expect(prisma.plannerOutput.create).toHaveBeenCalledTimes(1);
    expect(llmService.createChatCompletion).toHaveBeenCalledTimes(1);
  });

  it('returns structured reviewer output', async () => {
    const prisma = createPrismaMock();
    const llmService = {
      createChatCompletion: jest.fn().mockResolvedValue(
        JSON.stringify({
          scorePercent: 88,
          summary: 'Good structure with minor gaps.',
          issues: [
            {
              title: 'Missing error policy',
              detail: 'The spec does not define API failure handling.',
              severity: 'medium',
              howToFix: 'Add response expectations for upstream failures.',
            },
          ],
          ambiguities: [
            {
              unclearPart: 'Rate limit window',
              whyUnclear: 'The spec says per minute but not exact reset behavior.',
              questionsToAsk: ['Should the window be rolling or fixed?'],
            },
          ],
          missingRequirements: ['Explicit retry backoff rules'],
          strongPoints: ['Clear endpoint list'],
          suggestions: [
            {
              suggestion: 'Define force regeneration semantics',
              rationale: 'It removes ambiguity for repeated checks.',
            },
          ],
        }),
      ),
    };

    mockTaskAccess(prisma);
    prisma.taskSubmission.findFirst.mockResolvedValue({
      id: submissionId,
      userId,
      specMarkdown: '# Spec',
      task: {
        id: taskId,
        promptMarkdown: 'Task prompt',
        rubricMarkdown: 'Task rubric',
      },
      plannerOutput: {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        submissionId,
        planMarkdown: '# Plan',
        model: 'test-planner',
        promptVersion: 'planner-v1',
        createdAt: new Date('2026-03-04T12:00:00.000Z'),
      },
      reviewerOutput: null,
    });
    prisma.reviewerOutput.create.mockResolvedValue({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      submissionId,
      scorePercent: 88,
      summary: 'Good structure with minor gaps.',
      issuesJson: [
        {
          title: 'Missing error policy',
          detail: 'The spec does not define API failure handling.',
          severity: 'medium',
          howToFix: 'Add response expectations for upstream failures.',
        },
      ],
      ambiguitiesJson: [
        {
          unclearPart: 'Rate limit window',
          whyUnclear: 'The spec says per minute but not exact reset behavior.',
          questionsToAsk: ['Should the window be rolling or fixed?'],
        },
      ],
      missingRequirementsJson: ['Explicit retry backoff rules'],
      strongPointsJson: ['Clear endpoint list'],
      suggestionsJson: [
        {
          suggestion: 'Define force regeneration semantics',
          rationale: 'It removes ambiguity for repeated checks.',
        },
      ],
      rawJson: {
        scorePercent: 88,
      },
      model: 'gpt-4o-mini',
      promptVersion: 'reviewer-v1',
      createdAt: new Date('2026-03-04T12:00:00.000Z'),
    });

    app = await createTestApp(prisma, { llmService });

    const response = await request(app.getHttpServer())
      .post(`/submissions/${submissionId}/review`)
      .set('Cookie', createAuthCookie())
      .expect(200);

    expect(response.body.review.scorePercent).toBe(88);
    expect(response.body.review.issues).toHaveLength(1);
    expect(response.body.review.ambiguities).toHaveLength(1);
    expect(response.body.review.suggestions).toHaveLength(1);
  });

  it('returns the latest saved submission with outputs', async () => {
    const prisma = createPrismaMock();

    mockTaskAccess(prisma);
    prisma.taskSubmission.findFirst.mockResolvedValue({
      id: submissionId,
      taskId,
      userId,
      specMarkdown: '# Saved spec',
      createdAt: new Date('2026-03-04T12:00:00.000Z'),
      plannerOutput: {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        submissionId,
        planMarkdown: '# Saved plan',
        model: 'test-planner',
        promptVersion: 'planner-v1',
        createdAt: new Date('2026-03-04T12:01:00.000Z'),
      },
      reviewerOutput: {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        submissionId,
        scorePercent: 91,
        summary: 'Strong and actionable.',
        issuesJson: [],
        ambiguitiesJson: [],
        missingRequirementsJson: [],
        strongPointsJson: ['Clear scope'],
        suggestionsJson: [],
        rawJson: {
          scorePercent: 91,
        },
        model: 'test-reviewer',
        promptVersion: 'reviewer-v1',
        createdAt: new Date('2026-03-04T12:02:00.000Z'),
      },
    });

    app = await createTestApp(prisma);

    const response = await request(app.getHttpServer())
      .get(`/tasks/${taskId}/submissions/latest`)
      .set('Cookie', createAuthCookie())
      .expect(200);

    expect(response.body.submission.specMarkdown).toBe('# Saved spec');
    expect(response.body.plan.planMarkdown).toBe('# Saved plan');
    expect(response.body.review.scorePercent).toBe(91);
    expect(response.body.review.strongPoints).toEqual(['Clear scope']);
  });

  it('rate limits planner and reviewer endpoints', async () => {
    const prisma = createPrismaMock();
    const llmService = {
      createChatCompletion: jest.fn().mockImplementation((input: {
        messages?: Array<{ content?: string }>;
      }) => {
        if (
          Array.isArray(input.messages) &&
          typeof input.messages[0]?.content === 'string' &&
          input.messages[0].content.includes('JSON')
        ) {
          return Promise.resolve(
            JSON.stringify({
              scorePercent: 75,
              summary: 'Acceptable',
              issues: [],
              ambiguities: [],
              missingRequirements: [],
              strongPoints: [],
              suggestions: [],
            }),
          );
        }

        return Promise.resolve('# Overview\n## Assumptions\n## Steps\n## Data model\n## API\n## Edge cases\n## Open questions');
      }),
    };

    mockTaskAccess(prisma);
    prisma.taskSubmission.findFirst.mockResolvedValue({
      id: submissionId,
      userId,
      specMarkdown: '# Spec',
      task: {
        id: taskId,
        promptMarkdown: 'Task prompt',
        rubricMarkdown: 'Task rubric',
      },
      plannerOutput: {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        submissionId,
        planMarkdown: '# Existing plan',
        model: 'test-planner',
        promptVersion: 'planner-v1',
        createdAt: new Date('2026-03-04T12:00:00.000Z'),
      },
      reviewerOutput: {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        submissionId,
        scorePercent: 80,
        summary: 'Existing review',
        issuesJson: [],
        ambiguitiesJson: [],
        missingRequirementsJson: [],
        strongPointsJson: [],
        suggestionsJson: [],
        rawJson: {},
        model: 'test-reviewer',
        promptVersion: 'reviewer-v1',
        createdAt: new Date('2026-03-04T12:00:00.000Z'),
      },
    });
    prisma.plannerOutput.update.mockResolvedValue({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      submissionId,
      planMarkdown: '# Updated plan',
      model: 'gpt-4o-mini',
      promptVersion: 'planner-v1',
      createdAt: new Date('2026-03-04T12:03:00.000Z'),
    });
    prisma.reviewerOutput.update.mockResolvedValue({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      submissionId,
      scorePercent: 75,
      summary: 'Acceptable',
      issuesJson: [],
      ambiguitiesJson: [],
      missingRequirementsJson: [],
      strongPointsJson: [],
      suggestionsJson: [],
      rawJson: {},
      model: 'gpt-4o-mini',
      promptVersion: 'reviewer-v1',
      createdAt: new Date('2026-03-04T12:04:00.000Z'),
    });

    app = await createTestApp(prisma, { llmService });
    const agent = request(app.getHttpServer());
    const cookie = createAuthCookie();

    for (let count = 0; count < 5; count += 1) {
      await agent
        .post(`/submissions/${submissionId}/plan?force=true`)
        .set('Cookie', cookie)
        .expect(200);
    }

    await agent
      .post(`/submissions/${submissionId}/plan?force=true`)
      .set('Cookie', cookie)
      .expect(429);

    for (let count = 0; count < 5; count += 1) {
      await agent
        .post(`/submissions/${submissionId}/review?force=true`)
        .set('Cookie', cookie)
        .expect(200);
    }

    await agent
      .post(`/submissions/${submissionId}/review?force=true`)
      .set('Cookie', cookie)
      .expect(429);
  });
});
