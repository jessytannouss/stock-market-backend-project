import { IsString, IsNotEmpty, IsNumber, IsPositive, IsEnum } from 'class-validator';
import { AlertDirection } from '../schemas/price-alert.schema';

export class CreatePriceAlertDto {
  @IsString()
  @IsNotEmpty()
  stockId!: string;

  @IsNumber()
  @IsPositive()
  targetPrice!: number;

  @IsEnum(AlertDirection)
  direction!: AlertDirection;
}
