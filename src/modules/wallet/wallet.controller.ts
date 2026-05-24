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
import { WalletService } from './wallet.service';
import { DepositDto, WithdrawDto, TransactionHistoryQueryDto } from './dto/wallet.dto';
import { MemberAuthGuard } from '../../common/guards/member-auth.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { CmsRole, JwtPayload } from '../../types';
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}
  @Get('balance')
  @UseGuards(MemberAuthGuard)
  getBalance(@CurrentUser() user: JwtPayload) {
    return this.walletService.getBalance(user.sub);
  }
  @Post('deposit')
  @UseGuards(MemberAuthGuard)
  deposit(@CurrentUser() user: JwtPayload, @Body() dto: DepositDto) {
    return this.walletService.deposit(user.sub, dto);
  }
  @Post('withdraw')
  @UseGuards(MemberAuthGuard)
  requestWithdrawal(@CurrentUser() user: JwtPayload, @Body() dto: WithdrawDto) {
    return this.walletService.requestWithdrawal(user.sub, dto);
  }
  @Get('transactions')
  @UseGuards(MemberAuthGuard)
  getTransactionHistory(
    @CurrentUser() user: JwtPayload,
    @Query() query: TransactionHistoryQueryDto,
  ) {
    return this.walletService.getTransactionHistory(user.sub, query);
  }
  @Get('withdrawals/pending')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.SupportAgent, CmsRole.Administrator)
  getPendingWithdrawals() {
    return this.walletService.getPendingWithdrawals();
  }
  @Patch('withdrawals/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.SupportAgent, CmsRole.Administrator)
  approveWithdrawal(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.walletService.approveWithdrawal(id, user.sub);
  }
  @Patch('withdrawals/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(CmsRole.SupportAgent, CmsRole.Administrator)
  rejectWithdrawal(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body('reason') reason: string,
  ) {
    return this.walletService.rejectWithdrawal(id, reason);
  }
}
