import { TaskType } from '@prisma/client';
import { IsEnum, IsString, Length } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsEnum(TaskType)
  taskType!: TaskType;

  @IsString()
  @Length(1, 20000)
  promptMarkdown!: string;

  @IsString()
  @Length(1, 20000)
  rubricMarkdown!: string;
}
