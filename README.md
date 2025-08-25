# Wallet & Transactions API (NestJS + SQLite)

A lightweight, production-quality(ish) wallet backend merchants can integrate with.

## Features

- **Customers**: create, fetch
- **Wallets**: integer cents; never goes negative (atomic checks)
- **Transactions**: credit/debit, immutable ledger, status `SUCCESS` or `FAILED`
- **Idempotency**: client-supplied `externalId` ensures retries don't double-charge
- **SQLite**: simple local storage, TypeORM
- **Security**: optional API key via `x-api-key`
- **Docs**: Swagger UI at `/docs`

## Quickstart

```bash
# 1) Unzip and install
npm i

# 2) Configure
cp .env.sample .env
# edit .env if you want a custom API key or DB path

# 3) Run
npm run start:dev
# server: http://localhost:3000
# docs:   http://localhost:3000/docs
```

## API

### Create Customer
`POST /api/customers`

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com"
}
```

**Response**
```json
{
  "id": "uuid",
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "wallet_balance": 0,
  "created_at": "...",
  "updated_at": "..."
}
```

### Get Customer
`GET /api/customers/:id`

Returns customer details + `wallet_balance`.

### Create Transaction (Credit/Debit)
`POST /api/transactions`

**Idempotent** via `externalId` (client-generated). Re-sending the same `externalId` will return the original transaction and **not** mutate balance again.

```json
{
  "externalId": "txn_123",
  "customerId": "uuid-of-customer",
  "amount": 5000,
  "type": "CREDIT" // or "DEBIT"
}
```

- `amount` is in **cents** and must be **positive**. The API stores a signed `amount` internally (negative for debit).
- A **DEBIT** will **fail** (status `FAILED`) when insufficient balance, and balance will remain unchanged.

**Response**
```json
{
  "id": "uuid",
  "externalId": "txn_123",
  "customer": {
    "id": "uuid",
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "walletBalance": 5000,
    "createdAt": "...",
    "updatedAt": "..."
  },
  "amount": 5000, // positive for credit, negative for debit
  "type": "CREDIT",
  "status": "SUCCESS",
  "created_at": "..."
}
```

### Get Customer Transactions
`GET /api/customers/:id/transactions?limit=50&offset=0&type=CREDIT&status=SUCCESS`

Returns newest-first transaction history. `type` and `status` filters are optional.

## Design Notes

- **No negative balances**: For debit, we use an **atomic conditional update**:
  ```sql
  UPDATE customers
  SET wallet_balance = wallet_balance - :amt
  WHERE id = :id AND wallet_balance >= :amt;
  ```
  If `affectedRows` is 0, we record a `FAILED` debit transaction.

- **Idempotency**: We claim a unique key in the `idempotency_keys` table inside a DB transaction. If the key exists, we return the original transaction. This avoids double-applying balance changes under concurrency.

- **Scaling considerations**:
  - Use Postgres in production (row-level locks, SERIALIZABLE isolation).
  - Move from `synchronize: true` to migrations.
  - Add indexing on `transactions(customer_id, created_at)`.
  - Capture request/response body against `externalId` for stronger idempotency replay.
  - Put API behind a rate limiter & auth (JWT or OAuth2).

- **Security**: If `API_KEY` is set in `.env`, requests must send `x-api-key: <API_KEY>`.

## Dev Tips

- Integer cents everywhere: avoid floats.
- Validate inputs (Nest global `ValidationPipe` + DTOs).
- Swagger is pre-wired — try the endpoints at `/docs`.

## License

MIT
