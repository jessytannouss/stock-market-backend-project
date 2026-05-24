import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Order, OrderDocument } from './schemas/order.schema';
import { Stock, StockDocument } from '../stocks/schemas/stock.schema';
import { Member, MemberDocument } from '../members/schemas/member.schema';
import { Position, PositionDocument } from '../portfolio/schemas/position.schema';
import { WalletTransaction, WalletTransactionDocument } from '../wallet/schemas/wallet-transaction.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { BuyOrderDto, SellOrderDto } from './dto/order.dto';
import { OrderType, TransactionType } from '../../types';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(Stock.name) private stockModel: Model<StockDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    @InjectModel(Position.name) private positionModel: Model<PositionDocument>,
    @InjectModel(WalletTransaction.name) private txModel: Model<WalletTransactionDocument>,
    private notificationsService: NotificationsService,
  ) {}

  async buy(memberId: string, dto: BuyOrderDto) {
    const stock = await this.stockModel.findById(dto.stockId);
    if (!stock) throw new NotFoundException('Stock not found');
    if (!stock.isListed) throw new BadRequestException('This stock is delisted and cannot be purchased');

    const member = await this.memberModel.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');

    const totalCost = stock.currentPrice * dto.quantity;
    if (member.walletBalance < totalCost) {
      throw new BadRequestException(
        `Insufficient balance. Required: $${totalCost.toFixed(2)}, Available: $${member.walletBalance.toFixed(2)}`,
      );
    }

    // Deduct wallet
    member.walletBalance -= totalCost;
    await member.save();

    // Create order record
    const order = await this.orderModel.create({
      memberId: new Types.ObjectId(memberId),
      stockId: new Types.ObjectId(dto.stockId),
      type: OrderType.Buy,
      quantity: dto.quantity,
      pricePerShare: stock.currentPrice,
      totalAmount: totalCost,
    });

    // Update or create position (weighted average cost)
    const existing = await this.positionModel.findOne({
      memberId: new Types.ObjectId(memberId),
      stockId: new Types.ObjectId(dto.stockId),
    });

    if (existing) {
      const totalShares = existing.quantity + dto.quantity;
      const totalCostBasis = existing.averageBuyPrice * existing.quantity + totalCost;
      existing.averageBuyPrice = totalCostBasis / totalShares;
      existing.quantity = totalShares;
      await existing.save();
    } else {
      await this.positionModel.create({
        memberId: new Types.ObjectId(memberId),
        stockId: new Types.ObjectId(dto.stockId),
        quantity: dto.quantity,
        averageBuyPrice: stock.currentPrice,
      });
    }

    // Log wallet transaction
    await this.txModel.create({
      memberId: new Types.ObjectId(memberId),
      type: TransactionType.Buy,
      amount: -totalCost,
      balanceAfter: member.walletBalance,
      orderId: order._id,
      note: `Bought ${dto.quantity} shares of ${stock.ticker}`,
    });

    await this.notificationsService.sendTradeConfirmation(
      member.email,
      member.fullName,
      'buy',
      stock.ticker,
      dto.quantity,
      totalCost,
    );

    return {
      order,
      newBalance: member.walletBalance,
    };
  }

  async sell(memberId: string, dto: SellOrderDto) {
    const stock = await this.stockModel.findById(dto.stockId);
    if (!stock) throw new NotFoundException('Stock not found');

    const member = await this.memberModel.findById(memberId);
    if (!member) throw new NotFoundException('Member not found');

    const position = await this.positionModel.findOne({
      memberId: new Types.ObjectId(memberId),
      stockId: new Types.ObjectId(dto.stockId),
    });

    if (!position || position.quantity < dto.quantity) {
      throw new BadRequestException(
        `You only hold ${position?.quantity ?? 0} shares of ${stock.ticker}`,
      );
    }

    const totalProceeds = stock.currentPrice * dto.quantity;
    const costBasis = position.averageBuyPrice * dto.quantity;
    const profitLoss = totalProceeds - costBasis;

    // Credit wallet
    member.walletBalance += totalProceeds;
    await member.save();

    // Update position
    position.quantity -= dto.quantity;
    if (position.quantity === 0) {
      await position.deleteOne();
    } else {
      await position.save();
    }

    // Create order record
    const order = await this.orderModel.create({
      memberId: new Types.ObjectId(memberId),
      stockId: new Types.ObjectId(dto.stockId),
      type: OrderType.Sell,
      quantity: dto.quantity,
      pricePerShare: stock.currentPrice,
      totalAmount: totalProceeds,
      profitLoss,
      averageBuyPrice: position.averageBuyPrice,
    });

    // Log wallet transaction
    await this.txModel.create({
      memberId: new Types.ObjectId(memberId),
      type: TransactionType.Sell,
      amount: totalProceeds,
      balanceAfter: member.walletBalance,
      orderId: order._id,
      note: `Sold ${dto.quantity} shares of ${stock.ticker}`,
    });

    await this.notificationsService.sendTradeConfirmation(
      member.email,
      member.fullName,
      'sell',
      stock.ticker,
      dto.quantity,
      totalProceeds,
    );

    return {
      order,
      profitLoss,
      newBalance: member.walletBalance,
    };
  }

  async getOrderHistory(memberId: string) {
    return this.orderModel
      .find({ memberId: new Types.ObjectId(memberId) })
      .populate('stockId', 'ticker companyName')
      .sort({ createdAt: -1 });
  }
}
