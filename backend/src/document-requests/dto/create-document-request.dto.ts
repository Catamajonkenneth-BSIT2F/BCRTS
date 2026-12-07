import { IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';

export class CreateDocumentRequestDto {
  @IsInt()
  @IsPositive()
  documentTypeId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  purpose: string;
}
