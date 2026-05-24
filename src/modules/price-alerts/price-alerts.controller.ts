import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { PriceAlertsService } from './price-alerts.service';
import { CreatePriceAlertDto } from './dto/price-alert.dto';
import { MemberAuthGuard } from '../../common/guards/member-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { JwtPayload } from '../../types';

@Controller('alerts')
@UseGuards(MemberAuthGuard)
export class PriceAlertsController {
  constructor(private readonly alertsService: PriceAlertsService) {}

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreatePriceAlertDto) {
    return this.alertsService.create(user.sub, dto);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.alertsService.findAll(user.sub);
  }

  @Delete(':id')
  delete(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.alertsService.delete(user.sub, id);
  }
}
