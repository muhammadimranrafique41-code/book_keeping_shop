# 📚 BookKeeping Shop — Inventory & Ledger

A full-stack reference implementation of the architecture in [`implement_plan_bookkeeping.md`](./implement_plan_bookkeeping.md).

| Layer | Stack |
|-------|-------|
| **Frontend** | Next.js 14 · React 18 · TypeScript · Tailwind · TanStack Query/Table · Recharts |
| **Backend**  | Node.js 20 · Express · Sequelize 6 · PostgreSQL 16 · Zod 3 · JWT |
| **Tooling**  | Jest · Supertest · pino · sequelize-cli |

---

## Repository layout

```
book_keeping_shop/
├── implement_plan_bookkeeping.md   # ← Source of truth for design decisions
├── README.md
├── package.json                    # Frontend (Next.js)
├── src/                            # Frontend source
│   ├── api/                        # Axios client + typed wrappers
│   ├── app/                        # App Router pages
│   ├── components/                 # Layout & UI primitives
│   ├── hooks/                      # React Query hooks (§9.2)
│   └── lib/                        # auth-context · query-provider · mock-data
└── server/                         # Backend API
    ├── package.json
    ├── src/
    │   ├── app.ts                  # Express factory
    │   ├── server.ts               # HTTP entry
    │   ├── config/                 # env (Zod) · database · logger · accounts.constants
    │   ├── models/                 # Sequelize models + association registry
    │   ├── repositories/           # Data access layer
    │   ├── services/               # Business logic (incl. ACID transaction service)
    │   ├── controllers/            # Thin HTTP adapters
    │   ├── routes/                 # Express routers
    │   ├── middleware/             # auth · authorize · validate · errorHandler
    │   ├── schemas/                # Zod validation
    │   ├── migrations/             # Bootstrap DDL + triggers
    │   ├── seeders/                # Default roles · accounts · demo inventory
    │   └── utils/                  # ApiError · pagination · txn-number
    └── tests/
        ├── unit/                   # Pure unit (no DB)
        └── integration/            # Supertest auth/validation paths
```

---

## Quick start (frontend only — demo mode)

The frontend works fully offline against `src/lib/mock-data.ts`.

```powershell
npm install
npm run dev
```

Open <http://localhost:3000> and sign in with any of `owner` / `manager` / `cashier` / `auditor` (password `demo`).

## Quick start (backend)

```powershell
cd server
npm install
copy .env.example .env
# Edit .env to point at a Postgres 16 instance
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

The API is served at <http://localhost:4000/api/v1>.

To wire the frontend to the live API, set `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` and restart `npm run dev`. The frontend's `inventoryApi` automatically switches from demo mode to HTTP calls.

---

## Demo credentials

Both frontend (demo mode) and backend (after seeding) accept the same four users with password `demo`:

| Username  | Role     | Capabilities                                  |
| --------- | -------- | --------------------------------------------- |
| `owner`   | owner    | Full access — users, ledger, voids, reports   |
| `manager` | manager  | Inventory, transactions, ledger, reports      |
| `cashier` | cashier  | Sales transactions only                       |
| `auditor` | auditor  | Read-only ledger and reports                  |

---

## Implemented architectural deliverables

Every prompt from §13 of the spec is realized in this repo:

| § | Prompt | Where |
|---|--------|-------|
| **1** | Sequelize models + association registry | `server/src/models/*.model.ts` and `server/src/models/index.ts` |
| **2** | Inventory routes/controller/service/repository | `server/src/{routes,controllers,services,repositories}/` |
| **3** | `TransactionService.confirmTransaction` (SERIALIZABLE + FOR UPDATE + version) | `server/src/services/transaction.service.ts` + 9 unit tests in `server/tests/unit/transaction.service.test.ts` |
| **4** | React Inventory page (TanStack Table v8 + hooks + slide-over + adjust modal + role gating) | `src/app/inventory/page.tsx` + `src/hooks/useInventory.ts` |
| **5** | Jest + Supertest integration tests | `server/tests/integration/*.test.ts` |
| **6** | Default roles, accounts, demo inventory seeders | `server/src/seeders/*.cjs` and `server/src/config/accounts.constants.ts` |

Database constraints from §3.2 — partial indexes, GIN trigram index on `inventory_items.name`, the append-only `ledger_entries` triggers, and the auto-balance trigger — are all in `server/src/migrations/20260101000000-bootstrap-schema.cjs`.

---

## Frontend pages

| Route            | Description                                                     | Required role(s)              |
| ---------------- | --------------------------------------------------------------- | ----------------------------- |
| `/login`         | Branded sign-in with demo quick-login                           | —                             |
| `/dashboard`     | KPIs, sales/purchases trend, category mix, top sellers          | any authenticated             |
| `/inventory`     | TanStack Table v8 + low-stock banner + slide-over + create/adjust modals | any (edit gated by role) |
| `/transactions`  | Sales / purchases / adjustments with detail modal               | any (create needs cashier+)   |
| `/ledger`        | Append-only journal · chart of accounts · trial balance         | owner · manager · auditor     |
| `/reports`       | P&L · sales by category · inventory valuation · low-stock       | owner · manager · auditor     |
| `/users`         | Team table + permission matrix + invite modal                   | owner                         |

---

## Theme tokens

Dark enterprise — Bloomberg Terminal × premium fintech.

| Token              | Value      |
| ------------------ | ---------- |
| Background         | `#080d1a`  |
| Surface            | `#0d1526`  |
| Card               | `#111d33`  |
| Primary (amber)    | `#f59e0b`  |
| Secondary (sky)    | `#0ea5e9`  |
| Success (emerald)  | `#10b981`  |
| Danger             | `#ef4444`  |

Display font: **Playfair Display** · Body font: **Plus Jakarta Sans** (both via `next/font`).

---

## Scripts

### Frontend (root)
```powershell
npm run dev        # Next.js dev server
npm run build      # Production build (all routes statically prerendered)
npm run typecheck  # tsc --noEmit
```

### Backend (`/server`)
```powershell
npm run dev               # ts-node-dev with hot reload
npm run build             # Compile to dist/
npm run typecheck         # tsc --noEmit
npm test                  # Jest unit + integration
npm run test:unit         # Unit tests only (no DB needed)
npm run test:integration  # Integration tests (degrades gracefully if no DB)
npm run db:migrate        # Apply migrations
npm run db:seed           # Seed roles, accounts, demo inventory
npm run db:reset          # Down → migrate → seed
```

---

## ACID transaction guarantee — quick summary

`TransactionService.confirmTransaction()` (in `server/src/services/transaction.service.ts`) wraps everything in a single managed `sequelize.transaction({ isolationLevel: 'SERIALIZABLE' })`:

1. `Transaction.findByPk` with `FOR UPDATE` row lock
2. Validates draft status — throws 409 if already confirmed
3. For each line: re-locks the inventory item with `FOR UPDATE`, validates stock, and updates with the optimistic lock `version` column auto-managed by Sequelize
4. Updates the transaction header with computed totals
5. Inserts double-entry ledger entries (Cash/Receivable ↔ Sales Revenue, COGS ↔ Inventory)

Any thrown error rolls the entire transaction back. The append-only `ledger_entries` table is enforced both at the application level (Sequelize hooks) and at the database level (`BEFORE UPDATE/DELETE` triggers in the bootstrap migration).
