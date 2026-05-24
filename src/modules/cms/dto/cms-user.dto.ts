import { IsEmail, IsString, IsNotEmpty, IsEnum, MaxLength } from 'class-validator';
import { CmsRole } from '../../../types';

export class CreateCmsUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsEnum(CmsRole)
  role!: CmsRole;
}
