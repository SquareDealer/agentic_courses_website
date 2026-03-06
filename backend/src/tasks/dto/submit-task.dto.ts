import { IsString, Length } from 'class-validator';

export class SubmitTaskDto {
  @IsString()
  @Length(1, 12000)
  specMarkdown!: string;
}
