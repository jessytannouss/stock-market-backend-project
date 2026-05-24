import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Position, PositionDocument } from './schemas/position.schema';
import { Stock, StockDocument } from '../stocks/schemas/stock.schema';
import { Member, MemberDocument } from '../members/schemas/member.schema';

@Injectable()
export class PortfolioService {
  constructor(
    @InjectModel(Position.name) private positionModel: Model<PositionDocument>,
    @InjectModel(Stock.name) private stockModel: Model<StockDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
  ) {}

  async getPortfolio(memberId: string) {
    const member = await this.memberModel.findById(memberId).select('walletBalance fullName');
    if (!member) throw new NotFoundException('Member not found');

    const positions = await this.positionModel
      .find({ memberId: new Types.ObjectId(memberId) })
      .populate<{ stockId: StockDocument }>('stockId', 'ticker companyName currentPrice sector');

    let totalMarketValue = 0;
    const holdings = positions.map((pos) => {
      const stock = pos.stockId as unknown as StockDocument;
      const marketValue = stock.currentPrice * pos.quantity;
      const costBasis = pos.averageBuyPrice * pos.quantity;
      const unrealizedPnL = marketValue - costBasis;
      totalMarketValue += marketValue;

      return {
        stockId: stock._id,
        ticker: stock.ticker,
        companyName: stock.companyName,
        sector: stock.sector,
        quantity: pos.quantity,
        averageBuyPrice: pos.averageBuyPrice,
        currentPrice: stock.currentPrice,
        marketValue,
        unrealizedPnL,
        unrealizedPnLPercent: costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0,
      };
    });

    return {
      walletBalance: member.walletBalance,
      totalMarketValue,
      totalPortfolioValue: member.walletBalance + totalMarketValue,
      holdings,
    };
  }
}
