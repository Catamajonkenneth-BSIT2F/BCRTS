import { IsEnum, IsInt, IsNotEmpty, IsPositive, IsString, MaxLength } from 'class-validator';
import { Channel } from '../../common/enums/channel.enum.js';

export class CreateNotificationDto {
  @IsInt()
  @IsPositive()
  requestId: number;

  @IsInt()
  @IsPositive()
  userId: number;

  @IsEnum(Channel)
  channel: Channel;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  message: string;
}
