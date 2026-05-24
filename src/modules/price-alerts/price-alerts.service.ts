import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { PriceAlert, PriceAlertDocument } from './schemas/price-alert.schema';
import { Stock, StockDocument } from '../stocks/schemas/stock.schema';
import { CreatePriceAlertDto } from './dto/price-alert.dto';

@Injectable()
export class PriceAlertsService {
  constructor(
    @InjectModel(PriceAlert.name) private alertModel: Model<PriceAlertDocument>,
    @InjectModel(Stock.name) private stockModel: Model<StockDocument>,
  ) {}

  async create(memberId: string, dto: CreatePriceAlertDto) {
    const stock = await this.stockModel.findById(dto.stockId);
    if (!stock) throw new NotFoundException('Stock not found');

    return this.alertModel.create({
      memberId: new Types.ObjectId(memberId),
      stockId: new Types.ObjectId(dto.stockId),
      targetPrice: dto.targetPrice,
      direction: dto.direction,
    });
  }

  async findAll(memberId: string) {
    return this.alertModel
      .find({ memberId: new Types.ObjectId(memberId) })
      .populate('stockId', 'ticker companyName currentPrice')
      .sort({ createdAt: -1 });
  }

  async delete(memberId: string, alertId: string) {
    const alert = await this.alertModel.findOneAndDelete({
      _id: new Types.ObjectId(alertId),
      memberId: new Types.ObjectId(memberId),
    });
    if (!alert) throw new NotFoundException('Alert not found');
    return { message: 'Alert deleted' };
  }
}
