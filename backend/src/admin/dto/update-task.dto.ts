import { TaskType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  title?: string;

  @IsOptional()
  @IsEnum(TaskType)
  taskType?: TaskType;

  @IsOptional()
  @IsString()
  @Length(1, 20000)
  promptMarkdown?: string;

  @IsOptional()
  @IsString()
  @Length(1, 20000)
  rubricMarkdown?: string;
}
