export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    uri: process.env.MONGODB_URI,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  otp: {
    expiresInMinutes: parseInt(process.env.OTP_EXPIRES_MINUTES ?? '10', 10),
  },
  mail: {
    host: process.env.MAIL_HOST,
    port: parseInt(process.env.MAIL_PORT ?? '587', 10),
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
    from: process.env.MAIL_FROM ?? 'noreply@stockmarket.com',
  },
  wallet: {
    withdrawalHoldHours: parseInt(process.env.WITHDRAWAL_HOLD_HOURS ?? '48', 10),
  },
});
