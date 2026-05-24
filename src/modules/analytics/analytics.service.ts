import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { Member, MemberDocument } from '../members/schemas/member.schema';
import { Position, PositionDocument } from '../portfolio/schemas/position.schema';
import { WalletTransaction, WalletTransactionDocument } from '../wallet/schemas/wallet-transaction.schema';
@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(Position.name) private positionModel: Model<PositionDocument>,
    @InjectModel(WalletTransaction.name) private txModel: Model<WalletTransactionDocument>,
  ) {}
  async getTradingVolume(
    stockId: string,
    granularity: 'day' | 'month',
    from?: string,
    to?: string,
  ) {
    const matchStage: Record<string, unknown> = { stockId: { $toObjectId: stockId } };
    if (from || to) {
      matchStage['createdAt'] = {};
      if (from) (matchStage['createdAt'] as Record<string, unknown>)['$gte'] = new Date(from);
      if (to) (matchStage['createdAt'] as Record<string, unknown>)['$lte'] = new Date(to);
    }
    const dateFormat = granularity === 'day' ? '%Y-%m-%d' : '%Y-%m';
    return this.orderModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          sharesTraded: { $sum: '$quantity' },
          totalValue: { $sum: '$totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: '$_id',
          sharesTraded: 1,
          totalValue: 1,
        },
      },
    ]);
  }
  async getTopTradedStocks(limit = 5, page = 1) {
    const skip = (page - 1) * limit;
    const data = await this.orderModel.aggregate([
      {
        $group: {
          _id: '$stockId',
          tradeCount: { $sum: 1 },
          totalVolume: { $sum: '$quantity' },
        },
      },
      { $sort: { tradeCount: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'stocks',
          localField: '_id',
          foreignField: '_id',
          as: 'stock',
        },
      },
      { $unwind: '$stock' },
      {
        $project: {
          _id: 0,
          stockId: '$_id',
          ticker: '$stock.ticker',
          companyName: '$stock.companyName',
          tradeCount: 1,
          totalVolume: 1,
        },
      },
    ]);
    const totalResult = await this.orderModel.aggregate([
      { $group: { _id: '$stockId' } },
      { $count: 'total' },
    ]);
    return {
      data,
      total: totalResult[0]?.total ?? 0,
      page,
      limit,
    };
  }
  async getAum() {
    const walletResult = await this.memberModel.aggregate([
      { $group: { _id: null, totalWallet: { $sum: '$walletBalance' } } },
    ]);
    const positionsResult = await this.positionModel.aggregate([
      {
        $lookup: {
          from: 'stocks',
          localField: 'stockId',
          foreignField: '_id',
          as: 'stock',
        },
      },
      { $unwind: '$stock' },
      {
        $group: {
          _id: null,
          totalPositionsValue: {
            $sum: { $multiply: ['$quantity', '$stock.currentPrice'] },
          },
        },
      },
    ]);
    const totalWallet = walletResult[0]?.totalWallet ?? 0;
    const totalPositions = positionsResult[0]?.totalPositionsValue ?? 0;
    return {
      totalWalletBalance: totalWallet,
      totalPositionsValue: totalPositions,
      totalAum: totalWallet + totalPositions,
    };
  }
  async getMostActiveMembers(days = 30, limit = 10) {
    const since = new Date();
    since.setDate(since.getDate() - days);
    return this.orderModel.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$memberId',
          tradeCount: { $sum: 1 },
        },
      },
      { $sort: { tradeCount: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'members',
          localField: '_id',
          foreignField: '_id',
          as: 'member',
        },
      },
      { $unwind: '$member' },
      {
        $project: {
          _id: 0,
          memberId: '$_id',
          fullName: '$member.fullName',
          email: '$member.email',
          tradeCount: 1,
        },
      },
    ]);
  }
  async getSectorAllocation() {
    const { totalAum } = await this.getAum();
    const sectorData = await this.positionModel.aggregate([
      {
        $lookup: {
          from: 'stocks',
          localField: 'stockId',
          foreignField: '_id',
          as: 'stock',
        },
      },
      { $unwind: '$stock' },
      {
        $group: {
          _id: '$stock.sector',
          totalValue: {
            $sum: { $multiply: ['$quantity', '$stock.currentPrice'] },
          },
        },
      },
      { $sort: { totalValue: -1 } },
      {
        $project: {
          _id: 0,
          sector: '$_id',
          totalValue: 1,
          percentage: {
            $cond: [
              { $gt: [totalAum, 0] },
              { $multiply: [{ $divide: ['$totalValue', totalAum] }, 100] },
              0,
            ],
          },
        },
      },
    ]);
    return { totalAum, sectors: sectorData };
  }
  async getMemberGrowth() {
    return this.memberModel.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 13 }, 
      {
        $project: {
          _id: 0,
          year: '$_id.year',
          month: '$_id.month',
          count: 1,
        },
      },
    ]);
  }
  async getNegativeBalanceMembers() {
    return this.memberModel
      .find({ walletBalance: { $lt: 0 } })
      .select('fullName email walletBalance')
      .sort({ walletBalance: 1 });
  }
}
