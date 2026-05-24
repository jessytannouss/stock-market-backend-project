import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Member, MemberDocument } from '../members/schemas/member.schema';
@Injectable()
export class ScheduledJobsService {
  private readonly logger = new Logger(ScheduledJobsService.name);
  private negativeBalanceMembers: { id: string; email: string; balance: number }[] = [];
  constructor(
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
  ) {}
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async refreshNegativeBalanceList() {
    this.logger.log('Running nightly negative balance check...');
    const members = await this.memberModel
      .find({ walletBalance: { $lt: 0 } })
      .select('email walletBalance');
    this.negativeBalanceMembers = members.map((m) => ({
      id: (m._id as unknown as string).toString(),
      email: m.email,
      balance: m.walletBalance,
    }));
    this.logger.log(`Found ${this.negativeBalanceMembers.length} members with negative balance`);
  }
  getNegativeBalanceCache() {
    return this.negativeBalanceMembers;
  }
}
