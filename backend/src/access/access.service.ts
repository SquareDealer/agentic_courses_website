import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AccessType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async assertModuleReadAccess(
    userId: string,
    moduleId: string,
    role?: string,
  ) {
    const moduleRecord = await this.prisma.module.findUnique({
      where: {
        id: moduleId,
      },
      select: {
        id: true,
        courseId: true,
        course: {
          select: {
            demoModuleId: true,
          },
        },
      },
    });

    if (!moduleRecord) {
      throw new NotFoundException('Module not found');
    }

    // Admins bypass course-access restrictions and can read any module.
    if (role === 'ADMIN') {
      return {
        courseId: moduleRecord.courseId,
        accessType: AccessType.FULL,
      };
    }

    const courseAccess = await this.prisma.courseAccess.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: moduleRecord.courseId,
        },
      },
      select: {
        accessType: true,
      },
    });

    if (!courseAccess) {
      throw new ForbiddenException('No access to this course');
    }

    if (
      courseAccess.accessType === AccessType.DEMO &&
      moduleRecord.course.demoModuleId !== moduleRecord.id
    ) {
      throw new ForbiddenException('Demo access is limited to the demo module');
    }

    return {
      courseId: moduleRecord.courseId,
      accessType: courseAccess.accessType,
    };
  }

  async assertTaskReadAccess(userId: string, taskId: string, role?: string) {
    const taskRecord = await this.prisma.task.findUnique({
      where: {
        id: taskId,
      },
      select: {
        id: true,
        moduleId: true,
      },
    });

    if (!taskRecord) {
      throw new NotFoundException('Task not found');
    }

    await this.assertModuleReadAccess(userId, taskRecord.moduleId, role);

    return {
      moduleId: taskRecord.moduleId,
    };
  }
}
