import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import {
  createAuthCookie,
  createPrismaMock,
  createTestApp,
} from './helpers/test-app';

describe('Learning (e2e)', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('start demo grants demo access and returns the demo module id', async () => {
    const prisma = createPrismaMock();

    prisma.course.findFirst.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      demoModuleId: '33333333-3333-4333-8333-333333333333',
    });
    prisma.courseAccess.findUnique.mockResolvedValue(null);
    prisma.courseAccess.create.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      accessType: 'DEMO',
    });

    app = await createTestApp(prisma);

    const response = await request(app.getHttpServer())
      .post('/courses/22222222-2222-4222-8222-222222222222/demo/start')
      .set('Cookie', createAuthCookie())
      .expect(201);

    expect(response.body).toEqual({
      courseId: '22222222-2222-4222-8222-222222222222',
      demoModuleId: '33333333-3333-4333-8333-333333333333',
      accessType: 'DEMO',
    });
  });

  it('demo access allows only the demo module and its task content', async () => {
    const prisma = createPrismaMock();

    prisma.module.findUnique
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
        courseId: '22222222-2222-4222-8222-222222222222',
        course: {
          demoModuleId: '33333333-3333-4333-8333-333333333333',
        },
      })
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
        courseId: '22222222-2222-4222-8222-222222222222',
        title: 'Demo Module',
        order: 1,
        contentMarkdown: '# Demo',
        finalTaskId: '55555555-5555-4555-8555-555555555555',
        tasks: [
          {
            id: '66666666-6666-4666-8666-666666666666',
            title: 'Task One',
            taskType: 'SPEC_MD',
          },
        ],
      })
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
        courseId: '22222222-2222-4222-8222-222222222222',
        course: {
          demoModuleId: '33333333-3333-4333-8333-333333333333',
        },
      })
      .mockResolvedValueOnce({
        id: '77777777-7777-4777-8777-777777777777',
        courseId: '22222222-2222-4222-8222-222222222222',
        course: {
          demoModuleId: '33333333-3333-4333-8333-333333333333',
        },
      });
    prisma.courseAccess.findUnique
      .mockResolvedValueOnce({
        accessType: 'DEMO',
      })
      .mockResolvedValueOnce({
        accessType: 'DEMO',
      })
      .mockResolvedValueOnce({
        accessType: 'DEMO',
      });
    prisma.task.findUnique
      .mockResolvedValueOnce({
        id: '66666666-6666-4666-8666-666666666666',
        moduleId: '33333333-3333-4333-8333-333333333333',
      })
      .mockResolvedValueOnce({
        id: '66666666-6666-4666-8666-666666666666',
        moduleId: '33333333-3333-4333-8333-333333333333',
        title: 'Task One',
        taskType: 'SPEC_MD',
        promptMarkdown: 'Prompt',
        rubricMarkdown: 'Rubric',
      });

    app = await createTestApp(prisma);
    const cookie = createAuthCookie();

    await request(app.getHttpServer())
      .get('/modules/33333333-3333-4333-8333-333333333333')
      .set('Cookie', cookie)
      .expect(200);

    const taskResponse = await request(app.getHttpServer())
      .get('/tasks/66666666-6666-4666-8666-666666666666')
      .set('Cookie', cookie)
      .expect(200);

    expect(taskResponse.body).toEqual({
      id: '66666666-6666-4666-8666-666666666666',
      moduleId: '33333333-3333-4333-8333-333333333333',
      title: 'Task One',
      taskType: 'SPEC_MD',
      promptMarkdown: 'Prompt',
      rubricMarkdown: 'Rubric',
      media: [],
    });

    await request(app.getHttpServer())
      .get('/modules/77777777-7777-4777-8777-777777777777')
      .set('Cookie', cookie)
      .expect(403);
  });

  it('full access allows a user to read any module in the course', async () => {
    const prisma = createPrismaMock();

    prisma.module.findUnique
      .mockResolvedValueOnce({
        id: '77777777-7777-4777-8777-777777777777',
        courseId: '22222222-2222-4222-8222-222222222222',
        course: {
          demoModuleId: '33333333-3333-4333-8333-333333333333',
        },
      })
      .mockResolvedValueOnce({
        id: '77777777-7777-4777-8777-777777777777',
        courseId: '22222222-2222-4222-8222-222222222222',
        title: 'Locked Module',
        order: 2,
        contentMarkdown: '# Full',
        finalTaskId: null,
        tasks: [],
      });
    prisma.courseAccess.findUnique.mockResolvedValue({
      accessType: 'FULL',
    });

    app = await createTestApp(prisma);

    const response = await request(app.getHttpServer())
      .get('/modules/77777777-7777-4777-8777-777777777777')
      .set('Cookie', createAuthCookie())
      .expect(200);

    expect(response.body.id).toBe('77777777-7777-4777-8777-777777777777');
    expect(response.body.title).toBe('Locked Module');
  });
});
