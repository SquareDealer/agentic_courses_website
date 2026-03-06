import { Injectable, NotFoundException } from '@nestjs/common';

import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: MediaService,
  ) {}

  async listPublishedCourses() {
    const courses = await this.prisma.course.findMany({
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
        media: {
          orderBy: {
            order: 'asc',
          },
          select: {
            id: true,
          },
        },
      },
    });

    return Promise.all(
      courses.map(async (course) => ({
        ...course,
        media: await this.mediaService.getResolvedCourseMedia(course.id),
      })),
    );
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

    return {
      ...course,
      media: await this.mediaService.getResolvedCourseMedia(course.id),
    };
  }
}
