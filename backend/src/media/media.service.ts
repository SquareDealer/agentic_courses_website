import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MediaKind, type Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';

import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_MEDIA_URL_TTL_SEC,
  MEDIA_ALLOWED_MIME_TYPES,
  MEDIA_BUCKET_BY_KIND,
  MEDIA_FOLDER_BY_KIND,
  MEDIA_MAX_FILE_SIZE_BYTES,
  MEDIA_TARGET_FOLDERS,
} from './media.constants';
import { ConfirmMediaDto } from './dto/confirm-media.dto';
import { PrepareUploadDto, MediaTargetType } from './dto/prepare-upload.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import type { MediaDto } from './types/media.dto.type';
import { MediaStorageService } from './media-storage.service';

type EntityTarget = {
  type: MediaTargetType;
  id: string;
};

type MediaRow = {
  id: string;
  kind: MediaKind;
  title: string;
  description: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  order: number;
};

@Injectable()
export class MediaService {
  private readonly mediaUrlTtlSec: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaStorageService: MediaStorageService,
  ) {
    const configuredTtl = Number(process.env.MEDIA_SIGNED_URL_TTL_SEC ?? NaN);
    this.mediaUrlTtlSec =
      Number.isFinite(configuredTtl) && configuredTtl > 0
        ? configuredTtl
        : DEFAULT_MEDIA_URL_TTL_SEC;
  }

  async prepareUpload(input: PrepareUploadDto) {
    this.validateMimeTypeAndSize(input.kind, input.mimeType, input.fileSize);
    await this.assertTargetExists({ type: input.targetType, id: input.targetId });

    const bucket = MEDIA_BUCKET_BY_KIND[input.kind];
    const storageKey = this.buildStorageKey(input);

    const { uploadUrl } = await this.mediaStorageService.createSignedUploadUrl(
      bucket,
      storageKey,
    );

    return {
      bucket,
      storageKey,
      uploadUrl,
    };
  }

  async createCourseMedia(courseId: string, input: ConfirmMediaDto) {
    await this.assertCourseExists(courseId);
    await this.assertStorageKeyMatchesTarget(
      { type: MediaTargetType.COURSE, id: courseId },
      input,
    );

    const order =
      input.order ?? (await this.getNextOrder('course', { courseId }));

    const created = await this.prisma.courseMedia.create({
      data: {
        courseId,
        kind: input.kind,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        fileSize: input.fileSize,
        width: input.width,
        height: input.height,
        durationSec: input.durationSec,
        order,
      },
      select: this.mediaSelect,
    });

    return this.toMediaDto(created);
  }

  async createModuleMedia(moduleId: string, input: ConfirmMediaDto) {
    await this.assertModuleExists(moduleId);
    await this.assertStorageKeyMatchesTarget(
      { type: MediaTargetType.MODULE, id: moduleId },
      input,
    );

    const order =
      input.order ?? (await this.getNextOrder('module', { moduleId }));

    const created = await this.prisma.moduleMedia.create({
      data: {
        moduleId,
        kind: input.kind,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        fileSize: input.fileSize,
        width: input.width,
        height: input.height,
        durationSec: input.durationSec,
        order,
      },
      select: this.mediaSelect,
    });

    return this.toMediaDto(created);
  }

  async createTaskMedia(taskId: string, input: ConfirmMediaDto) {
    await this.assertTaskExists(taskId);
    await this.assertStorageKeyMatchesTarget(
      { type: MediaTargetType.TASK, id: taskId },
      input,
    );

    const order =
      input.order ?? (await this.getNextOrder('task', { taskId }));

    const created = await this.prisma.taskMedia.create({
      data: {
        taskId,
        kind: input.kind,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        fileSize: input.fileSize,
        width: input.width,
        height: input.height,
        durationSec: input.durationSec,
        order,
      },
      select: this.mediaSelect,
    });

    return this.toMediaDto(created);
  }

  async listCourseMedia(courseId: string) {
    await this.assertCourseExists(courseId);

    const rows =
      (await this.prisma.courseMedia.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((item) => this.toMediaDto(item)));
  }

  async listModuleMedia(moduleId: string) {
    await this.assertModuleExists(moduleId);

    const rows =
      (await this.prisma.moduleMedia.findMany({
      where: { moduleId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((item) => this.toMediaDto(item)));
  }

  async listTaskMedia(taskId: string) {
    await this.assertTaskExists(taskId);

    const rows =
      (await this.prisma.taskMedia.findMany({
      where: { taskId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((item) => this.toMediaDto(item)));
  }

  async updateCourseMedia(courseId: string, mediaId: string, input: UpdateMediaDto) {
    const existing = await this.prisma.courseMedia.findFirst({
      where: { id: mediaId, courseId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Course media not found');
    }

    const updated = await this.prisma.courseMedia.update({
      where: { id: mediaId },
      data: this.buildUpdateData(input),
      select: this.mediaSelect,
    });

    return this.toMediaDto(updated);
  }

  async updateModuleMedia(moduleId: string, mediaId: string, input: UpdateMediaDto) {
    const existing = await this.prisma.moduleMedia.findFirst({
      where: { id: mediaId, moduleId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Module media not found');
    }

    const updated = await this.prisma.moduleMedia.update({
      where: { id: mediaId },
      data: this.buildUpdateData(input),
      select: this.mediaSelect,
    });

    return this.toMediaDto(updated);
  }

  async updateTaskMedia(taskId: string, mediaId: string, input: UpdateMediaDto) {
    const existing = await this.prisma.taskMedia.findFirst({
      where: { id: mediaId, taskId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Task media not found');
    }

    const updated = await this.prisma.taskMedia.update({
      where: { id: mediaId },
      data: this.buildUpdateData(input),
      select: this.mediaSelect,
    });

    return this.toMediaDto(updated);
  }

  async deleteCourseMedia(courseId: string, mediaId: string) {
    const existing = await this.prisma.courseMedia.findFirst({
      where: { id: mediaId, courseId },
      select: {
        id: true,
        kind: true,
        storageKey: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Course media not found');
    }

    await this.mediaStorageService.removeObject(
      MEDIA_BUCKET_BY_KIND[existing.kind],
      existing.storageKey,
    );

    await this.prisma.courseMedia.delete({
      where: { id: mediaId },
    });
  }

  async deleteModuleMedia(moduleId: string, mediaId: string) {
    const existing = await this.prisma.moduleMedia.findFirst({
      where: { id: mediaId, moduleId },
      select: {
        id: true,
        kind: true,
        storageKey: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Module media not found');
    }

    await this.mediaStorageService.removeObject(
      MEDIA_BUCKET_BY_KIND[existing.kind],
      existing.storageKey,
    );

    await this.prisma.moduleMedia.delete({
      where: { id: mediaId },
    });
  }

  async deleteTaskMedia(taskId: string, mediaId: string) {
    const existing = await this.prisma.taskMedia.findFirst({
      where: { id: mediaId, taskId },
      select: {
        id: true,
        kind: true,
        storageKey: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Task media not found');
    }

    await this.mediaStorageService.removeObject(
      MEDIA_BUCKET_BY_KIND[existing.kind],
      existing.storageKey,
    );

    await this.prisma.taskMedia.delete({
      where: { id: mediaId },
    });
  }

  async getResolvedCourseMedia(courseId: string) {
    const rows =
      (await this.prisma.courseMedia.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((row) => this.toMediaDto(row)));
  }

  async getResolvedModuleMedia(moduleId: string) {
    const rows =
      (await this.prisma.moduleMedia.findMany({
      where: { moduleId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((row) => this.toMediaDto(row)));
  }

  async getResolvedTaskMedia(taskId: string) {
    const rows =
      (await this.prisma.taskMedia.findMany({
      where: { taskId },
      orderBy: { order: 'asc' },
      select: this.mediaSelect,
      })) ?? [];

    return Promise.all(rows.map((row) => this.toMediaDto(row)));
  }

  private async toMediaDto(row: MediaRow): Promise<MediaDto> {
    const bucket = MEDIA_BUCKET_BY_KIND[row.kind];
    const url = await this.mediaStorageService.createSignedReadUrl(
      bucket,
      row.storageKey,
      this.mediaUrlTtlSec,
    );

    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      description: row.description,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      width: row.width,
      height: row.height,
      durationSec: row.durationSec,
      order: row.order,
      url,
    };
  }

  private buildStorageKey(input: PrepareUploadDto) {
    const root = MEDIA_TARGET_FOLDERS[input.targetType];
    const folder = MEDIA_FOLDER_BY_KIND[input.kind];
    const safeName = this.sanitizeFilename(input.filename);

    return `${root}/${input.targetId}/${folder}/${randomUUID()}-${safeName}`;
  }

  private sanitizeFilename(filename: string) {
    const normalized = filename.toLowerCase().trim();
    const fallback = 'file';
    const safe = normalized.replace(/[^a-z0-9._-]/g, '-').replace(/-+/g, '-');
    const trimmed = safe.replace(/^-+|-+$/g, '');
    return trimmed || fallback;
  }

  private validateMimeTypeAndSize(kind: MediaKind, mimeType: string, fileSize: number) {
    const allowed = MEDIA_ALLOWED_MIME_TYPES[kind];
    if (!allowed.includes(mimeType)) {
      throw new BadRequestException(
        `Unsupported mime type for ${kind}: ${mimeType}`,
      );
    }

    const maxSize = MEDIA_MAX_FILE_SIZE_BYTES[kind];
    if (fileSize > maxSize) {
      throw new BadRequestException(
        `File size exceeds max allowed for ${kind}: ${maxSize} bytes`,
      );
    }
  }

  private async assertStorageKeyMatchesTarget(target: EntityTarget, input: ConfirmMediaDto) {
    this.validateMimeTypeAndSize(input.kind, input.mimeType, input.fileSize);

    const root = MEDIA_TARGET_FOLDERS[target.type];
    const folder = MEDIA_FOLDER_BY_KIND[input.kind];
    const expectedPrefix = `${root}/${target.id}/${folder}/`;

    if (!input.storageKey.startsWith(expectedPrefix)) {
      throw new BadRequestException('Storage key does not match target entity');
    }

    await this.mediaStorageService.assertObjectExists(
      MEDIA_BUCKET_BY_KIND[input.kind],
      input.storageKey,
    );
  }

  private async getNextOrder(
    entity: 'course' | 'module' | 'task',
    where: { courseId?: string; moduleId?: string; taskId?: string },
  ) {
    if (entity === 'course') {
      const result = await this.prisma.courseMedia.aggregate({
        where: { courseId: where.courseId },
        _max: { order: true },
      });
      return (result._max.order ?? -1) + 1;
    }

    if (entity === 'module') {
      const result = await this.prisma.moduleMedia.aggregate({
        where: { moduleId: where.moduleId },
        _max: { order: true },
      });
      return (result._max.order ?? -1) + 1;
    }

    const result = await this.prisma.taskMedia.aggregate({
      where: { taskId: where.taskId },
      _max: { order: true },
    });
    return (result._max.order ?? -1) + 1;
  }

  private buildUpdateData(input: UpdateMediaDto) {
    return {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description.trim() }
        : {}),
      ...(input.order !== undefined ? { order: input.order } : {}),
    };
  }

  private async assertTargetExists(target: EntityTarget) {
    if (target.type === MediaTargetType.COURSE) {
      await this.assertCourseExists(target.id);
      return;
    }

    if (target.type === MediaTargetType.MODULE) {
      await this.assertModuleExists(target.id);
      return;
    }

    await this.assertTaskExists(target.id);
  }

  private async assertCourseExists(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }
  }

  private async assertModuleExists(moduleId: string) {
    const moduleRecord = await this.prisma.module.findUnique({
      where: { id: moduleId },
      select: { id: true },
    });

    if (!moduleRecord) {
      throw new NotFoundException('Module not found');
    }
  }

  private async assertTaskExists(taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }
  }

  private readonly mediaSelect = {
    id: true,
    kind: true,
    title: true,
    description: true,
    storageKey: true,
    mimeType: true,
    fileSize: true,
    width: true,
    height: true,
    durationSec: true,
    order: true,
  } satisfies Prisma.CourseMediaSelect;
}
