import { ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { Role } from '@prisma/client';
import cookieParser from 'cookie-parser';

import { AppModule } from '../../src/app.module';
import { AUTH_COOKIE_NAME } from '../../src/auth/auth.constants';
import type { AuthUser } from '../../src/auth/types/auth-user.type';
import { LlmService } from '../../src/llm/llm.service';
import { PrismaService } from '../../src/prisma/prisma.service';

export type PrismaMock = {
  user: {
    findUnique: jest.Mock;
    findMany: jest.Mock;
    create: jest.Mock;
  };
  course: {
    findMany: jest.Mock;
    findFirst: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  module: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  task: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  taskSubmission: {
    create: jest.Mock;
    findFirst: jest.Mock;
  };
  plannerOutput: {
    create: jest.Mock;
    update: jest.Mock;
  };
  reviewerOutput: {
    create: jest.Mock;
    update: jest.Mock;
  };
  courseAccess: {
    findUnique: jest.Mock;
    create: jest.Mock;
    upsert: jest.Mock;
    delete: jest.Mock;
  };
};

export function createPrismaMock() {
  return {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    course: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    module: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    task: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    taskSubmission: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    plannerOutput: {
      create: jest.fn(),
      update: jest.fn(),
    },
    reviewerOutput: {
      create: jest.fn(),
      update: jest.fn(),
    },
    courseAccess: {
      findUnique: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
      delete: jest.fn(),
    },
  } satisfies PrismaMock;
}

export async function createTestApp(
  prismaMock: PrismaMock,
  overrides?: {
    llmService?: Pick<LlmService, 'createChatCompletion'>;
  },
): Promise<INestApplication> {
  process.env.JWT_SECRET = 'test-secret';

  const builder = Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(prismaMock as unknown as PrismaService);

  if (overrides?.llmService) {
    builder.overrideProvider(LlmService).useValue(overrides.llmService);
  }

  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  await app.init();

  return app;
}

export function createAuthCookie(
  overrides: Partial<AuthUser> = {},
): string {
  const user: AuthUser = {
    id: overrides.id ?? '11111111-1111-4111-8111-111111111111',
    email: overrides.email ?? 'user@example.com',
    role: overrides.role ?? Role.USER,
  };
  const jwtService = new JwtService({ secret: 'test-secret' });
  const token = jwtService.sign(user);

  return `${AUTH_COOKIE_NAME}=${token}`;
}
