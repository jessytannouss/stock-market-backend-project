import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { StocksController } from './stocks.controller';
import { StocksService } from './stocks.service';
import { Stock, StockSchema } from './schemas/stock.schema';
import { StockPriceHistory, StockPriceHistorySchema } from './schemas/stock-price-history.schema';
import { PriceAlert, PriceAlertSchema } from '../price-alerts/schemas/price-alert.schema';
import { Member, MemberSchema } from '../members/schemas/member.schema';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Stock.name, schema: StockSchema },
      { name: StockPriceHistory.name, schema: StockPriceHistorySchema },
      { name: PriceAlert.name, schema: PriceAlertSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
    NotificationsModule,
  ],
  controllers: [StocksController],
  providers: [StocksService],
  exports: [StocksService, MongooseModule],
})
export class StocksModule {}
