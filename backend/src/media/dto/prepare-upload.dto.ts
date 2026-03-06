import { MediaKind } from '@prisma/client';
import { IsEnum, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export enum MediaTargetType {
  COURSE = 'COURSE',
  MODULE = 'MODULE',
  TASK = 'TASK',
}

export class PrepareUploadDto {
  @IsEnum(MediaKind)
  kind!: MediaKind;

  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @IsInt()
  @Min(1)
  fileSize!: number;

  @IsEnum(MediaTargetType)
  targetType!: MediaTargetType;

  @IsString()
  @IsNotEmpty()
  targetId!: string;
}
