import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CmsRole } from '../../types';
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(CmsRole.Analyst, CmsRole.Administrator)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}
  @Get('volume')
  getTradingVolume(
    @Query('stock_id') stockId: string,
    @Query('granularity') granularity: 'day' | 'month' = 'day',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.analyticsService.getTradingVolume(stockId, granularity, from, to);
  }
  @Get('stocks/top')
  getTopTradedStocks(
    @Query('limit') limit = 5,
    @Query('page') page = 1,
  ) {
    return this.analyticsService.getTopTradedStocks(Number(limit), Number(page));
  }
  @Get('aum')
  getAum() {
    return this.analyticsService.getAum();
  }
  @Get('members/active')
  getMostActiveMembers(
    @Query('days') days = 30,
    @Query('limit') limit = 10,
  ) {
    return this.analyticsService.getMostActiveMembers(Number(days), Number(limit));
  }
  @Get('sectors')
  getSectorAllocation() {
    return this.analyticsService.getSectorAllocation();
  }
  @Get('members/growth')
  @Roles(CmsRole.Administrator)
  getMemberGrowth() {
    return this.analyticsService.getMemberGrowth();
  }
  @Get('members/negative-balance')
  @Roles(CmsRole.Administrator)
  getNegativeBalanceMembers() {
    return this.analyticsService.getNegativeBalanceMembers();
  }
}
