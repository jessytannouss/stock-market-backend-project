import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { MemberStatus } from '../../../types';

export type MemberDocument = Member & Document;

@Schema({ timestamps: true })
export class Member {
  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, unique: true })
  nationalId!: string;

  @Prop({ required: true })
  dateOfBirth!: Date;

  @Prop({ select: false })
  password?: string;

  @Prop({ default: false })
  isEmailVerified!: boolean;

  @Prop()
  otp?: string;

  @Prop()
  otpCreatedAt?: Date;

  @Prop({ default: MemberStatus.PendingVerification, enum: MemberStatus })
  status!: MemberStatus;

  @Prop()
  suspensionReason?: string;

  @Prop({ default: 0, min: 0 })
  walletBalance!: number;

  @Prop()
  lastDepositAt?: Date;
}

export const MemberSchema = SchemaFactory.createForClass(Member);

MemberSchema.index({ status: 1 });
