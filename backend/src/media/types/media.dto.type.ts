import type { MediaKind } from '@prisma/client';

export type MediaDto = {
  id: string;
  kind: MediaKind;
  title: string;
  description: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  order: number;
  url: string;
};
