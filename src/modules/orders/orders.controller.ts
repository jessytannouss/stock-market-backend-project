import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { BuyOrderDto, SellOrderDto } from './dto/order.dto';
import { MemberAuthGuard } from '../../common/guards/member-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../types';

@Controller('orders')
@UseGuards(MemberAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('buy')
  buy(@CurrentUser() user: JwtPayload, @Body() dto: BuyOrderDto) {
    return this.ordersService.buy(user.sub, dto);
  }

  @Post('sell')
  sell(@CurrentUser() user: JwtPayload, @Body() dto: SellOrderDto) {
    return this.ordersService.sell(user.sub, dto);
  }

  @Get('history')
  getHistory(@CurrentUser() user: JwtPayload) {
    return this.ordersService.getOrderHistory(user.sub);
  }
}
