import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
export type PositionDocument = Position & Document;
@Schema({ timestamps: true })
export class Position {
  @Prop({ type: Types.ObjectId, ref: 'Member', required: true })
  memberId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Stock', required: true })
  stockId!: Types.ObjectId;
  @Prop({ required: true, min: 0 })
  quantity!: number;
  @Prop({ required: true, min: 0 })
  averageBuyPrice!: number;
}
export const PositionSchema = SchemaFactory.createForClass(Position);
PositionSchema.index({ memberId: 1, stockId: 1 }, { unique: true });
PositionSchema.index({ memberId: 1 });
