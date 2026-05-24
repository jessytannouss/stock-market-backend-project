import * as crypto from 'crypto';

export function generateOtp(length = 6): string {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[crypto.randomInt(0, digits.length)];
  }
  return otp;
}

export function isOtpExpired(createdAt: Date, expiresInMinutes: number): boolean {
  const now = new Date();
  const diff = (now.getTime() - createdAt.getTime()) / 1000 / 60;
  return diff > expiresInMinutes;
}
