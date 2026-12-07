import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { RequestStatus } from '../../common/enums/request-status.enum.js';

export class UpdateDocumentRequestDto {
  @IsEnum(RequestStatus)
  status: RequestStatus;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  remarks?: string;
}
