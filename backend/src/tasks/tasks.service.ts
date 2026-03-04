import { Injectable, NotFoundException } from '@nestjs/common';

import { AccessService } from '../access/access.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: AccessService,
  ) {}

  async getTaskById(userId: string, taskId: string) {
    await this.accessService.assertTaskReadAccess(userId, taskId);

    const task = await this.prisma.task.findUnique({
      where: {
        id: taskId,
      },
      select: {
        id: true,
        moduleId: true,
        title: true,
        taskType: true,
        promptMarkdown: true,
        rubricMarkdown: true,
      },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }
}
