import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PriceAlertDocument = PriceAlert & Document;

export enum AlertDirection {
  Above = 'above',
  Below = 'below',
}

@Schema({ timestamps: true })
export class PriceAlert {
  @Prop({ type: Types.ObjectId, ref: 'Member', required: true })
  memberId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Stock', required: true })
  stockId!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  targetPrice!: number;

  @Prop({ required: true, enum: AlertDirection })
  direction!: AlertDirection;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop()
  triggeredAt?: Date;
}

export const PriceAlertSchema = SchemaFactory.createForClass(PriceAlert);

PriceAlertSchema.index({ memberId: 1, stockId: 1 });
PriceAlertSchema.index({ stockId: 1, isActive: 1 });
