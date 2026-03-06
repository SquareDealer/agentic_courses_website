import { MediaKind } from '@prisma/client';

export const MEDIA_ALLOWED_MIME_TYPES: Record<MediaKind, string[]> = {
  [MediaKind.IMAGE]: ['image/jpeg', 'image/png', 'image/webp'],
  [MediaKind.VIDEO]: ['video/mp4'],
  [MediaKind.FILE]: ['application/pdf'],
};

export const MEDIA_MAX_FILE_SIZE_BYTES: Record<MediaKind, number> = {
  [MediaKind.IMAGE]: 10 * 1024 * 1024,
  [MediaKind.VIDEO]: 500 * 1024 * 1024,
  [MediaKind.FILE]: 100 * 1024 * 1024,
};

export const MEDIA_BUCKET_BY_KIND: Record<MediaKind, string> = {
  [MediaKind.IMAGE]: 'course-images',
  [MediaKind.VIDEO]: 'course-videos',
  [MediaKind.FILE]: 'course-files',
};

export const MEDIA_FOLDER_BY_KIND: Record<MediaKind, string> = {
  [MediaKind.IMAGE]: 'images',
  [MediaKind.VIDEO]: 'videos',
  [MediaKind.FILE]: 'files',
};

export const MEDIA_TARGET_FOLDERS = {
  COURSE: 'courses',
  MODULE: 'modules',
  TASK: 'tasks',
} as const;

export const DEFAULT_MEDIA_URL_TTL_SEC = 60 * 10;
