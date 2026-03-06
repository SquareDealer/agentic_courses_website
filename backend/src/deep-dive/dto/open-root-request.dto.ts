import { IsEnum, IsString, IsUUID, Length } from 'class-validator';

export enum DeepDiveSourceType {
  MODULE_TERM = 'MODULE_TERM',
  REVIEW_TERM = 'REVIEW_TERM',
}

export class OpenRootRequestDto {
  @IsString()
  @Length(1, 200)
  term!: string;

  @IsString()
  @Length(1, 12000)
  contextText!: string;

  @IsEnum(DeepDiveSourceType)
  sourceType!: DeepDiveSourceType;

  @IsUUID()
  courseId!: string;

  @IsUUID()
  moduleId!: string;
}
