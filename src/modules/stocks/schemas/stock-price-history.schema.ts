import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type StockPriceHistoryDocument = StockPriceHistory & Document;

@Schema({ timestamps: true })
export class StockPriceHistory {
  @Prop({ type: Types.ObjectId, ref: 'Stock', required: true })
  stockId!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  price!: number;

  @Prop({ default: () => new Date() })
  recordedAt!: Date;
}

export const StockPriceHistorySchema = SchemaFactory.createForClass(StockPriceHistory);

StockPriceHistorySchema.index({ stockId: 1, recordedAt: -1 });
