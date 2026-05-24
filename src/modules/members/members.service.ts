import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Member, MemberDocument } from './schemas/member.schema';
import { WalletTransaction, WalletTransactionDocument } from '../wallet/schemas/wallet-transaction.schema';
import { AuditLog, AuditLogDocument } from '../cms/schemas/audit-log.schema';
import { MemberStatus, TransactionType } from '../../types';
import { getPaginationParams, paginate } from '../../utils/pagination.util';

@Injectable()
export class MembersService {
  constructor(
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(WalletTransaction.name) private txModel: Model<WalletTransactionDocument>,
    @InjectModel(AuditLog.name) private auditLogModel: Model<AuditLogDocument>,
  ) {}

  async findAll(page = 1, limit = 20) {
    const { skip, limit: safeLimit, page: safePage } = getPaginationParams(page, limit);
    const [data, total] = await Promise.all([
      this.memberModel.find().skip(skip).limit(safeLimit).sort({ createdAt: -1 }),
      this.memberModel.countDocuments(),
    ]);
    return paginate(data, total, safePage, safeLimit);
  }

  async findOne(id: string) {
    const member = await this.memberModel.findById(id);
    if (!member) throw new NotFoundException('Member not found');
    return member;
  }

  async suspend(id: string, reason: string, cmsUserId: string) {
    if (!reason?.trim()) {
      throw new BadRequestException('A reason is required to suspend a member');
    }

    const member = await this.memberModel.findByIdAndUpdate(
      id,
      { status: MemberStatus.Suspended, suspensionReason: reason },
      { new: true },
    );
    if (!member) throw new NotFoundException('Member not found');

    await this.auditLogModel.create({
      performedBy: new Types.ObjectId(cmsUserId),
      action: 'SUSPEND_MEMBER',
      targetId: new Types.ObjectId(id),
      targetModel: 'Member',
      note: reason,
    });

    return member;
  }

  async reinstate(id: string, cmsUserId: string) {
    const member = await this.memberModel.findByIdAndUpdate(
      id,
      { status: MemberStatus.Active, suspensionReason: undefined },
      { new: true },
    );
    if (!member) throw new NotFoundException('Member not found');

    await this.auditLogModel.create({
      performedBy: new Types.ObjectId(cmsUserId),
      action: 'REINSTATE_MEMBER',
      targetId: new Types.ObjectId(id),
      targetModel: 'Member',
    });

    return member;
  }

  async adjustWallet(id: string, amount: number, note: string, cmsUserId: string) {
    if (!note?.trim()) {
      throw new BadRequestException('A justification note is required for manual wallet adjustments');
    }

    const member = await this.memberModel.findById(id);
    if (!member) throw new NotFoundException('Member not found');

    member.walletBalance += amount;
    if (member.walletBalance < 0) {
      throw new BadRequestException('Adjustment would result in a negative balance');
    }
    await member.save();

    await this.txModel.create({
      memberId: new Types.ObjectId(id),
      type: TransactionType.ManualAdjustment,
      amount,
      balanceAfter: member.walletBalance,
      note,
    });

    await this.auditLogModel.create({
      performedBy: new Types.ObjectId(cmsUserId),
      action: 'MANUAL_WALLET_ADJUSTMENT',
      targetId: new Types.ObjectId(id),
      targetModel: 'Member',
      note,
      metadata: { amount },
    });

    return { balance: member.walletBalance };
  }

  async getMemberTransactions(memberId: string) {
    return this.txModel
      .find({ memberId: new Types.ObjectId(memberId) })
      .sort({ createdAt: -1 });
  }
}
