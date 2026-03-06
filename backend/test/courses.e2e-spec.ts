import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createPrismaMock, createTestApp } from './helpers/test-app';

describe('Courses (e2e)', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('lets guests load the published catalog and course detail, but rejects protected learning routes', async () => {
    const prisma = createPrismaMock();

    prisma.course.findMany.mockResolvedValue([
      {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Course One',
        description: 'Published course',
        demoModuleId: '33333333-3333-4333-8333-333333333333',
      },
    ]);
    prisma.course.findFirst.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Course One',
      description: 'Published course',
      demoModuleId: '33333333-3333-4333-8333-333333333333',
      modules: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          title: 'Demo Module',
          order: 1,
        },
      ],
    });

    app = await createTestApp(prisma);

    const catalogResponse = await request(app.getHttpServer())
      .get('/courses')
      .expect(200);

    expect(catalogResponse.body).toHaveLength(1);
    expect(catalogResponse.body[0].title).toBe('Course One');

    const detailResponse = await request(app.getHttpServer())
      .get('/courses/22222222-2222-4222-8222-222222222222')
      .expect(200);

    expect(detailResponse.body).toEqual({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Course One',
      description: 'Published course',
      demoModuleId: '33333333-3333-4333-8333-333333333333',
      media: [],
      modules: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          title: 'Demo Module',
          order: 1,
        },
      ],
    });

    await request(app.getHttpServer())
      .get('/modules/33333333-3333-4333-8333-333333333333')
      .expect(401);
  });
});
