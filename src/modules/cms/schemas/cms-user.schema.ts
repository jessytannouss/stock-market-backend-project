import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { CmsRole } from '../../../types';

export type CmsUserDocument = CmsUser & Document;

@Schema({ timestamps: true })
export class CmsUser {
  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, select: false })
  password!: string;

  @Prop({ required: true, enum: CmsRole })
  role!: CmsRole;

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ default: false })
  mustChangePassword!: boolean;
}

export const CmsUserSchema = SchemaFactory.createForClass(CmsUser);

CmsUserSchema.index({ role: 1 });
