import { IsString, IsUUID, Length } from 'class-validator';

export class OpenChildRequestDto {
  @IsString()
  @Length(1, 200)
  term!: string;

  @IsUUID()
  parentNodeId!: string;

  @IsString()
  @Length(1, 12000)
  contextText!: string;
}
