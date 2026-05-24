import { IsNumber, IsPositive, IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { TransactionType } from '../../../types';

export class DepositDto {
  @IsNumber()
  @IsPositive()
  amount!: number;
}

export class WithdrawDto {
  @IsNumber()
  @IsPositive()
  amount!: number;
}

export class TransactionHistoryQueryDto {
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}
