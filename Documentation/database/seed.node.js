const path = require('path');
const fs = require('fs');

const envPath = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  });
}

const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/stock_market';
const SALT_ROUNDS = 10;
const ISO = (s) => new Date(s);

async function main() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db();
  console.log(`Connected to ${MONGO_URI}`);
  // ---------- IDs ----------
  const cmsAdminId   = new ObjectId('65f1a2b3c4d5e6f7a8b9b001');
  const cmsAnalystId = new ObjectId('65f1a2b3c4d5e6f7a8b9b002');
  const cmsSupportId = new ObjectId('65f1a2b3c4d5e6f7a8b9b003');

  const memberAishaId = new ObjectId('65f1a2b3c4d5e6f7a8b9c001');
  const memberOmarId  = new ObjectId('65f1a2b3c4d5e6f7a8b9c002');
  const memberPriyaId = new ObjectId('65f1a2b3c4d5e6f7a8b9c003');
  const memberLeoId   = new ObjectId('65f1a2b3c4d5e6f7a8b9c004');
  const memberHanaId  = new ObjectId('65f1a2b3c4d5e6f7a8b9c005');

  const stockAaplId = new ObjectId('65f1a2b3c4d5e6f7a8b9d001');
  const stockTslaId = new ObjectId('65f1a2b3c4d5e6f7a8b9d002');
  const stockMsftId = new ObjectId('65f1a2b3c4d5e6f7a8b9d003');
  const stockXomId  = new ObjectId('65f1a2b3c4d5e6f7a8b9d004');
  const stockJpmId  = new ObjectId('65f1a2b3c4d5e6f7a8b9d005');
  const stockNvdaId = new ObjectId('65f1a2b3c4d5e6f7a8b9d006');

  const orderAaplBuy1   = new ObjectId('65f1a2b3c4d5e6f7a8b9e001');
  const orderAaplSell1  = new ObjectId('65f1a2b3c4d5e6f7a8b9e002');
  const orderTslaBuy1   = new ObjectId('65f1a2b3c4d5e6f7a8b9e003');
  const orderMsftBuy1   = new ObjectId('65f1a2b3c4d5e6f7a8b9e004');
  const orderOmarAaplBuy = new ObjectId('65f1a2b3c4d5e6f7a8b9e005');

  const txnDepositAisha = new ObjectId('65f1a2b3c4d5e6f7a8b9f001');
  const txnPendingOmar  = new ObjectId('65f1a2b3c4d5e6f7a8b9f005');

  // ---------- Hashes ----------
  const [pwAdmin, pwAnalyst, pwSupport, pwMember] = await Promise.all([
    bcrypt.hash('AdminPass123!',   SALT_ROUNDS),
    bcrypt.hash('AnalystPass1!',   SALT_ROUNDS),
    bcrypt.hash('SupportPass1!',   SALT_ROUNDS),
    bcrypt.hash('MemberPass1!',    SALT_ROUNDS)
  ]);

  // ---------- Drop ----------
  const collections = ['members','cmsusers','stocks','stockpricehistories','orders','positions','wallettransactions','pricealerts','auditlogs'];
  for (const c of collections) {
    try { await db.collection(c).drop(); } catch (_) { /* ignore missing */ }
  }
  // ---------- CMS users ----------
  await db.collection('cmsusers').insertMany([
    { _id: cmsAdminId,   fullName: 'Sarah Admin',  email: 'admin@stockmarket.com',    password: pwAdmin,   role: 'administrator', isActive: true, mustChangePassword: false, createdAt: ISO('2026-04-01T08:00:00Z'), updatedAt: ISO('2026-04-01T08:00:00Z') },
    { _id: cmsAnalystId, fullName: 'Mark Analyst', email: 'analyst@stockmarket.com',  password: pwAnalyst, role: 'analyst',       isActive: true, mustChangePassword: false, createdAt: ISO('2026-04-02T08:00:00Z'), updatedAt: ISO('2026-04-02T08:00:00Z') },
    { _id: cmsSupportId, fullName: 'Lina Support', email: 'support@stockmarket.com',  password: pwSupport, role: 'support_agent', isActive: true, mustChangePassword: false, createdAt: ISO('2026-04-03T08:00:00Z'), updatedAt: ISO('2026-04-03T08:00:00Z') }
  ]);

  // ---------- Stocks ----------
  await db.collection('stocks').insertMany([
    { _id: stockAaplId, ticker: 'AAPL', companyName: 'Apple Inc.',              sector: 'Technology', currentPrice: 192.10, description: 'Designs and sells consumer electronics, software and services.', isListed: true, createdAt: ISO('2026-04-01T08:00:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') },
    { _id: stockTslaId, ticker: 'TSLA', companyName: 'Tesla, Inc.',             sector: 'Automotive', currentPrice: 175.40, description: 'Electric vehicles, energy storage and solar.',                    isListed: true, createdAt: ISO('2026-04-01T08:05:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') },
    { _id: stockMsftId, ticker: 'MSFT', companyName: 'Microsoft Corporation',   sector: 'Technology', currentPrice: 423.50, description: 'Software, cloud services and productivity tools.',               isListed: true, createdAt: ISO('2026-04-01T08:10:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') },
    { _id: stockXomId,  ticker: 'XOM',  companyName: 'Exxon Mobil Corporation', sector: 'Energy',     currentPrice: 113.20, description: 'Integrated oil and gas major.',                                  isListed: true, createdAt: ISO('2026-04-01T08:15:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') },
    { _id: stockJpmId,  ticker: 'JPM',  companyName: 'JPMorgan Chase & Co.',    sector: 'Financials', currentPrice: 198.75, description: 'Global financial services and investment bank.',                isListed: true, createdAt: ISO('2026-04-01T08:20:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') },
    { _id: stockNvdaId, ticker: 'NVDA', companyName: 'NVIDIA Corporation',      sector: 'Technology', currentPrice: 945.10, description: 'GPU and accelerated computing leader.',                          isListed: true, createdAt: ISO('2026-04-15T08:00:00Z'), updatedAt: ISO('2026-05-23T15:30:00Z') }
  ]);

  // ---------- Price history (~31 daily points per stock) ----------
  const today = ISO('2026-05-24T00:00:00Z');
  const baselines = [
    { id: stockAaplId, base: 175.20 },
    { id: stockTslaId, base: 168.00 },
    { id: stockMsftId, base: 410.00 },
    { id: stockXomId,  base: 108.50 },
    { id: stockJpmId,  base: 192.00 },
    { id: stockNvdaId, base: 880.00 }
  ];
  const histories = [];
  for (const s of baselines) {
    for (let d = 30; d >= 0; d--) {
      const date = new Date(today.getTime() - d * 86_400_000);
      const drift = Math.sin(d / 3) * 1.5 + (30 - d) * 0.15;
      histories.push({
        stockId: s.id,
        price: +(s.base + drift).toFixed(2),
        recordedAt: date,
        createdAt: date,
        updatedAt: date
      });
    }
  }
  await db.collection('stockpricehistories').insertMany(histories);
  // ---------- Members ----------
  await db.collection('members').insertMany([
    {
      _id: memberAishaId, fullName: 'Aisha Khan', email: 'aisha.khan@example.com',
      nationalId: '784199012345678', dateOfBirth: ISO('1990-05-14T00:00:00Z'),
      password: pwMember, isEmailVerified: true, status: 'active',
      walletBalance: 13396.95, lastDepositAt: ISO('2026-05-20T13:00:00Z'),
      createdAt: ISO('2026-04-10T08:00:00Z'), updatedAt: ISO('2026-05-24T18:00:00Z')
    },
    {
      _id: memberOmarId, fullName: 'Omar Reyes', email: 'omar.reyes@example.com',
      nationalId: '784198811112233', dateOfBirth: ISO('1988-11-22T00:00:00Z'),
      password: pwMember, isEmailVerified: true, status: 'active',
      walletBalance: 2500.00, lastDepositAt: ISO('2026-05-21T10:00:00Z'),
      createdAt: ISO('2026-04-12T10:00:00Z'), updatedAt: ISO('2026-05-24T14:00:00Z')
    },
    {
      _id: memberPriyaId, fullName: 'Priya Singh', email: 'priya.singh@example.com',
      nationalId: '784199503040506', dateOfBirth: ISO('1995-03-04T00:00:00Z'),
      password: pwMember, isEmailVerified: true, status: 'suspended',
      suspensionReason: 'KYC documents need re-verification.',
      walletBalance: 0, createdAt: ISO('2026-04-15T11:00:00Z'), updatedAt: ISO('2026-05-22T09:00:00Z')
    },
    {
      _id: memberLeoId, fullName: 'Leo Martinez', email: 'leo.martinez@example.com',
      nationalId: '784199207080910', dateOfBirth: ISO('1992-07-08T00:00:00Z'),
      password: pwMember, isEmailVerified: true, status: 'active',
      walletBalance: 1500.00, lastDepositAt: ISO('2026-05-18T09:00:00Z'),
      createdAt: ISO('2026-04-20T12:00:00Z'), updatedAt: ISO('2026-05-18T09:00:00Z')
    },
    {
      _id: memberHanaId, fullName: 'Hana Suzuki', email: 'hana.suzuki@example.com',
      nationalId: '784199906070809', dateOfBirth: ISO('1999-06-07T00:00:00Z'),
      isEmailVerified: false, status: 'pending_verification',
      otp: '123456', otpCreatedAt: ISO('2026-05-24T07:55:00Z'),
      walletBalance: 0, createdAt: ISO('2026-05-24T07:55:00Z'), updatedAt: ISO('2026-05-24T07:55:00Z')
    }
  ]);

  // ---------- Orders ----------
  await db.collection('orders').insertMany([
    { _id: orderAaplBuy1,    memberId: memberAishaId, stockId: stockAaplId, type: 'buy',  quantity: 5,  pricePerShare: 187.45, totalAmount: 937.25, status: 'executed', createdAt: ISO('2026-05-22T11:00:00Z'), updatedAt: ISO('2026-05-22T11:00:00Z') },
    { _id: orderAaplSell1,   memberId: memberAishaId, stockId: stockAaplId, type: 'sell', quantity: 2,  pricePerShare: 192.10, totalAmount: 384.20, averageBuyPrice: 187.45, profitLoss: 9.30, status: 'executed', createdAt: ISO('2026-05-23T12:00:00Z'), updatedAt: ISO('2026-05-23T12:00:00Z') },
    { _id: orderTslaBuy1,    memberId: memberAishaId, stockId: stockTslaId, type: 'buy',  quantity: 10, pricePerShare: 170.00, totalAmount: 1700.00, status: 'executed', createdAt: ISO('2026-05-22T13:30:00Z'), updatedAt: ISO('2026-05-22T13:30:00Z') },
    { _id: orderMsftBuy1,    memberId: memberAishaId, stockId: stockMsftId, type: 'buy',  quantity: 3,  pricePerShare: 415.00, totalAmount: 1245.00, status: 'executed', createdAt: ISO('2026-05-23T09:30:00Z'), updatedAt: ISO('2026-05-23T09:30:00Z') },
    { _id: orderOmarAaplBuy, memberId: memberOmarId,  stockId: stockAaplId, type: 'buy',  quantity: 2,  pricePerShare: 188.00, totalAmount: 376.00, status: 'executed', createdAt: ISO('2026-05-21T11:15:00Z'), updatedAt: ISO('2026-05-21T11:15:00Z') }
  ]);

  // ---------- Positions ----------
  await db.collection('positions').insertMany([
    { memberId: memberAishaId, stockId: stockAaplId, quantity: 3,  averageBuyPrice: 187.45, createdAt: ISO('2026-05-22T11:00:00Z'), updatedAt: ISO('2026-05-23T12:00:00Z') },
    { memberId: memberAishaId, stockId: stockTslaId, quantity: 10, averageBuyPrice: 170.00, createdAt: ISO('2026-05-22T13:30:00Z'), updatedAt: ISO('2026-05-22T13:30:00Z') },
    { memberId: memberAishaId, stockId: stockMsftId, quantity: 3,  averageBuyPrice: 415.00, createdAt: ISO('2026-05-23T09:30:00Z'), updatedAt: ISO('2026-05-23T09:30:00Z') },
    { memberId: memberOmarId,  stockId: stockAaplId, quantity: 2,  averageBuyPrice: 188.00, createdAt: ISO('2026-05-21T11:15:00Z'), updatedAt: ISO('2026-05-21T11:15:00Z') }
  ]);
  // ---------- Wallet transactions ----------
  await db.collection('wallettransactions').insertMany([
    { _id: txnDepositAisha, memberId: memberAishaId, type: 'deposit',           amount:  10000.00, balanceAfter: 10000.00, createdAt: ISO('2026-04-10T09:00:00Z'), updatedAt: ISO('2026-04-10T09:00:00Z') },
    {                       memberId: memberAishaId, type: 'deposit',           amount:   8000.00, balanceAfter: 18000.00, createdAt: ISO('2026-05-20T13:00:00Z'), updatedAt: ISO('2026-05-20T13:00:00Z') },
    {                       memberId: memberAishaId, type: 'buy',  orderId: orderAaplBuy1,  amount:  -937.25, balanceAfter: 17062.75, createdAt: ISO('2026-05-22T11:00:00Z'), updatedAt: ISO('2026-05-22T11:00:00Z') },
    {                       memberId: memberAishaId, type: 'buy',  orderId: orderTslaBuy1,  amount: -1700.00, balanceAfter: 15362.75, createdAt: ISO('2026-05-22T13:30:00Z'), updatedAt: ISO('2026-05-22T13:30:00Z') },
    {                       memberId: memberAishaId, type: 'buy',  orderId: orderMsftBuy1,  amount: -1245.00, balanceAfter: 14117.75, createdAt: ISO('2026-05-23T09:30:00Z'), updatedAt: ISO('2026-05-23T09:30:00Z') },
    {                       memberId: memberAishaId, type: 'sell', orderId: orderAaplSell1, amount:   384.20, balanceAfter: 14501.95, createdAt: ISO('2026-05-23T12:00:00Z'), updatedAt: ISO('2026-05-23T12:00:00Z') },
    {                       memberId: memberAishaId, type: 'manual_adjustment', amount:    -50.00, balanceAfter: 14451.95, note: 'Reversal of duplicate deposit on 2026-05-22.', createdAt: ISO('2026-05-24T18:00:00Z'), updatedAt: ISO('2026-05-24T18:00:00Z') },
    {                       memberId: memberAishaId, type: 'manual_adjustment', amount:  -1055.00, balanceAfter: 13396.95, note: 'Reconciliation: cleared stale broker fee.',     createdAt: ISO('2026-05-24T18:30:00Z'), updatedAt: ISO('2026-05-24T18:30:00Z') },

    { memberId: memberOmarId, type: 'deposit', amount:  3000.00, balanceAfter: 3000.00, createdAt: ISO('2026-05-21T10:00:00Z'), updatedAt: ISO('2026-05-21T10:00:00Z') },
    { memberId: memberOmarId, type: 'buy',     orderId: orderOmarAaplBuy, amount: -376.00, balanceAfter: 2624.00, createdAt: ISO('2026-05-21T11:15:00Z'), updatedAt: ISO('2026-05-21T11:15:00Z') },
    { _id: txnPendingOmar, memberId: memberOmarId, type: 'withdrawal', amount: 1000.00, balanceAfter: 2500.00, withdrawalStatus: 'pending', createdAt: ISO('2026-05-24T14:00:00Z'), updatedAt: ISO('2026-05-24T14:00:00Z') },

    { memberId: memberLeoId, type: 'deposit', amount: 1500.00, balanceAfter: 1500.00, createdAt: ISO('2026-05-18T09:00:00Z'), updatedAt: ISO('2026-05-18T09:00:00Z') }
  ]);

  // ---------- Price alerts ----------
  await db.collection('pricealerts').insertMany([
    { _id: new ObjectId('65f1a2b3c4d5e6f7a8b9a001'), memberId: memberAishaId, stockId: stockAaplId, targetPrice:  200.00, direction: 'above', isActive: true, createdAt: ISO('2026-05-22T16:00:00Z'), updatedAt: ISO('2026-05-22T16:00:00Z') },
    { _id: new ObjectId('65f1a2b3c4d5e6f7a8b9a002'), memberId: memberAishaId, stockId: stockTslaId, targetPrice:  150.00, direction: 'below', isActive: true, createdAt: ISO('2026-05-23T10:00:00Z'), updatedAt: ISO('2026-05-23T10:00:00Z') },
    { _id: new ObjectId('65f1a2b3c4d5e6f7a8b9a003'), memberId: memberOmarId,  stockId: stockNvdaId, targetPrice: 1000.00, direction: 'above', isActive: true, createdAt: ISO('2026-05-22T08:30:00Z'), updatedAt: ISO('2026-05-22T08:30:00Z') }
  ]);

  // ---------- Audit logs ----------
  await db.collection('auditlogs').insertMany([
    { performedBy: cmsAdminId,   action: 'SUSPEND_MEMBER',           targetId: memberPriyaId, targetModel: 'Member', note: 'KYC documents need re-verification.', createdAt: ISO('2026-05-22T09:00:00Z'), updatedAt: ISO('2026-05-22T09:00:00Z') },
    { performedBy: cmsAdminId,   action: 'MANUAL_WALLET_ADJUSTMENT', targetId: memberAishaId, targetModel: 'Member', note: 'Reversal of duplicate deposit on 2026-05-22.', metadata: { amount: -50 }, createdAt: ISO('2026-05-24T18:00:00Z'), updatedAt: ISO('2026-05-24T18:00:00Z') },
    { performedBy: cmsAnalystId, action: 'CREATE_STOCK',             targetId: stockNvdaId,   targetModel: 'Stock',  note: 'Listed NVDA at 945.10', createdAt: ISO('2026-04-15T08:00:00Z'), updatedAt: ISO('2026-04-15T08:00:00Z') }
  ]);

  console.log('--- counts ---');
  for (const c of collections) {
    console.log(`  ${c}: ${await db.collection(c).countDocuments()}`);
  }
  console.log('Seed complete.');
  await client.close();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
