import { AccessType } from '@prisma/client';
import { IsEnum, IsUUID } from 'class-validator';

export class GrantCourseAccessDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  courseId!: string;

  @IsEnum(AccessType)
  accessType!: AccessType;
}
