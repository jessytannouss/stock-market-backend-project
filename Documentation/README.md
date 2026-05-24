# Stock Market Platform — Documentation

A production-grade investment platform built with NestJS and MongoDB.
Members can fund wallets, trade stocks, and track their portfolio.
Internal CMS users manage the catalogue, members, and financial operations.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Project Structure](#project-structure)
3. [Environment Variables](#environment-variables)
4. [Database Design](#database-design)
5. [API Reference](#api-reference)
6. [Business Rules](#business-rules)
7. [Roles & Permissions](#roles--permissions)
8. [Analytics Endpoints](#analytics-endpoints)
9. [Design Decisions](#design-decisions)

---

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB 6+ (local or Atlas)
- An SMTP account (SendGrid, Mailgun, or AWS SES)

### Installation

```bash
npm install
cp .env.example .env
# Fill in your values in .env
```

### Seed the admin user

```bash
npx ts-node src/seed.ts
```

This creates the first CMS Administrator:
- Email: `admin@stockmarket.com`
- Password: `Admin@1234`

Change the password immediately after first login.

### Run the server

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

The server starts on the port defined in `PORT` (default: 3000).

---

## Project Structure

```
src/
├── common/
│   ├── decorators/       # @CurrentUser, @Roles
│   ├── filters/          # Global exception filter
│   ├── guards/           # JwtAuthGuard, MemberAuthGuard, RolesGuard
│   ├── interceptors/     # Response wrapper + request logger
│   └── pipes/            # ParseObjectIdPipe
├── config/               # configuration.ts — maps env vars to typed config
├── types/                # Shared enums and interfaces (JwtPayload, etc.)
├── utils/                # otp.util, date.util, pagination.util
└── modules/
    ├── auth/             # Registration, OTP, login (member + CMS)
    ├── members/          # CMS member management
    ├── stocks/           # Stock catalogue + price history
    ├── orders/           # Buy and sell execution
    ├── wallet/           # Deposits, withdrawals, transaction history
    ├── portfolio/        # Open positions + P&L
    ├── price-alerts/     # Member price alert CRUD
    ├── notifications/    # Email dispatch via SMTP
    ├── analytics/        # Aggregation-based analytics + nightly job
    └── cms/              # CMS user management
```

---

## Environment Variables

See `.env.example` for the full list with inline comments.

| Variable | Description |
|---|---|
| `PORT` | HTTP port (default 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `OTP_EXPIRES_MINUTES` | OTP validity window (default 10) |
| `MAIL_HOST` | SMTP host |
| `MAIL_PORT` | SMTP port |
| `MAIL_USER` | SMTP username |
| `MAIL_PASS` | SMTP password or API key |
| `MAIL_FROM` | Sender address |
| `WITHDRAWAL_HOLD_HOURS` | Hours after deposit before withdrawal is allowed (default 48) |

---

## Database Design

### Collections

| Collection | Purpose |
|---|---|
| `members` | Retail investor accounts |
| `cms_users` | Internal CMS staff |
| `stocks` | Stock catalogue |
| `stock_price_histories` | Price change log per stock |
| `orders` | Executed buy/sell orders |
| `positions` | Open holdings per member per stock |
| `wallet_transactions` | All wallet movements |
| `price_alerts` | Member-defined price triggers |
| `audit_logs` | CMS action trail |

### Key Indexes

```
members:              email (unique), nationalId (unique), status
stocks:               ticker (unique), sector, isListed
orders:               memberId + createdAt, stockId + createdAt
positions:            memberId + stockId (unique)
wallet_transactions:  memberId + type, memberId + createdAt
price_alerts:         memberId + stockId, stockId + isActive
```

### Embedded vs Referenced

- **Referenced** everywhere — each collection is independent and queried separately.
  Positions reference stocks by ID so price updates don't require touching position documents.
- **No embedded arrays** for things that grow unboundedly (orders, transactions, price history).
  These are separate collections with compound indexes.

---

## API Reference

All responses follow this envelope:

```json
{
  "success": true,
  "data": { ... }
}
```

Errors:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Wallet balance is insufficient",
  "path": "/orders/buy",
  "timestamp": "2026-05-23T10:00:00.000Z"
}
```

### Auth

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new member |
| POST | `/auth/verify-otp` | Public | Verify email OTP |
| POST | `/auth/set-password` | Public | Set password after OTP verification |
| POST | `/auth/login` | Public | Member login → JWT |
| POST | `/auth/cms/login` | Public | CMS user login → JWT |
| POST | `/auth/resend-otp` | Public | Resend OTP |

### Stocks

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/stocks` | Member | Browse listed stocks (paginated, filterable) |
| GET | `/stocks/:id` | Member | Get a single stock |
| GET | `/stocks/:id/history` | Member | Price history (optional `from`/`to` query params) |
| POST | `/stocks` | Analyst / Admin | Create a new stock |
| PATCH | `/stocks/:id` | Analyst / Admin | Update stock fields or price |
| PATCH | `/stocks/:id/delist` | Analyst / Admin | Delist a stock |

### Orders

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/orders/buy` | Member | Place a buy order |
| POST | `/orders/sell` | Member | Place a sell order |
| GET | `/orders/history` | Member | Full order history |

### Wallet

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/wallet/balance` | Member | Current balance |
| POST | `/wallet/deposit` | Member | Deposit funds |
| POST | `/wallet/withdraw` | Member | Request a withdrawal |
| GET | `/wallet/transactions` | Member | Transaction history (filterable) |
| GET | `/wallet/withdrawals/pending` | Support / Admin | Pending withdrawal queue |
| PATCH | `/wallet/withdrawals/:id/approve` | Support / Admin | Approve withdrawal |
| PATCH | `/wallet/withdrawals/:id/reject` | Support / Admin | Reject withdrawal |

### Portfolio

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/portfolio` | Member | Holdings, market value, unrealized P&L |

### Price Alerts

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/alerts` | Member | Create a price alert |
| GET | `/alerts` | Member | List your alerts |
| DELETE | `/alerts/:id` | Member | Delete an alert |

### CMS — Members

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/cms/members` | Support / Admin | List all members |
| GET | `/cms/members/:id` | Support / Admin | Member detail |
| PATCH | `/cms/members/:id/suspend` | Admin | Suspend with reason |
| PATCH | `/cms/members/:id/reinstate` | Admin | Reinstate member |
| PATCH | `/cms/members/:id/wallet/adjust` | Admin | Manual wallet adjustment |
| GET | `/cms/members/:id/transactions` | Support / Admin | Member transaction history |

### CMS — Users

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/cms/users` | Admin | Create a CMS user |
| GET | `/cms/users` | Admin | List CMS users |
| GET | `/cms/users/:id` | Admin | CMS user detail |
| PATCH | `/cms/users/:id/deactivate` | Admin | Deactivate a CMS user |

### Analytics

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/analytics/volume` | Analyst / Admin | Trading volume over time |
| GET | `/analytics/stocks/top` | Analyst / Admin | Top traded stocks |
| GET | `/analytics/aum` | Analyst / Admin | Total assets under management |
| GET | `/analytics/members/active` | Analyst / Admin | Most active members |
| GET | `/analytics/sectors` | Analyst / Admin | Sector allocation |
| GET | `/analytics/members/growth` | Admin only | Member growth MoM |
| GET | `/analytics/members/negative-balance` | Admin only | Members with negative balance |

---

## Business Rules

### Registration

- Member must be **18 or older** (validated against `dateOfBirth`).
- OTP is valid for **10 minutes** (configurable via `OTP_EXPIRES_MINUTES`).
- Password can only be set after OTP verification.

### Wallet

- Balance can **never go negative** through normal operations.
- Withdrawals are **locked for 48 hours** after the most recent deposit.
- Withdrawals require CMS approval before funds are deducted.

### Orders

- **Buy**: deducts `quantity × currentPrice` from wallet immediately. Rejected if balance is insufficient.
- **Sell**: credits `quantity × currentPrice` to wallet. Rejected if member doesn't hold enough shares.
- **Delisted stocks** cannot be bought. Existing positions are unaffected.
- Sell orders record `profitLoss = proceeds − (averageBuyPrice × quantity)`.

### Price Alerts

- Alerts fire when the stock price crosses the member's target in the specified direction (`above` or `below`).
- Once triggered, the alert is deactivated and an email is sent.

### Nightly Job

- Runs at midnight every day.
- Refreshes the list of members whose wallet balance is negative (data integrity check).
- Exposed via `GET /analytics/members/negative-balance` (Admin only).

---

## Roles & Permissions

| Action | Member | Support Agent | Analyst | Administrator |
|---|:---:|:---:|:---:|:---:|
| Register / Login | ✅ | — | — | — |
| Browse stocks | ✅ | — | — | — |
| Buy / Sell | ✅ | — | — | — |
| View own portfolio | ✅ | — | — | — |
| Set price alerts | ✅ | — | — | — |
| View member profiles | — | ✅ | — | ✅ |
| Approve withdrawals | — | ✅ | — | ✅ |
| Manage stock catalogue | — | — | ✅ | ✅ |
| View analytics | — | — | ✅ | ✅ |
| Suspend / adjust members | — | — | — | ✅ |
| Manage CMS users | — | — | — | ✅ |
| Admin-only analytics | — | — | — | ✅ |

---

## Analytics Endpoints

All analytics use **raw MongoDB aggregation pipelines** — no in-memory post-processing.

### Trading Volume — `GET /analytics/volume`

Query params: `stock_id`, `granularity` (`day` | `month`), `from`, `to`

```json
[
  { "date": "2026-01-01", "sharesTraded": 1200, "totalValue": 60000.00 },
  { "date": "2026-01-02", "sharesTraded": 850,  "totalValue": 42500.00 }
]
```

### Top Traded Stocks — `GET /analytics/stocks/top`

Query params: `limit` (default 5), `page` (default 1)

```json
{
  "data": [
    { "ticker": "AAPL", "companyName": "Apple Inc.", "tradeCount": 340, "totalVolume": 5200 }
  ],
  "total": 12,
  "page": 1,
  "limit": 5
}
```

### AUM — `GET /analytics/aum`

```json
{
  "totalWalletBalance": 250000.00,
  "totalPositionsValue": 1450000.00,
  "totalAum": 1700000.00
}
```

### Most Active Members — `GET /analytics/members/active`

Query params: `days` (default 30), `limit` (default 10)

### Sector Allocation — `GET /analytics/sectors`

```json
{
  "totalAum": 1700000.00,
  "sectors": [
    { "sector": "Technology", "totalValue": 510000.00, "percentage": 30.0 },
    { "sector": "Healthcare", "totalValue": 340000.00, "percentage": 20.0 }
  ]
}
```

---

## Design Decisions

**Why referenced documents everywhere?**
Stocks change price frequently. If positions embedded stock data, every price update would require touching every position document. With references, a price update touches one stock document and the analytics pipeline joins at query time.

**Why is wallet balance on the Member document?**
Balance is read on almost every order and portfolio request. Keeping it denormalized on the member avoids an extra aggregation on every trade. The wallet_transactions collection is the source of truth for the audit trail.

**Why is withdrawal approval a two-step flow?**
The assignment requires CMS review before funds leave. The balance is not deducted at request time — only on approval. This prevents a race condition where a member spends their balance between requesting and the CMS approving.

**Why no ORM for analytics?**
The assignment explicitly requires raw aggregation pipelines. Using Mongoose's `.aggregate()` directly gives full control over the pipeline stages and avoids any ORM abstraction that might generate suboptimal queries.
