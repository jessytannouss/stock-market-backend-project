import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter!: Transporter;
  private isEthereal = false;
  constructor(private configService: ConfigService) {}
  async onModuleInit() {
    const host = this.configService.get<string>('mail.host');
    const user = this.configService.get<string>('mail.user');
    const pass = this.configService.get<string>('mail.pass');
    const isPlaceholder =
      !host ||
      !user ||
      !pass ||
      pass.includes('your_') ||
      pass === 'your_sendgrid_api_key' ||
      user === 'apikey';
    if (isPlaceholder) {
      this.logger.warn(
        'No real SMTP credentials found — creating an Ethereal test account. ' +
        'All emails will be viewable at https://ethereal.email',
      );
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      this.isEthereal = true;
      this.logger.log(`Ethereal inbox: https://ethereal.email/messages`);
      this.logger.log(`Ethereal user: ${testAccount.user}`);
    } else {
      this.transporter = nodemailer.createTransport({
        host,
        port: this.configService.get<number>('mail.port') ?? 587,
        secure: (this.configService.get<number>('mail.port') ?? 587) === 465,
        auth: { user, pass },
      });
    }
  }
  private async send(to: string, subject: string, html: string) {
    try {
      const info = await this.transporter.sendMail({
        from: this.configService.get<string>('mail.from') ?? 'noreply@stockmarket.com',
        to,
        subject,
        html,
      });
      if (this.isEthereal) {
        // Prints a direct link to view the email in the browser
        const previewUrl = nodemailer.getTestMessageUrl(info);
        this.logger.log(`📧  Email preview → ${previewUrl}`);
      } else {
        this.logger.log(`Email sent to ${to} — messageId: ${info.messageId}`);
      }
    } catch (err) {
      this.logger.error(`Failed to send email to ${to}: ${String(err)}`);
    }
  }
  async sendOtp(email: string, name: string, otp: string) {
    await this.send(
      email,
      'Your verification code',
      `<p>Hi ${name},</p>
       <p>Your one-time password is: <strong>${otp}</strong></p>
       <p>It expires in 10 minutes. Do not share it with anyone.</p>`,
    );
  }
  async sendWalletCredit(email: string, name: string, amount: number, balance: number) {
    await this.send(
      email,
      'Wallet credited',
      `<p>Hi ${name},</p>
       <p>Your wallet has been credited with <strong>$${amount.toFixed(2)}</strong>.</p>
       <p>New balance: <strong>$${balance.toFixed(2)}</strong></p>`,
    );
  }
  async sendTradeConfirmation(
    email: string,
    name: string,
    type: 'buy' | 'sell',
    ticker: string,
    quantity: number,
    totalAmount: number,
  ) {
    const action = type === 'buy' ? 'purchased' : 'sold';
    await this.send(
      email,
      `Trade confirmation — ${type.toUpperCase()} ${ticker}`,
      `<p>Hi ${name},</p>
       <p>You have ${action} <strong>${quantity} shares</strong> of <strong>${ticker}</strong>.</p>
       <p>Total amount: <strong>$${totalAmount.toFixed(2)}</strong></p>`,
    );
  }
  async sendPriceAlert(email: string, name: string, ticker: string, targetPrice: number, currentPrice: number) {
    await this.send(
      email,
      `Price alert triggered — ${ticker}`,
      `<p>Hi ${name},</p>
       <p>Your price alert for <strong>${ticker}</strong> has been triggered.</p>
       <p>Target: $${targetPrice.toFixed(2)} | Current: $${currentPrice.toFixed(2)}</p>`,
    );
  }
  async sendCmsAccountProvisioned(email: string, name: string, tempPassword: string) {
    await this.send(
      email,
      'Your CMS account has been created',
      `<p>Hi ${name},</p>
       <p>An account has been created for you on the Stock Market CMS.</p>
       <p>Temporary password: <strong>${tempPassword}</strong></p>
       <p>Please log in and change your password immediately.</p>`,
    );
  }
}
