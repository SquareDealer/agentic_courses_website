import { Injectable, NotFoundException } from '@nestjs/common';

import { AccessService } from '../access/access.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ModulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
    private readonly mediaService: MediaService,
  ) {}

  async getModuleById(userId: string, moduleId: string, role?: string) {
    await this.accessService.assertModuleReadAccess(userId, moduleId, role);

    const moduleRecord = await this.prisma.module.findUnique({
      where: {
        id: moduleId,
      },
      select: {
        id: true,
        courseId: true,
        title: true,
        order: true,
        contentMarkdown: true,
        finalTaskId: true,
        tasks: {
          orderBy: {
            createdAt: 'asc',
          },
          select: {
            id: true,
            title: true,
            taskType: true,
          },
        },
      },
    });

    if (!moduleRecord) {
      throw new NotFoundException('Module not found');
    }

    return {
      ...moduleRecord,
      media: await this.mediaService.getResolvedModuleMedia(moduleId),
    };
  }
}
