import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { CmsRole, JwtPayload } from '../../types';

@Controller('cms/members')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @Roles(CmsRole.Administrator, CmsRole.SupportAgent)
  findAll(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.membersService.findAll(page, limit);
  }

  @Get(':id')
  @Roles(CmsRole.Administrator, CmsRole.SupportAgent)
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.membersService.findOne(id);
  }

  @Patch(':id/suspend')
  @Roles(CmsRole.Administrator)
  suspend(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body('reason') reason: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.membersService.suspend(id, reason, user.sub);
  }

  @Patch(':id/reinstate')
  @Roles(CmsRole.Administrator)
  reinstate(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.membersService.reinstate(id, user.sub);
  }

  @Patch(':id/wallet/adjust')
  @Roles(CmsRole.Administrator)
  adjustWallet(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body('amount') amount: number,
    @Body('note') note: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.membersService.adjustWallet(id, amount, note, user.sub);
  }

  @Get(':id/transactions')
  @Roles(CmsRole.Administrator, CmsRole.SupportAgent)
  getTransactions(@Param('id', ParseObjectIdPipe) id: string) {
    return this.membersService.getMemberTransactions(id);
  }
}
