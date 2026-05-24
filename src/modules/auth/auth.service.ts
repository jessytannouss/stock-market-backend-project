import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

import { Member, MemberDocument } from '../members/schemas/member.schema';
import { CmsUser, CmsUserDocument } from '../cms/schemas/cms-user.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { RegisterDto, VerifyOtpDto, SetPasswordDto, LoginDto } from './dto/register.dto';
import { generateOtp, isOtpExpired } from '../../utils/otp.util';
import { isAtLeast18 } from '../../utils/date.util';
import { JwtPayload, MemberStatus } from '../../types';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(CmsUser.name) private cmsUserModel: Model<CmsUserDocument>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private notificationsService: NotificationsService,
  ) {}

  async register(dto: RegisterDto) {
    const dob = new Date(dto.dateOfBirth);
    if (!isAtLeast18(dob)) {
      throw new BadRequestException('You must be at least 18 years old to register');
    }

    const existing = await this.memberModel.findOne({ email: dto.email.toLowerCase() });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const otp = generateOtp();
    const member = await this.memberModel.create({
      fullName: dto.fullName,
      email: dto.email.toLowerCase(),
      nationalId: dto.nationalId,
      dateOfBirth: dob,
      otp,
      otpCreatedAt: new Date(),
    });

    await this.notificationsService.sendOtp(member.email, member.fullName, otp);

    return { message: 'Registration successful. Check your email for the OTP.' };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const member = await this.memberModel.findOne({ email: dto.email.toLowerCase() });
    if (!member) {
      throw new BadRequestException('No account found with this email');
    }
    if (member.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }
    if (!member.otp || member.otp !== dto.otp) {
      throw new BadRequestException('Invalid OTP');
    }

    const expiresInMinutes = this.configService.get<number>('otp.expiresInMinutes') ?? 10;
    if (!member.otpCreatedAt || isOtpExpired(member.otpCreatedAt, expiresInMinutes)) {
      throw new BadRequestException('OTP has expired. Please request a new one.');
    }

    member.isEmailVerified = true;
    member.otp = undefined;
    member.otpCreatedAt = undefined;
    await member.save();

    return { message: 'Email verified. You can now set your password.' };
  }

  async setPassword(dto: SetPasswordDto) {
    const member = await this.memberModel.findOne({ email: dto.email.toLowerCase() });
    if (!member) {
      throw new BadRequestException('No account found with this email');
    }
    if (!member.isEmailVerified) {
      throw new BadRequestException('Please verify your email first');
    }
    if (member.password) {
      throw new BadRequestException('Password is already set');
    }

    member.password = await bcrypt.hash(dto.password, 12);
    member.status = MemberStatus.Active;
    await member.save();

    return { message: 'Password set successfully. You can now log in.' };
  }

  async memberLogin(dto: LoginDto) {
    const member = await this.memberModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+password');

    if (!member || !member.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, member.password);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (member.status === MemberStatus.Suspended) {
      throw new ForbiddenException('Your account has been suspended');
    }

    if (member.status === MemberStatus.PendingVerification) {
      throw new ForbiddenException('Please complete email verification first');
    }

    const payload: JwtPayload = {
      sub: (member._id as unknown as string).toString(),
      email: member.email,
      type: 'member',
    };

    return {
      accessToken: this.jwtService.sign(payload),
      member: {
        id: member._id,
        fullName: member.fullName,
        email: member.email,
      },
    };
  }

  async cmsLogin(dto: LoginDto) {
    const user = await this.cmsUserModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+password');

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    const payload: JwtPayload = {
      sub: (user._id as unknown as string).toString(),
      email: user.email,
      type: 'cms',
      role: user.role,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    };
  }

  async resendOtp(email: string) {
    const member = await this.memberModel.findOne({ email: email.toLowerCase() });
    if (!member) {
      throw new BadRequestException('No account found with this email');
    }
    if (member.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    const otp = generateOtp();
    member.otp = otp;
    member.otpCreatedAt = new Date();
    await member.save();

    await this.notificationsService.sendOtp(member.email, member.fullName, otp);

    return { message: 'A new OTP has been sent to your email.' };
  }
}
