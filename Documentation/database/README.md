# Database Schemas & Seed Data

This folder ships the MongoDB collection definitions and a deterministic seed loader that populates enough data to drive every Postman request end-to-end.

## Files

| File | Purpose |
|------|---------|
| `schemas.json` | JSON Schema (`$jsonSchema`) for every collection: required fields, types, enums, and recommended indexes. Mirrors the Mongoose schemas in `src/modules/**/schemas/`. |
| `seed.node.js` | Node-based seed runner. Drops every collection and re-inserts the fixture set below. Hashes passwords with the project's own `bcryptjs`. |

## Running the Seed

From the project root, with the API stopped:

```bash
node Documentation/database/seed.node.js
```

The script reads `MONGODB_URI` from `.env` if present (falls back to `mongodb://localhost:27017/stock_market`).

It is **destructive**: every target collection is dropped before insert. Re-running is safe and produces the same `_id`s every time.

## Applying Schema Validators (optional)

The Mongoose layer already enforces structure at the application level. To enforce at the database level too, apply each collection's validator from `schemas.json`:

```js
// mongosh
const schemas = JSON.parse(cat('Documentation/database/schemas.json'));
for (const [name, def] of Object.entries(schemas.collections)) {
  // strip the indexes key — it is metadata, not part of $jsonSchema
  const { indexes, ...validator } = def;
  db.runCommand({ collMod: name, validator: { $jsonSchema: validator }, validationLevel: 'moderate' });
}
```

## Seeded Accounts

### CMS

| Email | Password | Role |
|-------|----------|------|
| `admin@stockmarket.com`   | `AdminPass123!`   | administrator |
| `analyst@stockmarket.com` | `AnalystPass1!`   | analyst |
| `support@stockmarket.com` | `SupportPass1!`   | support_agent |

### Members (all share password `MemberPass1!`)

| Email | Status | Notes |
|-------|--------|-------|
| `aisha.khan@example.com`   | active                 | Active trader: 3 holdings, completed buys + a sell with realised P&L, manual wallet adjustment |
| `omar.reyes@example.com`   | active                 | Holds 2 AAPL, has a **pending withdrawal** ready for CMS approval |
| `priya.singh@example.com`  | suspended              | Suspended account, exercises reinstate journey |
| `leo.martinez@example.com` | active                 | Funded but no trades — clean baseline for buy flows |
| `hana.suzuki@example.com`  | pending_verification   | Mid-registration with OTP `123456`, exercises verify-OTP and set-password |

## Stocks

Six tickers across four sectors with ~31 days of price history each: `AAPL`, `TSLA`, `MSFT` (Technology), `XOM` (Energy), `JPM` (Financials), `NVDA` (Technology).

## End-to-End Coverage

The fixture set lets you exercise:

- **Member registration** → use Hana's email and OTP `123456` to verify, then set password.
- **Member login** → any seeded member, password `MemberPass1!`.
- **Browse stocks / price history** → all six stocks listed.
- **Buy and sell orders** → Aisha and Omar have funded wallets.
- **Portfolio view** → Aisha holds AAPL/TSLA/MSFT positions.
- **Wallet deposit / withdrawal** → Omar has a pending withdrawal queued for the support agent.
- **CMS member admin** → Priya is suspended, Aisha has audit-log history.
- **CMS user admin** → log in as Sarah (admin) to create/list/deactivate CMS users.
- **Analytics** → 30 days of history and orders feed the volume, top-stocks, AUM, sector and active-member endpoints.

## Regenerating Password Hashes

Hashes are computed at runtime by `seed.node.js` using `bcryptjs` cost 10, so they always match the cleartext passwords listed above. To change a password, edit the `bcrypt.hash(...)` calls near the top of `seed.node.js`.
