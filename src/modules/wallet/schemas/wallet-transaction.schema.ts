import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TransactionType, WithdrawalStatus } from '../../../types';
export type WalletTransactionDocument = WalletTransaction & Document;
@Schema({ timestamps: true })
export class WalletTransaction {
  @Prop({ type: Types.ObjectId, ref: 'Member', required: true })
  memberId!: Types.ObjectId;
  @Prop({ required: true, enum: TransactionType })
  type!: TransactionType;
  @Prop({ required: true })
  amount!: number;
  @Prop({ required: true })
  balanceAfter!: number;
  @Prop()
  note?: string;
  @Prop({ enum: WithdrawalStatus })
  withdrawalStatus?: WithdrawalStatus;
  @Prop({ type: Types.ObjectId, ref: 'Order' })
  orderId?: Types.ObjectId;
}
export const WalletTransactionSchema = SchemaFactory.createForClass(WalletTransaction);
WalletTransactionSchema.index({ memberId: 1, type: 1 });
WalletTransactionSchema.index({ memberId: 1, createdAt: -1 });
WalletTransactionSchema.index({ withdrawalStatus: 1 });
