import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Stock, StockDocument } from './schemas/stock.schema';
import { StockPriceHistory, StockPriceHistoryDocument } from './schemas/stock-price-history.schema';
import { PriceAlert, PriceAlertDocument } from '../price-alerts/schemas/price-alert.schema';
import { Member, MemberDocument } from '../members/schemas/member.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateStockDto, UpdateStockDto, StockQueryDto } from './dto/stock.dto';
import { getPaginationParams, paginate } from '../../utils/pagination.util';
import { AlertDirection } from '../price-alerts/schemas/price-alert.schema';

@Injectable()
export class StocksService {
  constructor(
    @InjectModel(Stock.name) private stockModel: Model<StockDocument>,
    @InjectModel(StockPriceHistory.name) private priceHistoryModel: Model<StockPriceHistoryDocument>,
    @InjectModel(PriceAlert.name) private priceAlertModel: Model<PriceAlertDocument>,
    @InjectModel(Member.name) private memberModel: Model<MemberDocument>,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateStockDto) {
    const existing = await this.stockModel.findOne({ ticker: dto.ticker.toUpperCase() });
    if (existing) {
      throw new ConflictException(`Ticker ${dto.ticker.toUpperCase()} already exists`);
    }

    const stock = await this.stockModel.create({
      ...dto,
      ticker: dto.ticker.toUpperCase(),
    });

    // Record initial price in history
    await this.priceHistoryModel.create({
      stockId: stock._id,
      price: stock.currentPrice,
    });

    return stock;
  }

  async findAll(query: StockQueryDto) {
    const { skip, limit, page } = getPaginationParams(query.page, query.limit);
    const filter: Record<string, unknown> = { isListed: true };

    if (query.sector) {
      filter['sector'] = query.sector;
    }
    if (query.search) {
      filter['$or'] = [
        { ticker: { $regex: query.search, $options: 'i' } },
        { companyName: { $regex: query.search, $options: 'i' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.stockModel.find(filter).skip(skip).limit(limit).sort({ ticker: 1 }),
      this.stockModel.countDocuments(filter),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const stock = await this.stockModel.findById(id);
    if (!stock) {
      throw new NotFoundException('Stock not found');
    }
    return stock;
  }

  async getPriceHistory(id: string, from?: string, to?: string) {
    await this.findOne(id); // validates existence

    const filter: Record<string, unknown> = { stockId: new Types.ObjectId(id) };
    if (from || to) {
      filter['recordedAt'] = {};
      if (from) (filter['recordedAt'] as Record<string, unknown>)['$gte'] = new Date(from);
      if (to) (filter['recordedAt'] as Record<string, unknown>)['$lte'] = new Date(to);
    }

    return this.priceHistoryModel.find(filter).sort({ recordedAt: 1 });
  }

  async update(id: string, dto: UpdateStockDto) {
    const stock = await this.stockModel.findById(id);
    if (!stock) {
      throw new NotFoundException('Stock not found');
    }

    const priceChanged = dto.currentPrice !== undefined && dto.currentPrice !== stock.currentPrice;

    Object.assign(stock, dto);
    await stock.save();

    if (priceChanged && dto.currentPrice !== undefined) {
      await this.priceHistoryModel.create({
        stockId: stock._id,
        price: dto.currentPrice,
      });

      // Check and trigger any active price alerts
      await this.checkPriceAlerts(stock._id as Types.ObjectId, dto.currentPrice);
    }

    return stock;
  }

  async delist(id: string) {
    const stock = await this.stockModel.findByIdAndUpdate(
      id,
      { isListed: false },
      { new: true },
    );
    if (!stock) {
      throw new NotFoundException('Stock not found');
    }
    return stock;
  }

  private async checkPriceAlerts(stockId: Types.ObjectId, newPrice: number) {
    const alerts = await this.priceAlertModel
      .find({ stockId, isActive: true })
      .populate<{ memberId: MemberDocument }>('memberId');

    for (const alert of alerts) {
      const member = alert.memberId as unknown as MemberDocument;
      const triggered =
        (alert.direction === AlertDirection.Above && newPrice >= alert.targetPrice) ||
        (alert.direction === AlertDirection.Below && newPrice <= alert.targetPrice);

      if (triggered) {
        alert.isActive = false;
        alert.triggeredAt = new Date();
        await alert.save();

        if (member?.email) {
          const stock = await this.stockModel.findById(stockId);
          await this.notificationsService.sendPriceAlert(
            member.email,
            member.fullName,
            stock?.ticker ?? '',
            alert.targetPrice,
            newPrice,
          );
        }
      }
    }
  }
}
