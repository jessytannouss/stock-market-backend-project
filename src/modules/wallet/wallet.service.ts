import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Member, MemberDocument } from '../members/schemas/member.schema';
import { WalletTransaction, WalletTransactionDocument } from './schemas/wallet-transaction.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { DepositDto, WithdrawDto, TransactionHistoryQueryDto } from './dto/wallet.dto';
import { TransactionType, WithdrawalStatus } from '../../types';
import { addHours } from '../../utils/date.util';
import { getPaginationParams, paginate } from '../../utils/pagination.util';
@Injectable()
export class WalletService {
  constructor(
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(WalletTransaction.name) private txModel: Model<WalletTransactionDocument>,
    private notificationsService: NotificationsService,
  ) {}
  async deposit(memberId: string, dto: DepositDto) {
    const member = await this.memberModel.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');
    member.walletBalance += dto.amount;
    member.lastDepositAt = new Date();
    await member.save();
    await this.txModel.create({
      memberId: new Types.ObjectId(memberId),
      type: TransactionType.Deposit,
      amount: dto.amount,
      balanceAfter: member.walletBalance,
      note: 'Wallet deposit',
    });
    await this.notificationsService.sendWalletCredit(
      member.email,
      member.fullName,
      dto.amount,
      member.walletBalance,
    );
    return { balance: member.walletBalance };
  }
  async requestWithdrawal(memberId: string, dto: WithdrawDto) {
    const member = await this.memberModel.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');
    if (member.walletBalance < dto.amount) {
      throw new BadRequestException('Insufficient wallet balance');
    }
    if (member.lastDepositAt) {
      const releaseTime = addHours(member.lastDepositAt, 48);
      if (new Date() < releaseTime) {
        throw new BadRequestException(
          'Withdrawals are locked for 48 hours after your most recent deposit',
        );
      }
    }
    const tx = await this.txModel.create({
      memberId: new Types.ObjectId(memberId),
      type: TransactionType.Withdrawal,
      amount: dto.amount,
      balanceAfter: member.walletBalance, 
      withdrawalStatus: WithdrawalStatus.Pending,
      note: 'Withdrawal request',
    });
    return { message: 'Withdrawal request submitted and pending review', transactionId: tx._id };
  }
  async approveWithdrawal(txId: string, cmsUserId: string) {
    const tx = await this.txModel.findById(txId);
    if (!tx || tx.type !== TransactionType.Withdrawal) {
      throw new NotFoundException('Withdrawal request not found');
    }
    if (tx.withdrawalStatus !== WithdrawalStatus.Pending) {
      throw new BadRequestException('This request has already been processed');
    }
    const member = await this.memberModel.findById(tx.memberId);
    if (!member) throw new NotFoundException('Member not found');
    if (member.walletBalance < tx.amount) {
      throw new BadRequestException('Member has insufficient balance to process this withdrawal');
    }
    member.walletBalance -= tx.amount;
    await member.save();
    tx.withdrawalStatus = WithdrawalStatus.Approved;
    tx.balanceAfter = member.walletBalance;
    await tx.save();
    return { message: 'Withdrawal approved', balance: member.walletBalance };
  }
  async rejectWithdrawal(txId: string, reason: string) {
    const tx = await this.txModel.findById(txId);
    if (!tx || tx.type !== TransactionType.Withdrawal) {
      throw new NotFoundException('Withdrawal request not found');
    }
    if (tx.withdrawalStatus !== WithdrawalStatus.Pending) {
      throw new BadRequestException('This request has already been processed');
    }
    tx.withdrawalStatus = WithdrawalStatus.Rejected;
    tx.note = reason;
    await tx.save();
    return { message: 'Withdrawal rejected' };
  }
  async getPendingWithdrawals() {
    return this.txModel
      .find({ type: TransactionType.Withdrawal, withdrawalStatus: WithdrawalStatus.Pending })
      .populate('memberId', 'fullName email walletBalance')
      .sort({ createdAt: 1 });
  }
  async getTransactionHistory(memberId: string, query: TransactionHistoryQueryDto) {
    const { skip, limit, page } = getPaginationParams(query.page, query.limit);
    const filter: Record<string, unknown> = { memberId: new Types.ObjectId(memberId) };
    if (query.type) filter['type'] = query.type;
    if (query.from || query.to) {
      filter['createdAt'] = {};
      if (query.from) (filter['createdAt'] as Record<string, unknown>)['$gte'] = new Date(query.from);
      if (query.to) (filter['createdAt'] as Record<string, unknown>)['$lte'] = new Date(query.to);
    }
    const [data, total] = await Promise.all([
      this.txModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      this.txModel.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }
  async getBalance(memberId: string) {
    const member = await this.memberModel.findById(memberId).select('walletBalance');
    if (!member) throw new NotFoundException('Member not found');
    return { balance: member.walletBalance };
  }
}
