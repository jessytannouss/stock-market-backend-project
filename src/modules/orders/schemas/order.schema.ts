import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { OrderType, OrderStatus } from '../../../types';
export type OrderDocument = Order & Document;
@Schema({ timestamps: true })
export class Order {
  @Prop({ type: Types.ObjectId, ref: 'Member', required: true })
  memberId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Stock', required: true })
  stockId!: Types.ObjectId;
  @Prop({ required: true, enum: OrderType })
  type!: OrderType;
  @Prop({ required: true, min: 1 })
  quantity!: number;
  @Prop({ required: true, min: 0 })
  pricePerShare!: number;
  @Prop({ required: true, min: 0 })
  totalAmount!: number;
  @Prop({ enum: OrderStatus, default: OrderStatus.Executed })
  status!: OrderStatus;
  @Prop()
  profitLoss?: number;
  @Prop()
  averageBuyPrice?: number;
}
export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ memberId: 1, createdAt: -1 });
OrderSchema.index({ stockId: 1, createdAt: -1 });
OrderSchema.index({ memberId: 1, type: 1 });
