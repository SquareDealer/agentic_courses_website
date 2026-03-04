import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublishedCourses() {
    return this.prisma.course.findMany({
      where: {
        isPublished: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        description: true,
        demoModuleId: true,
      },
    });
  }

  async getPublishedCourseById(courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        isPublished: true,
      },
      select: {
        id: true,
        title: true,
        description: true,
        demoModuleId: true,
        modules: {
          orderBy: {
            order: 'asc',
          },
          select: {
            id: true,
            title: true,
            order: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Published course not found');
    }

    return course;
  }
}
