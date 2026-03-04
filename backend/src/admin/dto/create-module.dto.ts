import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

export class CreateModuleDto {
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsInt()
  @Min(1)
  order!: number;

  @IsString()
  @Length(1, 20000)
  contentMarkdown!: string;

  @IsOptional()
  @IsUUID()
  finalTaskId?: string | null;
}
