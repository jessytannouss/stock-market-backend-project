import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { StocksService } from './stocks.service';
import { CreateStockDto, UpdateStockDto, StockQueryDto } from './dto/stock.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { CmsRole } from '../../types';
@Controller('stocks')
export class StocksController {
  constructor(private readonly stocksService: StocksService) {}
  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: StockQueryDto) {
    return this.stocksService.findAll(query);
  }
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.stocksService.findOne(id);
  }
  @Get(':id/history')
  @UseGuards(JwtAuthGuard)
  getPriceHistory(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.stocksService.getPriceHistory(id, from, to);
  }
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.Analyst, CmsRole.Administrator)
  create(@Body() dto: CreateStockDto) {
    return this.stocksService.create(dto);
  }
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.Analyst, CmsRole.Administrator)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateStockDto,
  ) {
    return this.stocksService.update(id, dto);
  }
  @Patch(':id/delist')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.Analyst, CmsRole.Administrator)
  delist(@Param('id', ParseObjectIdPipe) id: string) {
    return this.stocksService.delist(id);
  }
}
