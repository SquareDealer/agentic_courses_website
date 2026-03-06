import type { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import request from 'supertest';

import {
  createAuthCookie,
  createPrismaMock,
  createTestApp,
} from './helpers/test-app';

describe('Admin (e2e)', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('admin content management supports catalog CRUD, access grants, and user listing', async () => {
    const prisma = createPrismaMock();
    const adminCookie = createAuthCookie({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    prisma.course.create.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Course One',
      description: 'Course description',
      isPublished: false,
      demoModuleId: null,
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    // assertTitleUnique: no existing course with this title
    prisma.course.findFirst.mockResolvedValue(null);
    prisma.module.create.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      courseId: '22222222-2222-4222-8222-222222222222',
      title: 'Module One',
      order: 1,
      contentMarkdown: '# Module',
      finalTaskId: null,
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    prisma.task.create.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      moduleId: '33333333-3333-4333-8333-333333333333',
      title: 'Task One',
      taskType: 'SPEC_MD',
      promptMarkdown: 'Prompt',
      rubricMarkdown: 'Rubric',
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    prisma.course.findUnique
      .mockResolvedValueOnce({
        id: '22222222-2222-4222-8222-222222222222',
      })
      .mockResolvedValueOnce({
        id: '22222222-2222-4222-8222-222222222222',
      })
      .mockResolvedValueOnce({
        id: '22222222-2222-4222-8222-222222222222',
      });
    prisma.module.findUnique
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
      })
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
      })
      .mockResolvedValueOnce({
        id: '33333333-3333-4333-8333-333333333333',
        courseId: '22222222-2222-4222-8222-222222222222',
      });
    prisma.task.findUnique
      .mockResolvedValueOnce({
        id: '44444444-4444-4444-8444-444444444444',
        moduleId: '33333333-3333-4333-8333-333333333333',
      })
      .mockResolvedValueOnce({
        id: '44444444-4444-4444-8444-444444444444',
        moduleId: '33333333-3333-4333-8333-333333333333',
      });
    prisma.module.update.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      courseId: '22222222-2222-4222-8222-222222222222',
      title: 'Module One',
      order: 1,
      contentMarkdown: '# Module',
      finalTaskId: '44444444-4444-4444-8444-444444444444',
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    prisma.course.update.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Course One',
      description: 'Course description',
      isPublished: true,
      demoModuleId: '33333333-3333-4333-8333-333333333333',
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    });
    prisma.courseAccess.upsert.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
      userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      courseId: '22222222-2222-4222-8222-222222222222',
      accessType: 'FULL',
      grantedByUserId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      createdAt: '2026-03-04T00:00:00.000Z',
    });
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        email: 'user@example.com',
        role: 'USER',
        createdAt: '2026-03-04T00:00:00.000Z',
        courseAccesses: [
          {
            courseId: '22222222-2222-4222-8222-222222222222',
            accessType: 'FULL',
            grantedByUserId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            createdAt: '2026-03-04T00:00:00.000Z',
          },
        ],
      },
    ]);
    prisma.courseAccess.findUnique.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
    });
    prisma.courseAccess.delete.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
    });

    app = await createTestApp(prisma);

    await request(app.getHttpServer())
      .post('/admin/courses')
      .set('Cookie', adminCookie)
      .send({
        title: 'Course One',
        description: 'Course description',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/admin/courses/22222222-2222-4222-8222-222222222222/modules')
      .set('Cookie', adminCookie)
      .send({
        title: 'Module One',
        order: 1,
        contentMarkdown: '# Module',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/admin/modules/33333333-3333-4333-8333-333333333333/tasks')
      .set('Cookie', adminCookie)
      .send({
        title: 'Task One',
        taskType: 'SPEC_MD',
        promptMarkdown: 'Prompt',
        rubricMarkdown: 'Rubric',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch('/admin/modules/33333333-3333-4333-8333-333333333333')
      .set('Cookie', adminCookie)
      .send({
        finalTaskId: '44444444-4444-4444-8444-444444444444',
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch('/admin/courses/22222222-2222-4222-8222-222222222222')
      .set('Cookie', adminCookie)
      .send({
        isPublished: true,
        demoModuleId: '33333333-3333-4333-8333-333333333333',
      })
      .expect(200);

    const grantResponse = await request(app.getHttpServer())
      .post('/admin/course-access')
      .set('Cookie', adminCookie)
      .send({
        userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        courseId: '22222222-2222-4222-8222-222222222222',
        accessType: 'FULL',
      })
      .expect(201);

    expect(grantResponse.body.accessType).toBe('FULL');

    const usersResponse = await request(app.getHttpServer())
      .get('/admin/users')
      .set('Cookie', adminCookie)
      .expect(200);

    expect(usersResponse.body).toHaveLength(1);
    expect(usersResponse.body[0].courseAccesses[0].accessType).toBe('FULL');

    await request(app.getHttpServer())
      .delete(
        '/admin/course-access/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/22222222-2222-4222-8222-222222222222',
      )
      .set('Cookie', adminCookie)
      .expect(204);
  });

  it('bug #1: admin can GET and PATCH module on newly created course (no 403)', async () => {
    const prisma = createPrismaMock();
    const adminCookie = createAuthCookie({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    const moduleData = {
      id: '33333333-3333-4333-8333-333333333333',
      courseId: '22222222-2222-4222-8222-222222222222',
      title: 'Module One',
      order: 1,
      contentMarkdown: '# Module',
      finalTaskId: null,
      createdAt: '2026-03-05T00:00:00.000Z',
      tasks: [],
    };

    // GET /admin/modules/:moduleId
    prisma.module.findUnique.mockResolvedValueOnce(moduleData);
    // PATCH /admin/modules/:moduleId — ensureModuleExists + update
    prisma.module.findUnique.mockResolvedValueOnce({ id: moduleData.id });
    prisma.module.update.mockResolvedValue({
      ...moduleData,
      title: 'Updated Module',
    });

    app = await createTestApp(prisma);

    const getRes = await request(app.getHttpServer())
      .get('/admin/modules/33333333-3333-4333-8333-333333333333')
      .set('Cookie', adminCookie)
      .expect(200);

    expect(getRes.body.id).toBe('33333333-3333-4333-8333-333333333333');
    expect(getRes.body.title).toBe('Module One');

    const patchRes = await request(app.getHttpServer())
      .patch('/admin/modules/33333333-3333-4333-8333-333333333333')
      .set('Cookie', adminCookie)
      .send({ title: 'Updated Module' })
      .expect(200);

    expect(patchRes.body.title).toBe('Updated Module');
  });

  it('bug #2/#3: admin can fetch course by id regardless of published status', async () => {
    const prisma = createPrismaMock();
    const adminCookie = createAuthCookie({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    const unpublishedCourse = {
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Draft Course',
      description: 'A draft',
      isPublished: false,
      demoModuleId: null,
      createdAt: '2026-03-05T00:00:00.000Z',
      modules: [],
    };

    prisma.course.findUnique.mockResolvedValue(unpublishedCourse);

    app = await createTestApp(prisma);

    const res = await request(app.getHttpServer())
      .get('/admin/courses/22222222-2222-4222-8222-222222222222')
      .set('Cookie', adminCookie)
      .expect(200);

    expect(res.body.isPublished).toBe(false);
    expect(res.body.title).toBe('Draft Course');
  });

  it('bug #3: admin can create a draft course (published=false)', async () => {
    const prisma = createPrismaMock();
    const adminCookie = createAuthCookie({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    prisma.course.findFirst.mockResolvedValue(null); // no duplicate title
    prisma.course.create.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Draft Course',
      description: 'A draft',
      isPublished: false,
      demoModuleId: null,
      createdAt: '2026-03-05T00:00:00.000Z',
    });

    app = await createTestApp(prisma);

    const res = await request(app.getHttpServer())
      .post('/admin/courses')
      .set('Cookie', adminCookie)
      .send({ title: 'Draft Course', description: 'A draft', isPublished: false })
      .expect(201);

    expect(res.body.isPublished).toBe(false);
    expect(res.body.id).toBe('22222222-2222-4222-8222-222222222222');
  });

  it('bug #4: creating course with duplicate title returns 409', async () => {
    const prisma = createPrismaMock();
    const adminCookie = createAuthCookie({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });

    // Simulate existing course with the same title (case-insensitive match)
    prisma.course.findFirst.mockResolvedValue({
      id: '99999999-9999-4999-8999-999999999999',
    });

    app = await createTestApp(prisma);

    const res = await request(app.getHttpServer())
      .post('/admin/courses')
      .set('Cookie', adminCookie)
      .send({ title: 'Existing Course', description: 'Duplicate' })
      .expect(409);

    expect(res.body.message).toMatch(/title/i);
  });
});
