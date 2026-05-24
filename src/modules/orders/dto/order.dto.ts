import { IsString, IsNotEmpty, IsNumber, IsInt, IsPositive, Min } from 'class-validator';

export class BuyOrderDto {
  @IsString()
  @IsNotEmpty()
  stockId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

export class SellOrderDto {
  @IsString()
  @IsNotEmpty()
  stockId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}
