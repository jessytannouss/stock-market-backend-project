import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type StockDocument = Stock & Document;

@Schema({ timestamps: true })
export class Stock {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  ticker!: string;

  @Prop({ required: true, trim: true })
  companyName!: string;

  @Prop({ required: true, trim: true })
  sector!: string;

  @Prop({ required: true, min: 0 })
  currentPrice!: number;

  @Prop({ trim: true })
  description?: string;

  @Prop({ default: true })
  isListed!: boolean;
}

export const StockSchema = SchemaFactory.createForClass(Stock);

StockSchema.index({ sector: 1 });
StockSchema.index({ isListed: 1 });
