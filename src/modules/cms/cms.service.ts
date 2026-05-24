import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { CmsUser, CmsUserDocument } from './schemas/cms-user.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateCmsUserDto } from './dto/cms-user.dto';
@Injectable()
export class CmsService {
  constructor(
    @InjectModel(CmsUser.name) private cmsUserModel: Model<CmsUserDocument>,
    private notificationsService: NotificationsService,
  ) {}
  async createUser(dto: CreateCmsUserDto) {
    const existing = await this.cmsUserModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) {
      throw new ConflictException('A CMS user with this email already exists');
    }
    const tempPassword = crypto.randomBytes(8).toString('hex');
    const hashed = await bcrypt.hash(tempPassword, 12);
    const user = await this.cmsUserModel.create({
      fullName: dto.fullName,
      email: dto.email.toLowerCase(),
      password: hashed,
      role: dto.role,
      mustChangePassword: true,
    });
    await this.notificationsService.sendCmsAccountProvisioned(
      user.email,
      user.fullName,
      tempPassword,
    );
    return {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
  }
  async findAll() {
    return this.cmsUserModel.find().select('-password').sort({ createdAt: -1 });
  }
  async findOne(id: string) {
    const user = await this.cmsUserModel.findById(id).select('-password');
    if (!user) throw new NotFoundException('CMS user not found');
    return user;
  }
  async deactivate(id: string) {
    const user = await this.cmsUserModel.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true },
    ).select('-password');
    if (!user) throw new NotFoundException('CMS user not found');
    return user;
  }
}
