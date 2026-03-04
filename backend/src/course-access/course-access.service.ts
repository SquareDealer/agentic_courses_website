import { Injectable } from '@nestjs/common';
import { AccessType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CourseAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertDemoAccess(userId: string, courseId: string) {
    const existingAccess = await this.prisma.courseAccess.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: {
        id: true,
        accessType: true,
      },
    });

    if (existingAccess) {
      return existingAccess;
    }

    return this.prisma.courseAccess.create({
      data: {
        userId,
        courseId,
        accessType: AccessType.DEMO,
      },
      select: {
        id: true,
        accessType: true,
      },
    });
  }
}
