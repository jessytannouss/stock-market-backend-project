import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PortfolioController } from './portfolio.controller';
import { PortfolioService } from './portfolio.service';
import { Position, PositionSchema } from './schemas/position.schema';
import { Stock, StockSchema } from '../stocks/schemas/stock.schema';
import { Member, MemberSchema } from '../members/schemas/member.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Position.name, schema: PositionSchema },
      { name: Stock.name, schema: StockSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
  ],
  controllers: [PortfolioController],
  providers: [PortfolioService],
  exports: [PortfolioService],
})
export class PortfolioModule {}
