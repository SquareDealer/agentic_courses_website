import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { GrantCourseAccessDto } from './dto/grant-course-access.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { UpdateModuleDto } from './dto/update-module.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers() {
    return this.prisma.user.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        courseAccesses: {
          orderBy: {
            createdAt: 'desc',
          },
          select: {
            courseId: true,
            accessType: true,
            grantedByUserId: true,
            createdAt: true,
          },
        },
      },
    });
  }

  async listCourses() {
    return this.prisma.course.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        title: true,
        description: true,
        isPublished: true,
        demoModuleId: true,
        createdAt: true,
        modules: {
          orderBy: {
            order: 'asc',
          },
          select: {
            id: true,
            title: true,
            order: true,
            finalTaskId: true,
            createdAt: true,
            tasks: {
              orderBy: {
                createdAt: 'asc',
              },
              select: {
                id: true,
                title: true,
                taskType: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  }

  async getCourseById(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        ...this.courseDetailSelect,
        modules: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            title: true,
            order: true,
            finalTaskId: true,
            createdAt: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return course;
  }

  async getModuleById(moduleId: string) {
    const moduleRecord = await this.prisma.module.findUnique({
      where: { id: moduleId },
      select: {
        id: true,
        courseId: true,
        title: true,
        order: true,
        contentMarkdown: true,
        finalTaskId: true,
        createdAt: true,
        tasks: {
          orderBy: { createdAt: 'asc' },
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

    return moduleRecord;
  }

  async createCourse(input: CreateCourseDto) {
    await this.assertTitleUnique(input.title);
    await this.assertDemoModuleBelongsToCourse(input.demoModuleId, null);

    return this.prisma.course.create({
      data: {
        title: input.title.trim(),
        description: input.description.trim(),
        isPublished: input.isPublished ?? false,
        demoModuleId: input.demoModuleId,
      },
      select: this.courseDetailSelect,
    });
  }

  async updateCourse(courseId: string, input: UpdateCourseDto) {
    await this.ensureCourseExists(courseId);
    if (input.title !== undefined) {
      await this.assertTitleUnique(input.title, courseId);
    }
    await this.assertDemoModuleBelongsToCourse(input.demoModuleId, courseId);

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
        ...(input.isPublished !== undefined
          ? { isPublished: input.isPublished }
          : {}),
        ...(input.demoModuleId !== undefined
          ? { demoModuleId: input.demoModuleId }
          : {}),
      },
      select: this.courseDetailSelect,
    });
  }

  async deleteCourse(courseId: string) {
    await this.ensureCourseExists(courseId);

    await this.prisma.course.delete({
      where: { id: courseId },
    });
  }

  async createModule(courseId: string, input: CreateModuleDto) {
    await this.ensureCourseExists(courseId);
    await this.assertFinalTaskBelongsToModule(input.finalTaskId, null);

    try {
      return await this.prisma.module.create({
        data: {
          courseId,
          title: input.title.trim(),
          order: input.order,
          contentMarkdown: input.contentMarkdown.trim(),
          finalTaskId: input.finalTaskId,
        },
        select: this.moduleDetailSelect,
      });
    } catch (error) {
      this.handlePrismaConstraintError(error);
    }
  }

  async updateModule(moduleId: string, input: UpdateModuleDto) {
    await this.ensureModuleExists(moduleId);
    await this.assertFinalTaskBelongsToModule(input.finalTaskId, moduleId);

    try {
      return await this.prisma.module.update({
        where: { id: moduleId },
        data: {
          ...(input.title !== undefined ? { title: input.title.trim() } : {}),
          ...(input.order !== undefined ? { order: input.order } : {}),
          ...(input.contentMarkdown !== undefined
            ? { contentMarkdown: input.contentMarkdown.trim() }
            : {}),
          ...(input.finalTaskId !== undefined
            ? { finalTaskId: input.finalTaskId }
            : {}),
        },
        select: this.moduleDetailSelect,
      });
    } catch (error) {
      this.handlePrismaConstraintError(error);
    }
  }

  async deleteModule(moduleId: string) {
    await this.ensureModuleExists(moduleId);

    await this.prisma.module.delete({
      where: { id: moduleId },
    });
  }

  async createTask(moduleId: string, input: CreateTaskDto) {
    await this.ensureModuleExists(moduleId);

    return this.prisma.task.create({
      data: {
        moduleId,
        title: input.title.trim(),
        taskType: input.taskType,
        promptMarkdown: input.promptMarkdown.trim(),
        rubricMarkdown: input.rubricMarkdown.trim(),
      },
      select: this.taskDetailSelect,
    });
  }

  async updateTask(taskId: string, input: UpdateTaskDto) {
    await this.ensureTaskExists(taskId);

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.taskType !== undefined ? { taskType: input.taskType } : {}),
        ...(input.promptMarkdown !== undefined
          ? { promptMarkdown: input.promptMarkdown.trim() }
          : {}),
        ...(input.rubricMarkdown !== undefined
          ? { rubricMarkdown: input.rubricMarkdown.trim() }
          : {}),
      },
      select: this.taskDetailSelect,
    });
  }

  async deleteTask(taskId: string) {
    await this.ensureTaskExists(taskId);

    await this.prisma.task.delete({
      where: { id: taskId },
    });
  }

  async grantCourseAccess(adminUserId: string, input: GrantCourseAccessDto) {
    await this.ensureUserExists(input.userId);
    await this.ensureCourseExists(input.courseId);

    return this.prisma.courseAccess.upsert({
      where: {
        userId_courseId: {
          userId: input.userId,
          courseId: input.courseId,
        },
      },
      update: {
        accessType: input.accessType,
        grantedByUserId: adminUserId,
      },
      create: {
        userId: input.userId,
        courseId: input.courseId,
        accessType: input.accessType,
        grantedByUserId: adminUserId,
      },
      select: {
        id: true,
        userId: true,
        courseId: true,
        accessType: true,
        grantedByUserId: true,
        createdAt: true,
      },
    });
  }

  async revokeCourseAccess(userId: string, courseId: string) {
    const existingAccess = await this.prisma.courseAccess.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!existingAccess) {
      throw new NotFoundException('Course access not found');
    }

    await this.prisma.courseAccess.delete({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
    });
  }

  private async ensureUserExists(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }
  }

  private async ensureCourseExists(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }
  }

  private async ensureModuleExists(moduleId: string) {
    const moduleRecord = await this.prisma.module.findUnique({
      where: { id: moduleId },
      select: { id: true },
    });

    if (!moduleRecord) {
      throw new NotFoundException('Module not found');
    }
  }

  private async ensureTaskExists(taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }
  }

  private async assertDemoModuleBelongsToCourse(
    demoModuleId: string | null | undefined,
    courseId: string | null,
  ) {
    if (demoModuleId === undefined || demoModuleId === null) {
      return;
    }

    const demoModule = await this.prisma.module.findUnique({
      where: { id: demoModuleId },
      select: {
        id: true,
        courseId: true,
      },
    });

    if (!demoModule) {
      throw new NotFoundException('Demo module not found');
    }

    if (courseId && demoModule.courseId !== courseId) {
      throw new ConflictException('Demo module must belong to the target course');
    }

    if (!courseId) {
      throw new ConflictException(
        'A demo module can only be assigned after the course exists',
      );
    }
  }

  private async assertFinalTaskBelongsToModule(
    finalTaskId: string | null | undefined,
    moduleId: string | null,
  ) {
    if (finalTaskId === undefined || finalTaskId === null) {
      return;
    }

    const finalTask = await this.prisma.task.findUnique({
      where: { id: finalTaskId },
      select: {
        id: true,
        moduleId: true,
      },
    });

    if (!finalTask) {
      throw new NotFoundException('Final task not found');
    }

    if (moduleId && finalTask.moduleId !== moduleId) {
      throw new ConflictException('Final task must belong to the target module');
    }

    if (!moduleId) {
      throw new ConflictException(
        'A final task can only be assigned after the module exists',
      );
    }
  }

  private async assertTitleUnique(title: string, excludeCourseId?: string) {
    const normalized = title.trim().toLowerCase();
    const existing = await this.prisma.course.findFirst({
      where: {
        title: { equals: normalized, mode: 'insensitive' },
        ...(excludeCourseId ? { id: { not: excludeCourseId } } : {}),
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('A course with this title already exists');
    }
  }

  private handlePrismaConstraintError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Unique constraint violation');
    }

    throw error;
  }

  private readonly courseDetailSelect = {
    id: true,
    title: true,
    description: true,
    isPublished: true,
    demoModuleId: true,
    createdAt: true,
  } satisfies Prisma.CourseSelect;

  private readonly moduleDetailSelect = {
    id: true,
    courseId: true,
    title: true,
    order: true,
    contentMarkdown: true,
    finalTaskId: true,
    createdAt: true,
  } satisfies Prisma.ModuleSelect;

  private readonly taskDetailSelect = {
    id: true,
    moduleId: true,
    title: true,
    taskType: true,
    promptMarkdown: true,
    rubricMarkdown: true,
    createdAt: true,
  } satisfies Prisma.TaskSelect;
}
