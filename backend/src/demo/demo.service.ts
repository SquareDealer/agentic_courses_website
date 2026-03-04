import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { CourseAccessService } from '../course-access/course-access.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DemoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly courseAccessService: CourseAccessService,
  ) {}

  async startDemo(userId: string, courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        isPublished: true,
      },
      select: {
        id: true,
        demoModuleId: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Published course not found');
    }

    if (!course.demoModuleId) {
      throw new ConflictException('Course demo is not configured');
    }

    const access = await this.courseAccessService.upsertDemoAccess(userId, courseId);

    return {
      courseId: course.id,
      demoModuleId: course.demoModuleId,
      accessType: access.accessType,
    };
  }
}
