import type { INestApplication } from '@nestjs/common';
import bcrypt from 'bcrypt';
import request from 'supertest';

import { AUTH_SALT_ROUNDS } from '../src/auth/auth.constants';
import { createPrismaMock, createTestApp } from './helpers/test-app';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('registers a user with a normalized email', async () => {
    const prisma = createPrismaMock();

    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'user@example.com',
      role: 'USER',
    });

    app = await createTestApp(prisma);

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'USER@Example.com',
        password: 'password123',
      })
      .expect(201);

    expect(response.body).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'user@example.com',
      role: 'USER',
    });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'user@example.com',
        }),
      }),
    );
  });

  it('logs in and returns the current user from /me', async () => {
    const prisma = createPrismaMock();
    const passwordHash = await bcrypt.hash('password123', AUTH_SALT_ROUNDS);

    prisma.user.findUnique
      .mockResolvedValueOnce({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'user@example.com',
        passwordHash,
        role: 'USER',
      })
      .mockResolvedValueOnce({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'user@example.com',
        role: 'USER',
      });

    app = await createTestApp(prisma);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'user@example.com',
        password: 'password123',
      })
      .expect(200);

    const cookie = (loginResponse.headers['set-cookie'][0] as string).split(
      ';',
      1,
    )[0];

    expect(cookie).toContain('auth_token=');
    expect(loginResponse.body).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'user@example.com',
      role: 'USER',
    });

    const meResponse = await request(app.getHttpServer())
      .get('/me')
      .set('Cookie', cookie)
      .expect(200);

    expect(meResponse.body).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'user@example.com',
      role: 'USER',
    });
  });
});
