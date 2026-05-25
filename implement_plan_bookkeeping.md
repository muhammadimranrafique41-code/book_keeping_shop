# 📚 BookKeeping Shop — Inventory & Management System
## Implementation Plan for OpenCode AI — Senior Developer Reference

**Stack:** React 18 · Node.js 20 LTS · Express 5 · PostgreSQL 16 · Sequelize 7 · Zod 3  
**Author Standard:** Principal-level architecture — production-ready, ACID-compliant, role-gated  
**Document Version:** 1.0.0 · May 2026

---

## Table of Contents

1. [System Overview & Design Principles](#1-system-overview--design-principles)
2. [Project Directory Structure](#2-project-directory-structure)
3. [Relational Database Schema](#3-relational-database-schema)
4. [Sequelize Model Configuration (Optimized)](#4-sequelize-model-configuration-optimized)
5. [Zod Validation Schemas](#5-zod-validation-schemas)
6. [REST API Endpoint Specification](#6-rest-api-endpoint-specification)
7. [ACID-Compliant Transaction Handling](#7-acid-compliant-transactional-bookkeeping)
8. [Authentication & Role-Based Access Control](#8-authentication--role-based-access-control)
9. [React Frontend Architecture](#9-react-frontend-architecture)
10. [Environment Configuration](#10-environment-configuration)
11. [Database Migration Strategy](#11-database-migration-strategy)
12. [Performance Optimization Checklist](#12-performance-optimization-checklist)
13. [OpenCode AI Prompting Guide](#13-opencode-ai-prompting-guide)

---

## 1. System Overview & Design Principles

### 1.1 Domain Description

A **BookKeeping Shop** system manages:
- Physical inventory of stationery, books, office supplies, and accessories
- Purchase orders (stock-in) and sales orders (stock-out)
- Double-entry ledger for financial accountability
- Multi-role user access (Owner, Manager, Cashier, Auditor)
- Supplier and customer relationship records
- Audit trails for every mutation

### 1.2 Core Design Principles

| Principle | Implementation |
|-----------|---------------|
| **ACID Compliance** | PostgreSQL serializable transactions with Sequelize managed transactions |
| **Immutable Ledger** | Ledger entries are append-only; no UPDATE/DELETE on `ledger_entries` |
| **Optimistic Locking** | `version` column on `inventory_items` prevents concurrent stock corruption |
| **Separation of Concerns** | Controller → Service → Repository → Model layers strictly enforced |
| **Schema Validation** | Zod validates all ingress at the Express router boundary |
| **Audit Everything** | `created_by`, `updated_by`, `deleted_at` on all mutable tables |
| **Soft Deletes** | `paranoid: true` in Sequelize — no hard deletes in production |

### 1.3 High-Level Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        React 18 SPA (Vite)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │
│  │Inventory │  │Ledger UI │  │ Reports  │  │ User Mgmt UI   │  │
│  │  Module  │  │  Module  │  │  Module  │  │                │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬────────┘  │
│       └─────────────┴─────────────┴─────────────────┘           │
│                         Axios HTTP Client                         │
│                    (JWT Bearer Token in header)                   │
└──────────────────────────────┬───────────────────────────────────┘
                                │ HTTPS / REST
┌──────────────────────────────▼───────────────────────────────────┐
│                  Node.js 20 / Express 5 API Server                │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────┐   │
│  │ Auth Router │  │ Inventory    │  │ Ledger / Transaction  │   │
│  │  /api/auth  │  │ Router       │  │ Router                │   │
│  └──────┬──────┘  │ /api/inv     │  │ /api/ledger           │   │
│         │         └──────┬───────┘  └──────────┬────────────┘   │
│  ┌──────▼──────────────▼────────────────────▼──────────────┐    │
│  │              Service Layer (Business Logic)               │    │
│  │  AuthService · InventoryService · LedgerService          │    │
│  │  TransactionService · ReportService · UserService        │    │
│  └──────────────────────────┬────────────────────────────── ┘    │
│  ┌───────────────────────── ▼────────────────────────────── ┐    │
│  │           Repository Layer (Data Access Objects)          │    │
│  │     ItemRepository · TransactionRepository               │    │
│  │     LedgerRepository · UserRepository                    │    │
│  └──────────────────────────┬────────────────────────────── ┘    │
└──────────────────────────── ┼────────────────────────────────────┘
                               │ Sequelize ORM (connection pool)
┌──────────────────────────── ▼────────────────────────────────────┐
│                    PostgreSQL 16 Database                          │
│  ┌──────────┐ ┌────────────┐ ┌──────────────┐ ┌─────────────┐   │
│  │  users   │ │ inv_items  │ │ transactions │ │ledger_entries│   │
│  │  roles   │ │ categories │ │ txn_lines    │ │ accounts    │   │
│  │user_roles│ │ suppliers  │ │              │ │             │   │
│  └──────────┘ └────────────┘ └──────────────┘ └─────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Project Directory Structure

```
bookkeeping-shop/
│
├── .env.development
├── .env.production
├── .env.test
├── .gitignore
├── docker-compose.yml
├── docker-compose.prod.yml
├── README.md
│
├── client/                          # React 18 + Vite frontend
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── package.json
│   │
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       │
│       ├── api/                     # Axios instance + typed API wrappers
│       │   ├── axiosClient.ts
│       │   ├── inventoryApi.ts
│       │   ├── ledgerApi.ts
│       │   ├── transactionApi.ts
│       │   └── authApi.ts
│       │
│       ├── components/
│       │   ├── ui/                  # Headless base components (Button, Modal, Table)
│       │   ├── inventory/
│       │   │   ├── ItemTable.tsx
│       │   │   ├── ItemForm.tsx
│       │   │   ├── StockAdjustModal.tsx
│       │   │   └── LowStockAlert.tsx
│       │   ├── ledger/
│       │   │   ├── LedgerEntryTable.tsx
│       │   │   ├── AccountSummary.tsx
│       │   │   └── JournalEntryForm.tsx
│       │   ├── transactions/
│       │   │   ├── SaleForm.tsx
│       │   │   ├── PurchaseForm.tsx
│       │   │   └── TransactionHistory.tsx
│       │   └── layout/
│       │       ├── Sidebar.tsx
│       │       ├── Topbar.tsx
│       │       └── ProtectedRoute.tsx
│       │
│       ├── hooks/
│       │   ├── useInventory.ts
│       │   ├── useLedger.ts
│       │   ├── useTransactions.ts
│       │   └── useAuth.ts
│       │
│       ├── pages/
│       │   ├── Dashboard.tsx
│       │   ├── Inventory.tsx
│       │   ├── Ledger.tsx
│       │   ├── Transactions.tsx
│       │   ├── Reports.tsx
│       │   ├── Users.tsx
│       │   └── Login.tsx
│       │
│       ├── store/                   # Zustand global state
│       │   ├── authStore.ts
│       │   └── notificationStore.ts
│       │
│       └── types/
│           ├── inventory.types.ts
│           ├── ledger.types.ts
│           ├── transaction.types.ts
│           └── user.types.ts
│
└── server/                          # Node.js + Express 5 API
    ├── package.json
    ├── tsconfig.json
    ├── jest.config.ts
    │
    ├── src/
    │   ├── app.ts                   # Express app factory (no listen here)
    │   ├── server.ts                # HTTP server entry point
    │   │
    │   ├── config/
    │   │   ├── database.ts          # Sequelize instance + connection pool
    │   │   ├── env.ts               # Zod-parsed environment validation
    │   │   └── logger.ts            # Pino logger configuration
    │   │
    │   ├── models/                  # Sequelize models
    │   │   ├── index.ts             # Model registry + association wiring
    │   │   ├── User.model.ts
    │   │   ├── Role.model.ts
    │   │   ├── UserRole.model.ts
    │   │   ├── Category.model.ts
    │   │   ├── Supplier.model.ts
    │   │   ├── InventoryItem.model.ts
    │   │   ├── Transaction.model.ts
    │   │   ├── TransactionLine.model.ts
    │   │   ├── Account.model.ts
    │   │   └── LedgerEntry.model.ts
    │   │
    │   ├── migrations/              # Sequelize CLI migrations
    │   │   ├── 20260101000001-create-users.ts
    │   │   ├── 20260101000002-create-roles.ts
    │   │   ├── 20260101000003-create-categories.ts
    │   │   ├── 20260101000004-create-suppliers.ts
    │   │   ├── 20260101000005-create-inventory-items.ts
    │   │   ├── 20260101000006-create-transactions.ts
    │   │   ├── 20260101000007-create-transaction-lines.ts
    │   │   ├── 20260101000008-create-accounts.ts
    │   │   └── 20260101000009-create-ledger-entries.ts
    │   │
    │   ├── seeders/
    │   │   ├── 20260101000001-default-roles.ts
    │   │   ├── 20260101000002-default-accounts.ts
    │   │   └── 20260101000003-demo-inventory.ts
    │   │
    │   ├── schemas/                 # Zod validation schemas (single source of truth)
    │   │   ├── inventory.schema.ts
    │   │   ├── transaction.schema.ts
    │   │   ├── ledger.schema.ts
    │   │   └── auth.schema.ts
    │   │
    │   ├── controllers/
    │   │   ├── auth.controller.ts
    │   │   ├── inventory.controller.ts
    │   │   ├── transaction.controller.ts
    │   │   ├── ledger.controller.ts
    │   │   ├── report.controller.ts
    │   │   └── user.controller.ts
    │   │
    │   ├── services/
    │   │   ├── auth.service.ts
    │   │   ├── inventory.service.ts
    │   │   ├── transaction.service.ts
    │   │   ├── ledger.service.ts
    │   │   ├── report.service.ts
    │   │   └── user.service.ts
    │   │
    │   ├── repositories/
    │   │   ├── item.repository.ts
    │   │   ├── transaction.repository.ts
    │   │   ├── ledger.repository.ts
    │   │   └── user.repository.ts
    │   │
    │   ├── routes/
    │   │   ├── index.ts             # Mount all routers
    │   │   ├── auth.routes.ts
    │   │   ├── inventory.routes.ts
    │   │   ├── transaction.routes.ts
    │   │   ├── ledger.routes.ts
    │   │   ├── report.routes.ts
    │   │   └── user.routes.ts
    │   │
    │   ├── middleware/
    │   │   ├── authenticate.ts      # JWT verification
    │   │   ├── authorize.ts         # Role-based guard factory
    │   │   ├── validate.ts          # Zod schema middleware
    │   │   ├── errorHandler.ts      # Centralized error handler
    │   │   ├── requestLogger.ts     # Pino HTTP logging
    │   │   └── rateLimiter.ts       # express-rate-limit config
    │   │
    │   └── utils/
    │       ├── ApiError.ts          # Typed HTTP error class
    │       ├── pagination.ts        # Cursor/offset pagination helpers
    │       ├── ledgerHelpers.ts     # Debit/Credit balance utilities
    │       └── stockHelpers.ts      # Reorder level calculation
    │
    └── tests/
        ├── unit/
        │   ├── inventory.service.test.ts
        │   ├── ledger.service.test.ts
        │   └── transaction.service.test.ts
        └── integration/
            ├── inventory.routes.test.ts
            ├── ledger.routes.test.ts
            └── auth.routes.test.ts
```

---

## 3. Relational Database Schema

### 3.1 Entity-Relationship Overview

```
users ──< user_roles >── roles
users ──< inventory_items (created_by)
categories ──< inventory_items
suppliers ──< inventory_items

transactions ──< transaction_lines >── inventory_items
transactions ──< ledger_entries

accounts ──< ledger_entries (debit_account_id, credit_account_id)
```

### 3.2 Full DDL (PostgreSQL 16)

```sql
-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_status    AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE txn_type       AS ENUM ('sale', 'purchase', 'return_sale', 'return_purchase',
                                    'adjustment_in', 'adjustment_out', 'opening_stock');
CREATE TYPE txn_status     AS ENUM ('draft', 'confirmed', 'cancelled', 'void');
CREATE TYPE entry_type     AS ENUM ('debit', 'credit');
CREATE TYPE account_type   AS ENUM ('asset', 'liability', 'equity', 'revenue', 'expense');
CREATE TYPE item_status    AS ENUM ('active', 'discontinued', 'pending');
CREATE TYPE uom_type       AS ENUM ('unit', 'dozen', 'ream', 'box', 'kg', 'litre', 'pack');

-- ============================================================
-- TABLE: roles
-- ============================================================
CREATE TABLE roles (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(50) NOT NULL UNIQUE,           -- owner|manager|cashier|auditor
    permissions JSONB       NOT NULL DEFAULT '{}',     -- {"inventory:write": true, ...}
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: users
-- ============================================================
CREATE TABLE users (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    username      VARCHAR(50)   NOT NULL UNIQUE,
    email         VARCHAR(255)  NOT NULL UNIQUE,
    password_hash VARCHAR(255)  NOT NULL,
    full_name     VARCHAR(150)  NOT NULL,
    phone         VARCHAR(20),
    status        user_status   NOT NULL DEFAULT 'active',
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    deleted_at    TIMESTAMPTZ                          -- soft delete
);

CREATE INDEX idx_users_email        ON users(email)        WHERE deleted_at IS NULL;
CREATE INDEX idx_users_username     ON users(username)     WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status       ON users(status)       WHERE deleted_at IS NULL;

-- ============================================================
-- TABLE: user_roles  (junction — a user can hold multiple roles)
-- ============================================================
CREATE TABLE user_roles (
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id     UUID        NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    assigned_by UUID        REFERENCES users(id),
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);

-- ============================================================
-- TABLE: categories
-- ============================================================
CREATE TABLE categories (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(100) NOT NULL UNIQUE,
    parent_id   UUID        REFERENCES categories(id),   -- self-referential for sub-cats
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at  TIMESTAMPTZ
);

CREATE INDEX idx_categories_parent ON categories(parent_id) WHERE deleted_at IS NULL;

-- ============================================================
-- TABLE: suppliers
-- ============================================================
CREATE TABLE suppliers (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(200)  NOT NULL,
    contact_name  VARCHAR(150),
    email         VARCHAR(255),
    phone         VARCHAR(20),
    address       TEXT,
    tax_number    VARCHAR(50),
    opening_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    current_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    created_by    UUID          REFERENCES users(id),
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    deleted_at    TIMESTAMPTZ
);

CREATE INDEX idx_suppliers_name ON suppliers(name) WHERE deleted_at IS NULL;

-- ============================================================
-- TABLE: inventory_items
-- ============================================================
CREATE TABLE inventory_items (
    id                UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku               VARCHAR(100)   NOT NULL UNIQUE,
    barcode           VARCHAR(100)   UNIQUE,
    name              VARCHAR(250)   NOT NULL,
    description       TEXT,
    category_id       UUID           REFERENCES categories(id),
    supplier_id       UUID           REFERENCES suppliers(id),
    uom               uom_type       NOT NULL DEFAULT 'unit',
    cost_price        NUMERIC(12,4)  NOT NULL DEFAULT 0.0000,
    selling_price     NUMERIC(12,4)  NOT NULL DEFAULT 0.0000,
    quantity_on_hand  NUMERIC(12,3)  NOT NULL DEFAULT 0.000,  -- supports fractional (kg)
    reorder_level     NUMERIC(12,3)  NOT NULL DEFAULT 0.000,
    reorder_quantity  NUMERIC(12,3)  NOT NULL DEFAULT 0.000,
    max_stock_level   NUMERIC(12,3),
    status            item_status    NOT NULL DEFAULT 'active',
    tax_rate          NUMERIC(5,2)   NOT NULL DEFAULT 0.00,   -- percentage e.g. 17.00
    image_url         VARCHAR(500),
    location_code     VARCHAR(50),                            -- shelf/bin code
    version           INTEGER        NOT NULL DEFAULT 0,      -- optimistic lock
    created_by        UUID           NOT NULL REFERENCES users(id),
    updated_by        UUID           REFERENCES users(id),
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    deleted_at        TIMESTAMPTZ
);

-- Performance indexes for inventory_items
CREATE INDEX idx_inv_items_sku          ON inventory_items(sku)         WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_items_barcode      ON inventory_items(barcode)     WHERE deleted_at IS NULL AND barcode IS NOT NULL;
CREATE INDEX idx_inv_items_category     ON inventory_items(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_items_supplier     ON inventory_items(supplier_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_items_status       ON inventory_items(status)      WHERE deleted_at IS NULL;
CREATE INDEX idx_inv_items_reorder      ON inventory_items(quantity_on_hand, reorder_level)
                                        WHERE deleted_at IS NULL AND status = 'active';
CREATE INDEX idx_inv_items_name_trgm    ON inventory_items USING gin(name gin_trgm_ops)
                                        WHERE deleted_at IS NULL;  -- requires pg_trgm extension
CREATE INDEX idx_inv_items_low_stock    ON inventory_items(quantity_on_hand)
                                        WHERE deleted_at IS NULL
                                          AND status = 'active'
                                          AND quantity_on_hand <= reorder_level;

-- ============================================================
-- TABLE: transactions  (header)
-- ============================================================
CREATE TABLE transactions (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    txn_number      VARCHAR(30)   NOT NULL UNIQUE,   -- BKS-SALE-202600001
    txn_type        txn_type      NOT NULL,
    txn_status      txn_status    NOT NULL DEFAULT 'draft',
    txn_date        DATE          NOT NULL DEFAULT CURRENT_DATE,
    reference_no    VARCHAR(100),                    -- PO/Invoice number from supplier
    party_id        UUID,                            -- supplier_id or customer_id
    party_type      VARCHAR(20),                     -- 'supplier' | 'customer'
    subtotal        NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    total_amount    NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    paid_amount     NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    notes           TEXT,
    created_by      UUID          NOT NULL REFERENCES users(id),
    confirmed_by    UUID          REFERENCES users(id),
    confirmed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ,

    CONSTRAINT chk_txn_amounts
        CHECK (subtotal >= 0 AND tax_amount >= 0
               AND discount_amount >= 0 AND total_amount >= 0)
);

CREATE INDEX idx_txn_number      ON transactions(txn_number);
CREATE INDEX idx_txn_type_date   ON transactions(txn_type, txn_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_txn_status      ON transactions(txn_status)              WHERE deleted_at IS NULL;
CREATE INDEX idx_txn_party       ON transactions(party_id, party_type)    WHERE deleted_at IS NULL;
CREATE INDEX idx_txn_date_range  ON transactions(txn_date DESC)           WHERE deleted_at IS NULL;
CREATE INDEX idx_txn_created_by  ON transactions(created_by)              WHERE deleted_at IS NULL;

-- ============================================================
-- TABLE: transaction_lines  (detail rows — one per item)
-- ============================================================
CREATE TABLE transaction_lines (
    id              UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id  UUID           NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    inventory_item_id UUID         NOT NULL REFERENCES inventory_items(id),
    quantity        NUMERIC(12,3)  NOT NULL,
    unit_price      NUMERIC(12,4)  NOT NULL,
    tax_rate        NUMERIC(5,2)   NOT NULL DEFAULT 0.00,
    tax_amount      NUMERIC(12,2)  NOT NULL DEFAULT 0.00,
    discount_pct    NUMERIC(5,2)   NOT NULL DEFAULT 0.00,
    discount_amount NUMERIC(12,2)  NOT NULL DEFAULT 0.00,
    line_total      NUMERIC(14,2)  NOT NULL,
    cost_price_at_txn NUMERIC(12,4) NOT NULL,           -- snapshot of cost at time of txn
    notes           TEXT,

    CONSTRAINT chk_line_qty   CHECK (quantity  > 0),
    CONSTRAINT chk_line_price CHECK (unit_price >= 0)
);

CREATE INDEX idx_txn_lines_txn  ON transaction_lines(transaction_id);
CREATE INDEX idx_txn_lines_item ON transaction_lines(inventory_item_id);

-- ============================================================
-- TABLE: accounts  (Chart of Accounts for double-entry)
-- ============================================================
CREATE TABLE accounts (
    id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_code    VARCHAR(20)   NOT NULL UNIQUE,   -- e.g. 1100, 4000, 5000
    name            VARCHAR(150)  NOT NULL,
    account_type    account_type  NOT NULL,
    parent_id       UUID          REFERENCES accounts(id),
    is_system       BOOLEAN       NOT NULL DEFAULT false,  -- system accounts can't be deleted
    opening_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    current_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    description     TEXT,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_accounts_code   ON accounts(account_code) WHERE deleted_at IS NULL;
CREATE INDEX idx_accounts_type   ON accounts(account_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_accounts_parent ON accounts(parent_id)    WHERE deleted_at IS NULL;

-- ============================================================
-- TABLE: ledger_entries  (APPEND-ONLY — immutable after insert)
-- ============================================================
CREATE TABLE ledger_entries (
    id                   UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id       UUID           NOT NULL REFERENCES transactions(id),
    entry_date           DATE           NOT NULL DEFAULT CURRENT_DATE,
    debit_account_id     UUID           NOT NULL REFERENCES accounts(id),
    credit_account_id    UUID           NOT NULL REFERENCES accounts(id),
    amount               NUMERIC(15,2)  NOT NULL,
    description          VARCHAR(500)   NOT NULL,
    reference            VARCHAR(100),
    is_reversal          BOOLEAN        NOT NULL DEFAULT false,
    reversal_of          UUID           REFERENCES ledger_entries(id),
    created_by           UUID           NOT NULL REFERENCES users(id),
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_ledger_amount          CHECK (amount > 0),
    CONSTRAINT chk_ledger_diff_accounts   CHECK (debit_account_id <> credit_account_id),
    CONSTRAINT chk_ledger_reversal        CHECK (
        (is_reversal = false AND reversal_of IS NULL) OR
        (is_reversal = true  AND reversal_of IS NOT NULL)
    )
    -- NOTE: No UPDATE or DELETE triggers; this table is APPEND-ONLY
);

CREATE INDEX idx_ledger_transaction   ON ledger_entries(transaction_id);
CREATE INDEX idx_ledger_debit_acct    ON ledger_entries(debit_account_id,  entry_date DESC);
CREATE INDEX idx_ledger_credit_acct   ON ledger_entries(credit_account_id, entry_date DESC);
CREATE INDEX idx_ledger_date          ON ledger_entries(entry_date DESC);
CREATE INDEX idx_ledger_created_by    ON ledger_entries(created_by);

-- ============================================================
-- TRIGGER: Prevent UPDATE/DELETE on ledger_entries
-- ============================================================
CREATE OR REPLACE FUNCTION fn_ledger_immutable()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION
        'ledger_entries is append-only. Reverse the entry instead. (id: %)', OLD.id
    USING ERRCODE = 'restrict_violation';
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_ledger_no_update
    BEFORE UPDATE ON ledger_entries
    FOR EACH ROW EXECUTE FUNCTION fn_ledger_immutable();

CREATE TRIGGER trg_ledger_no_delete
    BEFORE DELETE ON ledger_entries
    FOR EACH ROW EXECUTE FUNCTION fn_ledger_immutable();

-- ============================================================
-- TRIGGER: Auto-update account balances on ledger insert
-- ============================================================
CREATE OR REPLACE FUNCTION fn_update_account_balance()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    -- Debit increases asset/expense accounts; decreases liability/equity/revenue
    UPDATE accounts
    SET    current_balance = current_balance +
           CASE account_type
               WHEN 'asset'   THEN  NEW.amount
               WHEN 'expense' THEN  NEW.amount
               ELSE                -NEW.amount
           END,
           updated_at = NOW()
    WHERE id = NEW.debit_account_id;

    -- Credit increases liability/equity/revenue; decreases asset/expense accounts
    UPDATE accounts
    SET    current_balance = current_balance +
           CASE account_type
               WHEN 'asset'   THEN -NEW.amount
               WHEN 'expense' THEN -NEW.amount
               ELSE                 NEW.amount
           END,
           updated_at = NOW()
    WHERE id = NEW.credit_account_id;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_ledger_update_balances
    AFTER INSERT ON ledger_entries
    FOR EACH ROW EXECUTE FUNCTION fn_update_account_balance();
```

---

## 4. Sequelize Model Configuration (Optimized)

### 4.1 Database Configuration (`server/src/config/database.ts`)

```typescript
import { Sequelize, Options } from 'sequelize';
import { env } from './env';

const sequelizeOptions: Options = {
  dialect:  'postgres',
  host:     env.DB_HOST,
  port:     env.DB_PORT,
  database: env.DB_NAME,
  username: env.DB_USER,
  password: env.DB_PASSWORD,
  ssl: env.NODE_ENV === 'production',

  // ── Connection Pool ──────────────────────────────────────────
  pool: {
    max:     20,           // max connections (tune to pg max_connections - 5)
    min:     5,            // idle connections kept alive
    acquire: 30_000,       // ms before "unable to acquire connection" error
    idle:    10_000,       // ms before idle connection is released
  },

  // ── Performance ───────────────────────────────────────────────
  logging:         env.NODE_ENV === 'development' ? console.log : false,
  benchmark:       env.NODE_ENV === 'development',
  define: {
    underscored:   true,   // JS camelCase → DB snake_case automatically
    paranoid:      true,   // adds deleted_at; never hard-deletes
    timestamps:    true,
    createdAt:     'created_at',
    updatedAt:     'updated_at',
    deletedAt:     'deleted_at',
  },

  // ── Timezone: store everything in UTC ─────────────────────────
  timezone: '+00:00',

  dialectOptions: {
    ssl: env.NODE_ENV === 'production'
      ? { require: true, rejectUnauthorized: false }
      : false,
    // Statement timeout prevents runaway queries
    statement_timeout:       30_000,
    idle_in_transaction_session_timeout: 60_000,
  },
};

export const sequelize = new Sequelize(sequelizeOptions);

export async function testDatabaseConnection(): Promise<void> {
  await sequelize.authenticate();
  console.info('✅ PostgreSQL connection established.');
}
```

### 4.2 InventoryItem Model (`server/src/models/InventoryItem.model.ts`)

```typescript
import {
  Model, DataTypes, CreationOptional, ForeignKey,
  InferAttributes, InferCreationAttributes, NonAttribute,
} from 'sequelize';
import { sequelize } from '../config/database';
import type { User }     from './User.model';
import type { Category } from './Category.model';
import type { Supplier } from './Supplier.model';

export type UomType    = 'unit'|'dozen'|'ream'|'box'|'kg'|'litre'|'pack';
export type ItemStatus = 'active'|'discontinued'|'pending';

export class InventoryItem extends Model<
  InferAttributes<InventoryItem>,
  InferCreationAttributes<InventoryItem>
> {
  declare id:               CreationOptional<string>;
  declare sku:              string;
  declare barcode:          CreationOptional<string | null>;
  declare name:             string;
  declare description:      CreationOptional<string | null>;
  declare categoryId:       ForeignKey<string | null>;
  declare supplierId:       ForeignKey<string | null>;
  declare uom:              CreationOptional<UomType>;
  declare costPrice:        number;
  declare sellingPrice:     number;
  declare quantityOnHand:   CreationOptional<number>;
  declare reorderLevel:     CreationOptional<number>;
  declare reorderQuantity:  CreationOptional<number>;
  declare maxStockLevel:    CreationOptional<number | null>;
  declare status:           CreationOptional<ItemStatus>;
  declare taxRate:          CreationOptional<number>;
  declare imageUrl:         CreationOptional<string | null>;
  declare locationCode:     CreationOptional<string | null>;
  declare version:          CreationOptional<number>;   // optimistic lock
  declare createdBy:        ForeignKey<string>;
  declare updatedBy:        ForeignKey<string | null>;
  declare createdAt:        CreationOptional<Date>;
  declare updatedAt:        CreationOptional<Date>;
  declare deletedAt:        CreationOptional<Date | null>;

  // ── Virtual associations ────────────────────────────────────
  declare category?: NonAttribute<Category>;
  declare supplier?: NonAttribute<Supplier>;
  declare creator?:  NonAttribute<User>;

  // ── Instance helper ─────────────────────────────────────────
  get isLowStock(): NonAttribute<boolean> {
    return this.quantityOnHand <= this.reorderLevel;
  }
}

InventoryItem.init(
  {
    id: {
      type:          DataTypes.UUID,
      defaultValue:  DataTypes.UUIDV4,
      primaryKey:    true,
    },
    sku: {
      type:          DataTypes.STRING(100),
      allowNull:     false,
      unique:        true,
    },
    barcode: {
      type:          DataTypes.STRING(100),
      allowNull:     true,
      unique:        'barcode_unique',
    },
    name: {
      type:          DataTypes.STRING(250),
      allowNull:     false,
    },
    description: {
      type:          DataTypes.TEXT,
      allowNull:     true,
    },
    categoryId: {
      type:          DataTypes.UUID,
      allowNull:     true,
      field:         'category_id',
    },
    supplierId: {
      type:          DataTypes.UUID,
      allowNull:     true,
      field:         'supplier_id',
    },
    uom: {
      type:          DataTypes.ENUM('unit','dozen','ream','box','kg','litre','pack'),
      defaultValue:  'unit',
    },
    costPrice: {
      type:          DataTypes.DECIMAL(12, 4),
      allowNull:     false,
      defaultValue:  0,
      field:         'cost_price',
      validate:      { min: 0 },
    },
    sellingPrice: {
      type:          DataTypes.DECIMAL(12, 4),
      allowNull:     false,
      defaultValue:  0,
      field:         'selling_price',
      validate:      { min: 0 },
    },
    quantityOnHand: {
      type:          DataTypes.DECIMAL(12, 3),
      allowNull:     false,
      defaultValue:  0,
      field:         'quantity_on_hand',
    },
    reorderLevel: {
      type:          DataTypes.DECIMAL(12, 3),
      allowNull:     false,
      defaultValue:  0,
      field:         'reorder_level',
    },
    reorderQuantity: {
      type:          DataTypes.DECIMAL(12, 3),
      allowNull:     false,
      defaultValue:  0,
      field:         'reorder_quantity',
    },
    maxStockLevel: {
      type:          DataTypes.DECIMAL(12, 3),
      allowNull:     true,
      field:         'max_stock_level',
    },
    status: {
      type:          DataTypes.ENUM('active','discontinued','pending'),
      defaultValue:  'active',
    },
    taxRate: {
      type:          DataTypes.DECIMAL(5, 2),
      allowNull:     false,
      defaultValue:  0,
      field:         'tax_rate',
    },
    imageUrl:      { type: DataTypes.STRING(500), allowNull: true, field: 'image_url' },
    locationCode:  { type: DataTypes.STRING(50),  allowNull: true, field: 'location_code' },
    version: {
      type:          DataTypes.INTEGER,
      defaultValue:  0,
    },
    createdBy: {
      type:          DataTypes.UUID,
      allowNull:     false,
      field:         'created_by',
    },
    updatedBy: {
      type:          DataTypes.UUID,
      allowNull:     true,
      field:         'updated_by',
    },
    createdAt:     { type: DataTypes.DATE, field: 'created_at' },
    updatedAt:     { type: DataTypes.DATE, field: 'updated_at' },
    deletedAt:     { type: DataTypes.DATE, field: 'deleted_at' },
  },
  {
    sequelize,
    tableName:   'inventory_items',
    modelName:   'InventoryItem',
    paranoid:    true,
    timestamps:  true,

    // ── Optimistic locking via version column ─────────────────
    version: true,

    indexes: [
      { unique: true,   fields: ['sku'] },
      { unique: true,   fields: ['barcode'],
        where: { barcode: { [Symbol.for('ne')]: null } } },
      { fields: ['category_id'] },
      { fields: ['supplier_id'] },
      { fields: ['status'] },
      { fields: ['quantity_on_hand', 'reorder_level'] },
      { name: 'idx_inv_items_low_stock',
        fields: ['quantity_on_hand'],
        where:  { status: 'active' } },
    ],

    // ── Scopes for common query patterns ─────────────────────
    scopes: {
      active:   { where: { status: 'active' } },
      lowStock: {
        where: sequelize.literal(
          '"quantity_on_hand" <= "reorder_level" AND "status" = \'active\''
        ),
      },
      withCategory: { include: [{ association: 'category' }] },
      withSupplier: { include: [{ association: 'supplier' }] },
    },
  }
);
```

### 4.3 LedgerEntry Model (`server/src/models/LedgerEntry.model.ts`)

```typescript
import {
  Model, DataTypes, CreationOptional, ForeignKey,
  InferAttributes, InferCreationAttributes,
} from 'sequelize';
import { sequelize } from '../config/database';

export class LedgerEntry extends Model<
  InferAttributes<LedgerEntry>,
  InferCreationAttributes<LedgerEntry>
> {
  declare id:              CreationOptional<string>;
  declare transactionId:   ForeignKey<string>;
  declare entryDate:       Date;
  declare debitAccountId:  ForeignKey<string>;
  declare creditAccountId: ForeignKey<string>;
  declare amount:          number;
  declare description:     string;
  declare reference:       CreationOptional<string | null>;
  declare isReversal:      CreationOptional<boolean>;
  declare reversalOf:      CreationOptional<string | null>;
  declare createdBy:       ForeignKey<string>;
  declare createdAt:       CreationOptional<Date>;
  // ── NO updatedAt / deletedAt — this model is append-only ──
}

LedgerEntry.init(
  {
    id:             { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    transactionId:  { type: DataTypes.UUID,  allowNull: false, field: 'transaction_id' },
    entryDate:      { type: DataTypes.DATEONLY, allowNull: false, field: 'entry_date' },
    debitAccountId: { type: DataTypes.UUID,  allowNull: false, field: 'debit_account_id' },
    creditAccountId:{ type: DataTypes.UUID,  allowNull: false, field: 'credit_account_id' },
    amount: {
      type:         DataTypes.DECIMAL(15, 2),
      allowNull:    false,
      validate:     { min: 0.01 },
    },
    description:    { type: DataTypes.STRING(500), allowNull: false },
    reference:      { type: DataTypes.STRING(100), allowNull: true },
    isReversal:     { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_reversal' },
    reversalOf:     { type: DataTypes.UUID,    allowNull: true,    field: 'reversal_of' },
    createdBy:      { type: DataTypes.UUID,    allowNull: false,   field: 'created_by' },
    createdAt:      { type: DataTypes.DATE,    field: 'created_at' },
  },
  {
    sequelize,
    tableName:  'ledger_entries',
    modelName:  'LedgerEntry',
    paranoid:   false,   // append-only: no soft-delete column
    timestamps: true,
    updatedAt:  false,   // no updatedAt — entries are immutable

    indexes: [
      { fields: ['transaction_id'] },
      { fields: ['debit_account_id',  'entry_date'] },
      { fields: ['credit_account_id', 'entry_date'] },
      { fields: ['entry_date'] },
    ],

    hooks: {
      // Belt-and-suspenders: Sequelize-level guard (DB trigger is primary defense)
      beforeUpdate: () => {
        throw new Error('LedgerEntry is append-only. Create a reversal entry instead.');
      },
      beforeDestroy: () => {
        throw new Error('LedgerEntry is append-only and cannot be deleted.');
      },
    },
  }
);
```

### 4.4 Transaction Model (`server/src/models/Transaction.model.ts`)

```typescript
import {
  Model, DataTypes, CreationOptional, ForeignKey,
  InferAttributes, InferCreationAttributes, HasManyGetAssociationsMixin,
} from 'sequelize';
import { sequelize }      from '../config/database';
import type { TransactionLine } from './TransactionLine.model';

export type TxnType   = 'sale'|'purchase'|'return_sale'|'return_purchase'|'adjustment_in'|'adjustment_out'|'opening_stock';
export type TxnStatus = 'draft'|'confirmed'|'cancelled'|'void';

export class Transaction extends Model<
  InferAttributes<Transaction>,
  InferCreationAttributes<Transaction>
> {
  declare id:             CreationOptional<string>;
  declare txnNumber:      string;
  declare txnType:        TxnType;
  declare txnStatus:      CreationOptional<TxnStatus>;
  declare txnDate:        Date;
  declare referenceNo:    CreationOptional<string | null>;
  declare partyId:        CreationOptional<string | null>;
  declare partyType:      CreationOptional<'supplier' | 'customer' | null>;
  declare subtotal:       CreationOptional<number>;
  declare taxAmount:      CreationOptional<number>;
  declare discountAmount: CreationOptional<number>;
  declare totalAmount:    number;
  declare paidAmount:     CreationOptional<number>;
  declare notes:          CreationOptional<string | null>;
  declare createdBy:      ForeignKey<string>;
  declare confirmedBy:    ForeignKey<string | null>;
  declare confirmedAt:    CreationOptional<Date | null>;
  declare createdAt:      CreationOptional<Date>;
  declare updatedAt:      CreationOptional<Date>;
  declare deletedAt:      CreationOptional<Date | null>;

  declare getLines: HasManyGetAssociationsMixin<TransactionLine>;
}

Transaction.init(
  {
    id:             { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    txnNumber:      { type: DataTypes.STRING(30), allowNull: false, unique: true, field: 'txn_number' },
    txnType:        { type: DataTypes.ENUM('sale','purchase','return_sale','return_purchase','adjustment_in','adjustment_out','opening_stock'), allowNull: false, field: 'txn_type' },
    txnStatus:      { type: DataTypes.ENUM('draft','confirmed','cancelled','void'), defaultValue: 'draft', field: 'txn_status' },
    txnDate:        { type: DataTypes.DATEONLY, allowNull: false, field: 'txn_date' },
    referenceNo:    { type: DataTypes.STRING(100), allowNull: true, field: 'reference_no' },
    partyId:        { type: DataTypes.UUID, allowNull: true, field: 'party_id' },
    partyType:      { type: DataTypes.STRING(20), allowNull: true, field: 'party_type' },
    subtotal:       { type: DataTypes.DECIMAL(15,2), defaultValue: 0, field: 'subtotal' },
    taxAmount:      { type: DataTypes.DECIMAL(15,2), defaultValue: 0, field: 'tax_amount' },
    discountAmount: { type: DataTypes.DECIMAL(15,2), defaultValue: 0, field: 'discount_amount' },
    totalAmount:    { type: DataTypes.DECIMAL(15,2), allowNull: false, field: 'total_amount' },
    paidAmount:     { type: DataTypes.DECIMAL(15,2), defaultValue: 0, field: 'paid_amount' },
    notes:          { type: DataTypes.TEXT, allowNull: true },
    createdBy:      { type: DataTypes.UUID, allowNull: false, field: 'created_by' },
    confirmedBy:    { type: DataTypes.UUID, allowNull: true, field: 'confirmed_by' },
    confirmedAt:    { type: DataTypes.DATE, allowNull: true, field: 'confirmed_at' },
    createdAt:      { type: DataTypes.DATE, field: 'created_at' },
    updatedAt:      { type: DataTypes.DATE, field: 'updated_at' },
    deletedAt:      { type: DataTypes.DATE, field: 'deleted_at' },
  },
  {
    sequelize,
    tableName:  'transactions',
    modelName:  'Transaction',
    paranoid:   true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['txn_number'] },
      { fields: ['txn_type', 'txn_date'] },
      { fields: ['txn_status'] },
      { fields: ['party_id', 'party_type'] },
    ],
  }
);
```

---

## 5. Zod Validation Schemas

### 5.1 Inventory Schemas (`server/src/schemas/inventory.schema.ts`)

```typescript
import { z } from 'zod';

const UuidSchema = z.string().uuid('Invalid UUID format');

// ── Create Item ──────────────────────────────────────────────────
export const CreateInventoryItemSchema = z.object({
  sku:             z.string().min(1).max(100).regex(/^[A-Z0-9-_]+$/i, 'SKU: alphanumeric, hyphens, underscores only'),
  barcode:         z.string().max(100).optional().nullable(),
  name:            z.string().min(2).max(250),
  description:     z.string().max(2000).optional().nullable(),
  categoryId:      UuidSchema.optional().nullable(),
  supplierId:      UuidSchema.optional().nullable(),
  uom:             z.enum(['unit','dozen','ream','box','kg','litre','pack']).default('unit'),
  costPrice:       z.number().nonnegative().multipleOf(0.0001),
  sellingPrice:    z.number().nonnegative().multipleOf(0.0001),
  quantityOnHand:  z.number().nonnegative().default(0),
  reorderLevel:    z.number().nonnegative().default(0),
  reorderQuantity: z.number().nonnegative().default(0),
  maxStockLevel:   z.number().positive().optional().nullable(),
  taxRate:         z.number().min(0).max(100).default(0),
  imageUrl:        z.string().url().optional().nullable(),
  locationCode:    z.string().max(50).optional().nullable(),
  status:          z.enum(['active','discontinued','pending']).default('active'),
}).refine(
  (d) => d.sellingPrice >= d.costPrice,
  { message: 'Selling price must be ≥ cost price', path: ['sellingPrice'] }
);

export type CreateInventoryItemDto = z.infer<typeof CreateInventoryItemSchema>;

// ── Update Item (all fields optional, partial) ───────────────────
export const UpdateInventoryItemSchema = CreateInventoryItemSchema
  .partial()
  .omit({ sku: true });          // SKU is immutable after creation

// ── Stock Adjustment ─────────────────────────────────────────────
export const StockAdjustmentSchema = z.object({
  itemId:     UuidSchema,
  adjustment: z.number().refine((n) => n !== 0, 'Adjustment cannot be zero'),
  reason:     z.string().min(3).max(500),
  reference:  z.string().max(100).optional(),
});

// ── Inventory List Query ─────────────────────────────────────────
export const InventoryListQuerySchema = z.object({
  page:       z.coerce.number().int().positive().default(1),
  limit:      z.coerce.number().int().min(1).max(200).default(50),
  search:     z.string().max(100).optional(),
  categoryId: UuidSchema.optional(),
  supplierId: UuidSchema.optional(),
  status:     z.enum(['active','discontinued','pending']).optional(),
  lowStock:   z.enum(['true','false']).optional(),
  sortBy:     z.enum(['name','sku','quantityOnHand','createdAt','sellingPrice']).default('name'),
  sortOrder:  z.enum(['asc','desc']).default('asc'),
});
```

### 5.2 Transaction Schemas (`server/src/schemas/transaction.schema.ts`)

```typescript
import { z } from 'zod';

const UuidSchema = z.string().uuid();

export const TransactionLineSchema = z.object({
  inventoryItemId: UuidSchema,
  quantity:        z.number().positive().multipleOf(0.001),
  unitPrice:       z.number().nonnegative().multipleOf(0.0001),
  discountPct:     z.number().min(0).max(100).default(0),
  notes:           z.string().max(500).optional(),
});

export const CreateTransactionSchema = z.object({
  txnType:     z.enum(['sale','purchase','return_sale','return_purchase','adjustment_in','adjustment_out','opening_stock']),
  txnDate:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  referenceNo: z.string().max(100).optional(),
  partyId:     UuidSchema.optional().nullable(),
  partyType:   z.enum(['supplier','customer']).optional().nullable(),
  paidAmount:  z.number().nonnegative().default(0),
  notes:       z.string().max(2000).optional(),
  lines:       z.array(TransactionLineSchema).min(1, 'At least one line item required'),
});

export type CreateTransactionDto = z.infer<typeof CreateTransactionSchema>;

export const ConfirmTransactionSchema = z.object({
  transactionId: UuidSchema,
});
```

### 5.3 Environment Schema (`server/src/config/env.ts`)

```typescript
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV:         z.enum(['development','test','production']),
  PORT:             z.coerce.number().int().positive().default(4000),
  DB_HOST:          z.string().min(1),
  DB_PORT:          z.coerce.number().int().positive().default(5432),
  DB_NAME:          z.string().min(1),
  DB_USER:          z.string().min(1),
  DB_PASSWORD:      z.string().min(1),
  JWT_SECRET:       z.string().min(32, 'JWT_SECRET must be ≥ 32 characters'),
  JWT_EXPIRES_IN:   z.string().default('8h'),
  BCRYPT_ROUNDS:    z.coerce.number().int().min(10).max(14).default(12),
  LOG_LEVEL:        z.enum(['fatal','error','warn','info','debug','trace']).default('info'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX:   z.coerce.number().default(200),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
```

---

## 6. REST API Endpoint Specification

### 6.1 Base URL Convention
```
https://api.bookkeepingshop.com/api/v1
```
All responses follow:
```json
{
  "success": true,
  "data":    { ... },
  "meta":    { "page": 1, "limit": 50, "total": 230 },
  "message": "Items retrieved"
}
```
Errors:
```json
{
  "success": false,
  "error":   { "code": "ITEM_NOT_FOUND", "message": "...", "details": [] }
}
```

---

### 6.2 Authentication Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/login` | ❌ | Login — returns JWT access token |
| `POST` | `/auth/refresh` | ❌ | Refresh access token via refresh cookie |
| `POST` | `/auth/logout` | ✅ | Invalidate refresh token |
| `GET`  | `/auth/me` | ✅ | Current user profile + roles |
| `POST` | `/auth/change-password` | ✅ | Change own password |

**`POST /auth/login`**
```
Body: { "username": "admin", "password": "secret123" }

Response 200:
{
  "accessToken":  "eyJ...",
  "expiresIn":    28800,
  "user": { "id": "uuid", "username": "admin", "roles": ["owner"] }
}
```

---

### 6.3 Inventory Management Endpoints

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET`    | `/inventory/items`                   | all          | List items (paginated, filterable) |
| `GET`    | `/inventory/items/:id`               | all          | Get single item with full details |
| `GET`    | `/inventory/items/:id/history`       | all          | Stock movement history for an item |
| `POST`   | `/inventory/items`                   | owner,manager| Create new inventory item |
| `PUT`    | `/inventory/items/:id`               | owner,manager| Full item update |
| `PATCH`  | `/inventory/items/:id`               | owner,manager| Partial item update |
| `DELETE` | `/inventory/items/:id`               | owner        | Soft-delete item |
| `GET`    | `/inventory/items/low-stock`         | all          | Items at/below reorder level |
| `POST`   | `/inventory/items/:id/adjust-stock`  | owner,manager| Manual stock adjustment |
| `GET`    | `/inventory/categories`              | all          | List all categories |
| `POST`   | `/inventory/categories`              | owner,manager| Create category |
| `GET`    | `/inventory/suppliers`               | all          | List suppliers |
| `POST`   | `/inventory/suppliers`               | owner,manager| Create supplier |
| `GET`    | `/inventory/dashboard-stats`         | all          | Total items, total value, low stock count |

**`GET /inventory/items` — Query Parameters**
```
?page=1&limit=50&search=notebook&categoryId=uuid&supplierId=uuid
&status=active&lowStock=true&sortBy=name&sortOrder=asc
```

**`POST /inventory/items` — Request Body**
```json
{
  "sku":            "NB-A4-80GSM",
  "name":           "A4 80gsm Notebook",
  "categoryId":     "uuid-cat",
  "supplierId":     "uuid-sup",
  "uom":            "unit",
  "costPrice":      45.00,
  "sellingPrice":   75.00,
  "quantityOnHand": 200,
  "reorderLevel":   50,
  "reorderQuantity":100,
  "taxRate":        17.00,
  "locationCode":   "B-12-C"
}
```

**`POST /inventory/items/:id/adjust-stock` — Request Body**
```json
{
  "adjustment": -15,
  "reason":     "Damaged stock write-off",
  "reference":  "DAMAGE-2026-0045"
}
```
Response includes the updated `quantityOnHand` and creates a corresponding ledger entry.

---

### 6.4 Transaction Endpoints

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET`    | `/transactions`             | all             | List transactions (paginated) |
| `GET`    | `/transactions/:id`         | all             | Transaction with lines |
| `POST`   | `/transactions`             | owner,manager,cashier | Create draft transaction |
| `POST`   | `/transactions/:id/confirm` | owner,manager   | Confirm — commits stock & ledger |
| `POST`   | `/transactions/:id/cancel`  | owner,manager   | Cancel draft |
| `POST`   | `/transactions/:id/void`    | owner           | Void confirmed transaction (creates reversal) |
| `GET`    | `/transactions/:id/ledger`  | owner,manager,auditor | Ledger entries for transaction |

---

### 6.5 Ledger Endpoints

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET` | `/ledger/entries`              | owner,manager,auditor | All ledger entries (paginated) |
| `GET` | `/ledger/entries/:id`          | owner,manager,auditor | Single entry |
| `GET` | `/ledger/accounts`             | owner,manager,auditor | Chart of accounts |
| `GET` | `/ledger/accounts/:id/balance` | owner,manager,auditor | Current balance + ledger history |
| `GET` | `/ledger/trial-balance`        | owner,auditor         | Trial balance report |
| `GET` | `/ledger/profit-loss`          | owner,auditor         | P&L for date range |
| `POST`| `/ledger/journal`              | owner                 | Manual journal entry |

---

### 6.6 Report Endpoints

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET` | `/reports/inventory-valuation` | owner,manager | Stock value at cost and retail |
| `GET` | `/reports/sales-summary`       | owner,manager | Sales by period (daily/weekly/monthly) |
| `GET` | `/reports/purchase-summary`    | owner,manager | Purchases by supplier / period |
| `GET` | `/reports/stock-movement`      | all           | Item-level movement history |
| `GET` | `/reports/low-stock`           | all           | Items requiring reorder |

---

## 7. ACID-Compliant Transactional Bookkeeping

### 7.1 The Problem

A confirmed sale transaction must atomically:
1. Reduce `quantity_on_hand` on each `inventory_items` row (with optimistic lock check)
2. Insert rows into `transaction_lines`
3. Update `transactions.txn_status` to `'confirmed'`
4. Insert a `ledger_entry` (Debit: Cash/Receivable, Credit: Sales Revenue)
5. Insert a second `ledger_entry` (Debit: COGS, Credit: Inventory Asset)
6. Update supplier `current_balance` if a purchase
7. Auto-trigger account balance updates via DB trigger

If any step fails, ALL changes must roll back.

### 7.2 Transaction Service Implementation (`server/src/services/transaction.service.ts`)

```typescript
import { sequelize }       from '../config/database';
import { Transaction }     from '../models/Transaction.model';
import { TransactionLine } from '../models/TransactionLine.model';
import { InventoryItem }   from '../models/InventoryItem.model';
import { LedgerEntry }     from '../models/LedgerEntry.model';
import { ApiError }        from '../utils/ApiError';
import type { CreateTransactionDto } from '../schemas/transaction.schema';
import { SYSTEM_ACCOUNTS } from '../config/accounts.constants';  // account UUIDs from seed

export class TransactionService {

  /**
   * Confirm a draft transaction.
   *
   * Isolation level: SERIALIZABLE — strongest ACID guarantee.
   * PostgreSQL will automatically retry or error on write-write conflicts.
   * Optimistic lock (version) on inventory_items provides application-level
   * defense-in-depth against concurrent stock modifications.
   */
  async confirmTransaction(
    transactionId: string,
    confirmedBy:   string,
  ): Promise<Transaction> {

    // ── Managed transaction: Sequelize commits on resolve, rolls back on reject ──
    return sequelize.transaction(
      { isolationLevel: 'SERIALIZABLE' },
      async (t) => {

        // ─── 1. Lock the transaction row FOR UPDATE ────────────────────
        const txn = await Transaction.findByPk(transactionId, {
          lock:        t.LOCK.UPDATE,
          transaction: t,
        });

        if (!txn)                          throw ApiError.notFound('Transaction not found');
        if (txn.txnStatus !== 'draft')     throw ApiError.conflict(`Transaction is already ${txn.txnStatus}`);

        // ─── 2. Load lines ─────────────────────────────────────────────
        const lines = await TransactionLine.findAll({
          where:       { transactionId },
          transaction: t,
        });

        if (!lines.length) throw ApiError.badRequest('Transaction has no line items');

        // ─── 3. Process each line: stock update with optimistic lock ───
        let subtotal = 0;
        let totalTax = 0;
        let totalDiscount = 0;
        let cogsTotal = 0;

        const isSaleType    = ['sale','return_purchase'].includes(txn.txnType);
        const isPurchaseType = ['purchase','return_sale'].includes(txn.txnType);

        for (const line of lines) {

          // Fetch item with FOR UPDATE row lock (prevents dirty reads)
          const item = await InventoryItem.findByPk(
            line.inventoryItemId,
            { lock: t.LOCK.UPDATE, transaction: t }
          );

          if (!item) throw ApiError.notFound(`Item ${line.inventoryItemId} not found`);
          if (item.status !== 'active') {
            throw ApiError.conflict(`Item "${item.name}" is not active`);
          }

          // ── Optimistic lock check ──────────────────────────────────
          // (version mismatch means another process updated the item)
          // Sequelize handles this automatically when version: true on model.

          const qtyDelta = isSaleType
            ? -line.quantity          // deduct on sale
            : isPurchaseType
              ? +line.quantity         // add on purchase
              : (txn.txnType === 'adjustment_in' ? +line.quantity : -line.quantity);

          const newQty = Number(item.quantityOnHand) + qtyDelta;
          if (newQty < 0) {
            throw ApiError.conflict(
              `Insufficient stock for "${item.name}". Available: ${item.quantityOnHand}, Required: ${line.quantity}`
            );
          }

          // Update stock — Sequelize version: true will increment version & check
          await item.update(
            { quantityOnHand: newQty, updatedBy: confirmedBy },
            { transaction: t }
          );

          // ── Line financials ────────────────────────────────────────
          const lineSubtotal = Number(line.quantity) * Number(line.unitPrice);
          const discountAmt  = lineSubtotal * (Number(line.discountPct) / 100);
          const taxableAmt   = lineSubtotal - discountAmt;
          const taxAmt       = taxableAmt * (Number(item.taxRate) / 100);
          const lineTotal    = taxableAmt + taxAmt;

          await line.update(
            {
              discountAmount: discountAmt,
              taxAmount:      taxAmt,
              lineTotal,
              costPriceAtTxn: item.costPrice,
            },
            { transaction: t }
          );

          subtotal     += lineSubtotal;
          totalTax     += taxAmt;
          totalDiscount+= discountAmt;
          cogsTotal    += Number(item.costPrice) * Number(line.quantity);
        }

        const totalAmount = subtotal - totalDiscount + totalTax;

        // ─── 4. Update transaction header ──────────────────────────────
        await txn.update(
          {
            txnStatus:      'confirmed',
            subtotal,
            taxAmount:      totalTax,
            discountAmount: totalDiscount,
            totalAmount,
            confirmedBy,
            confirmedAt:    new Date(),
          },
          { transaction: t }
        );

        // ─── 5. Create double-entry ledger entries ──────────────────────
        await this._createLedgerEntries(txn, totalAmount, cogsTotal, confirmedBy, t);

        return txn.reload({ transaction: t });
      }
    );
  }

  /**
   * Create the standard double-entry pair for a confirmed transaction.
   *
   * SALE:
   *   Entry 1 — Dr Cash/Receivable      Cr Sales Revenue    (total_amount)
   *   Entry 2 — Dr Cost of Goods Sold   Cr Inventory Asset  (cogs_total)
   *
   * PURCHASE:
   *   Entry 1 — Dr Inventory Asset      Cr Accounts Payable (total_amount)
   */
  private async _createLedgerEntries(
    txn:        Transaction,
    totalAmount: number,
    cogsTotal:  number,
    createdBy:  string,
    t:          any,
  ): Promise<void> {
    const accts = SYSTEM_ACCOUNTS;
    const ref   = txn.txnNumber;

    if (txn.txnType === 'sale') {

      await LedgerEntry.create({
        transactionId:  txn.id,
        entryDate:      txn.txnDate,
        debitAccountId: accts.CASH_AND_BANK,       // 1100
        creditAccountId: accts.SALES_REVENUE,      // 4000
        amount:         totalAmount,
        description:    `Sale — ${ref}`,
        reference:      ref,
        createdBy,
      }, { transaction: t });

      if (cogsTotal > 0) {
        await LedgerEntry.create({
          transactionId:   txn.id,
          entryDate:       txn.txnDate,
          debitAccountId:  accts.COST_OF_GOODS_SOLD, // 5000
          creditAccountId: accts.INVENTORY_ASSET,    // 1200
          amount:          cogsTotal,
          description:     `COGS — ${ref}`,
          reference:       ref,
          createdBy,
        }, { transaction: t });
      }

    } else if (txn.txnType === 'purchase') {

      await LedgerEntry.create({
        transactionId:   txn.id,
        entryDate:       txn.txnDate,
        debitAccountId:  accts.INVENTORY_ASSET,    // 1200
        creditAccountId: accts.ACCOUNTS_PAYABLE,   // 2000
        amount:          totalAmount,
        description:     `Purchase — ${ref}`,
        reference:       ref,
        createdBy,
      }, { transaction: t });
    }
    // Additional txn types (returns, adjustments) follow same pattern...
  }

  /**
   * Void a confirmed transaction.
   * Creates a full reversal rather than mutating existing entries.
   * The original entries and stock changes are preserved in audit trail.
   */
  async voidTransaction(
    transactionId: string,
    voidedBy: string,
    reason: string,
  ): Promise<Transaction> {
    return sequelize.transaction(
      { isolationLevel: 'SERIALIZABLE' },
      async (t) => {
        const txn = await Transaction.findByPk(transactionId, {
          lock: t.LOCK.UPDATE, transaction: t,
        });

        if (!txn)                              throw ApiError.notFound('Transaction not found');
        if (txn.txnStatus !== 'confirmed')     throw ApiError.conflict('Only confirmed transactions can be voided');

        const lines = await TransactionLine.findAll({
          where: { transactionId }, transaction: t,
        });

        // ── Reverse stock changes ──
        for (const line of lines) {
          const item = await InventoryItem.findByPk(line.inventoryItemId, {
            lock: t.LOCK.UPDATE, transaction: t,
          });
          if (!item) continue;

          const isSale = ['sale','return_purchase'].includes(txn.txnType);
          const reversalDelta = isSale ? +line.quantity : -line.quantity;

          await item.update(
            { quantityOnHand: Number(item.quantityOnHand) + reversalDelta, updatedBy: voidedBy },
            { transaction: t }
          );
        }

        // ── Reverse ledger entries (append-only reversal) ──
        const originalEntries = await LedgerEntry.findAll({
          where: { transactionId }, transaction: t,
        });

        for (const entry of originalEntries) {
          await LedgerEntry.create({
            transactionId:   txn.id,
            entryDate:       new Date(),
            debitAccountId:  entry.creditAccountId,  // swap debit ↔ credit
            creditAccountId: entry.debitAccountId,
            amount:          entry.amount,
            description:     `VOID of ${entry.description} — Reason: ${reason}`,
            reference:       txn.txnNumber,
            isReversal:      true,
            reversalOf:      entry.id,
            createdBy:       voidedBy,
          }, { transaction: t });
        }

        await txn.update({ txnStatus: 'void' }, { transaction: t });
        return txn.reload({ transaction: t });
      }
    );
  }
}
```

### 7.3 ACID Properties — How Each Is Guaranteed

| Property | Mechanism |
|----------|-----------|
| **Atomicity** | `sequelize.transaction()` wraps all DB operations. Any thrown error triggers automatic `ROLLBACK`. |
| **Consistency** | DB-level `CHECK` constraints, `NOT NULL`, `UNIQUE` constraints, and Zod validation before SQL execution. |
| **Isolation** | `SERIALIZABLE` isolation level. PostgreSQL uses SSI (Serializable Snapshot Isolation) — detects and rejects write-write conflicts at commit time. |
| **Durability** | PostgreSQL WAL (Write-Ahead Logging) ensures committed transactions survive process crashes. Configured `fsync=on` in production. |
| **Optimistic Locking** | `version` column on `inventory_items` prevents concurrent stock corruption without full table lock. Sequelize auto-increments version on `update()` and retries with conflict error if version mismatch. |
| **Immutable Ledger** | `BEFORE UPDATE` / `BEFORE DELETE` PostgreSQL triggers raise exceptions. Sequelize `beforeUpdate`/`beforeDestroy` hooks provide application-level defense. |

---

## 8. Authentication & Role-Based Access Control

### 8.1 Middleware: `authenticate.ts`

```typescript
import { RequestHandler }    from 'express';
import jwt                   from 'jsonwebtoken';
import { env }               from '../config/env';
import { ApiError }          from '../utils/ApiError';
import { UserRepository }    from '../repositories/user.repository';

interface JwtPayload {
  sub:   string;   // user UUID
  roles: string[];
  iat:   number;
  exp:   number;
}

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; roles: string[] };
    }
  }
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('No token provided'));
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    // Optionally verify user still active in DB (rate-limit this check with a short cache)
    req.user = { id: payload.sub, roles: payload.roles };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired token'));
  }
};
```

### 8.2 Middleware: `authorize.ts`

```typescript
import { RequestHandler } from 'express';
import { ApiError }       from '../utils/ApiError';

/**
 * Factory: authorize('owner', 'manager')
 * Passes if the authenticated user has ANY of the specified roles.
 */
export const authorize = (...roles: string[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const hasRole = roles.some((r) => req.user!.roles.includes(r));
    if (!hasRole) {
      return next(ApiError.forbidden(`Required roles: ${roles.join(', ')}`));
    }
    next();
  };
```

### 8.3 Role Permissions Matrix

| Permission | Owner | Manager | Cashier | Auditor |
|------------|:-----:|:-------:|:-------:|:-------:|
| Create/Edit items | ✅ | ✅ | ❌ | ❌ |
| Delete items (soft) | ✅ | ❌ | ❌ | ❌ |
| Adjust stock | ✅ | ✅ | ❌ | ❌ |
| Create sale transaction | ✅ | ✅ | ✅ | ❌ |
| Confirm transactions | ✅ | ✅ | ❌ | ❌ |
| Void transactions | ✅ | ❌ | ❌ | ❌ |
| View ledger | ✅ | ✅ | ❌ | ✅ |
| Manual journal entry | ✅ | ❌ | ❌ | ❌ |
| User management | ✅ | ❌ | ❌ | ❌ |
| View reports | ✅ | ✅ | ❌ | ✅ |

---

## 9. React Frontend Architecture

### 9.1 Axios Client (`client/src/api/axiosClient.ts`)

```typescript
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export const apiClient = axios.create({
  baseURL:         import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1',
  timeout:         15_000,
  withCredentials: true,   // for refresh token HttpOnly cookie
});

// ── Request interceptor: attach Bearer token ────────────────────
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor: handle 401 → token refresh ────────────
let isRefreshing = false;
let failedQueue:  Array<{ resolve: (v:any)=>void; reject: (e:any)=>void }> = [];

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await apiClient.post('/auth/refresh');
        const newToken = data.data.accessToken;
        useAuthStore.getState().setAccessToken(newToken);
        failedQueue.forEach(({ resolve }) => resolve(newToken));
        failedQueue = [];
        return apiClient(originalRequest);
      } catch (refreshError) {
        failedQueue.forEach(({ reject }) => reject(refreshError));
        failedQueue = [];
        useAuthStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
```

### 9.2 Inventory Hook (`client/src/hooks/useInventory.ts`)

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventoryApi';
import type { InventoryListQuery, CreateInventoryItemDto } from '../types/inventory.types';

const KEYS = {
  all:      ['inventory'] as const,
  lists:    () => [...KEYS.all, 'list'] as const,
  list:     (q: InventoryListQuery) => [...KEYS.lists(), q] as const,
  detail:   (id: string) => [...KEYS.all, 'detail', id] as const,
  lowStock: () => [...KEYS.all, 'low-stock'] as const,
};

export function useInventoryItems(query: InventoryListQuery) {
  return useQuery({
    queryKey:  KEYS.list(query),
    queryFn:   () => inventoryApi.list(query),
    staleTime: 30_000,
    gcTime:    300_000,
  });
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn:  () => inventoryApi.getById(id),
    enabled:  Boolean(id),
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateInventoryItemDto) => inventoryApi.create(dto),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: KEYS.lists() });
      qc.invalidateQueries({ queryKey: KEYS.lowStock() });
    },
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: inventoryApi.adjustStock,
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: KEYS.detail(variables.itemId) });
      qc.invalidateQueries({ queryKey: KEYS.lists() });
      qc.invalidateQueries({ queryKey: KEYS.lowStock() });
    },
  });
}

export function useLowStockItems() {
  return useQuery({
    queryKey:            KEYS.lowStock(),
    queryFn:             inventoryApi.getLowStock,
    staleTime:           60_000,
    refetchInterval:     300_000,   // poll every 5 min
  });
}
```

---

## 10. Environment Configuration

### `.env.development`
```ini
NODE_ENV=development
PORT=4000

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bookkeeping_shop_dev
DB_USER=bks_dev_user
DB_PASSWORD=dev_password_change_me

# Auth
JWT_SECRET=dev_jwt_secret_must_be_at_least_32_chars_long
JWT_EXPIRES_IN=8h
BCRYPT_ROUNDS=10

# Logging
LOG_LEVEL=debug

# Rate limiting (generous in dev)
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=1000

# Frontend
VITE_API_URL=http://localhost:4000/api/v1
```

### `docker-compose.yml`
```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    container_name: bks_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB:       bookkeeping_shop_dev
      POSTGRES_USER:     bks_dev_user
      POSTGRES_PASSWORD: dev_password_change_me
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./server/src/migrations/sql:/docker-entrypoint-initdb.d
    healthcheck:
      test:     ["CMD-SHELL", "pg_isready -U bks_dev_user -d bookkeeping_shop_dev"]
      interval: 10s
      timeout:  5s
      retries:  5

  api:
    build:
      context:    ./server
      dockerfile: Dockerfile
    container_name: bks_api
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    env_file: .env.development
    ports:
      - "4000:4000"
    volumes:
      - ./server/src:/app/src:ro

  client:
    build:
      context:    ./client
      dockerfile: Dockerfile
    container_name: bks_client
    restart: unless-stopped
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: http://localhost:4000/api/v1

volumes:
  postgres_data:
```

---

## 11. Database Migration Strategy

### 11.1 Sequelize CLI Configuration (`.sequelizerc`)
```javascript
const path = require('path');
module.exports = {
  config:          path.resolve('src/config/sequelize-cli.js'),
  'models-path':   path.resolve('src/models'),
  'seeders-path':  path.resolve('src/seeders'),
  'migrations-path': path.resolve('src/migrations'),
};
```

### 11.2 Migration Execution Order
```bash
# Install Sequelize CLI
npm install --save-dev sequelize-cli

# Run all pending migrations
npx sequelize-cli db:migrate

# Run all seeders
npx sequelize-cli db:seed:all

# Rollback last batch
npx sequelize-cli db:migrate:undo

# Production migration (CI/CD)
NODE_ENV=production npx sequelize-cli db:migrate --env production
```

### 11.3 Sample Migration (`20260101000005-create-inventory-items.ts`)
```typescript
import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('inventory_items', {
    id:              { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    sku:             { type: DataTypes.STRING(100), allowNull: false, unique: true },
    name:            { type: DataTypes.STRING(250), allowNull: false },
    // ... (mirror the DDL from Section 3.2)
    version:         { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    created_by:      { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
    created_at:      { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updated_at:      { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deleted_at:      { type: DataTypes.DATE, allowNull: true },
  });

  // Composite indexes
  await queryInterface.addIndex('inventory_items', ['category_id']);
  await queryInterface.addIndex('inventory_items', ['supplier_id']);
  await queryInterface.addIndex('inventory_items', ['quantity_on_hand', 'reorder_level']);
  await queryInterface.addIndex('inventory_items', ['status']);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('inventory_items');
}
```

---

## 12. Performance Optimization Checklist

### Database Layer

- [x] **Partial indexes** on soft-deleted tables: `WHERE deleted_at IS NULL` — avoids scanning deleted rows
- [x] **Composite index** on `(txn_type, txn_date DESC)` — covers the most common reporting query pattern
- [x] **GIN index** on `inventory_items.name` with `pg_trgm` — enables fast ILIKE/full-text search
- [x] **Partial index** for low-stock alert: `WHERE quantity_on_hand <= reorder_level AND status = 'active'`
- [x] **BRIN index** consideration for `ledger_entries(entry_date)` — naturally ordered time-series data
- [x] **Connection pooling** — Sequelize pool max: 20, min: 5. PgBouncer recommended in production
- [x] **Statement timeouts** — 30s hard limit prevents runaway analytical queries from starving OLTP
- [x] **Autovacuum tuning** — `autovacuum_vacuum_scale_factor = 0.05` on `inventory_items` and `transactions`

### API Layer

- [x] **Cursor-based pagination** for ledger entries (large tables) — `WHERE id > :cursor ORDER BY id LIMIT n`
- [x] **Eager loading** via `include` only when needed — avoid N+1 with `separate: true` on has-many
- [x] **Response caching** — `Cache-Control: max-age=60` on read-only report endpoints
- [x] **Compression** — `compression` middleware for responses >1KB
- [x] **Rate limiting** — `express-rate-limit` per IP and per authenticated user
- [x] **Input validation at boundary** — Zod parses and strips unknown fields before DB operations

### Frontend Layer

- [x] **TanStack Query** staleTime 30s / gcTime 5min — avoids redundant API calls during navigation
- [x] **Virtualized lists** — use `@tanstack/react-virtual` for inventory tables >500 rows
- [x] **Code splitting** — React.lazy per page; ledger/reports bundle separated from core inventory
- [x] **Optimistic UI updates** — useMutation `onMutate` updates query cache immediately

---

## 13. Kiro AI Prompting Guide

This section provides ready-to-use prompts for delegating implementation tasks to OpenCode AI.

### Prompt 1 — Generate Sequelize Models
```
Using the DDL in implement_plan_bookkeeping.md Section 3.2, generate the complete
Sequelize TypeScript models for: User, Role, UserRole, Category, and Supplier.
Follow the same pattern as the InventoryItem model in Section 4.2.
Include: associations wired in a models/index.ts registry, paranoid: true,
underscored: true, and all necessary indexes defined inline.
```

### Prompt 2 — Scaffold Express Routes + Controllers
```
Scaffold the complete Express 5 routes, controller, and service for
GET/POST/PUT/PATCH/DELETE /api/v1/inventory/items as specified in
implement_plan_bookkeeping.md Section 6.3.
Use the Zod schemas from Section 5.1 in a validate() middleware.
The controller must be thin (delegates to service), the service calls
the repository, the repository uses Sequelize. Include error handling
using the ApiError class.
```

### Prompt 3 — Implement Transaction Confirmation
```
Implement TransactionService.confirmTransaction() as specified in
implement_plan_bookkeeping.md Section 7.2.
Requirements:
- Use Sequelize SERIALIZABLE transaction with managed mode
- Apply FOR UPDATE row locks on inventory_items
- Respect optimistic locking via the version column
- Create both COGS and Revenue ledger entries
- Throw typed ApiError on insufficient stock or invalid state
- All logic must be covered by Jest unit tests (mock Sequelize transaction)
```

### Prompt 4 — React Inventory Page
```
Build the React Inventory page at client/src/pages/Inventory.tsx.
Use the hooks from implement_plan_bookkeeping.md Section 9.2.
The page must include:
- A filterable, sortable table of inventory items (TanStack Table v8)
- A low-stock alert banner when items are below reorder level
- A slide-over panel for creating/editing an item using the CreateInventoryItemSchema fields
- A stock adjustment modal
- Role-based button visibility (hide create/edit for cashier/auditor)
- TailwindCSS styling; no external UI library
```

### Prompt 5 — Write Integration Tests
```
Write Jest + Supertest integration tests for the following endpoints
from implement_plan_bookkeeping.md Section 6.3:
  POST /api/v1/inventory/items
  POST /api/v1/inventory/items/:id/adjust-stock
  POST /api/v1/transactions/:id/confirm

Use a real test PostgreSQL database (see .env.test).
Cover: happy path, validation errors (400), auth missing (401),
insufficient role (403), stock-out conflict (409), and
ACID rollback verification (simulate a DB error mid-transaction).
```

### Prompt 6 — Generate Default Chart of Accounts Seeder
```
Generate a Sequelize seeder file (20260101000002-default-accounts.ts)
that populates the accounts table with a standard bookkeeping shop
chart of accounts. Include:
- Asset accounts: Cash, Bank, Accounts Receivable, Inventory Asset (1100–1299)
- Liability accounts: Accounts Payable, Tax Payable (2000–2099)
- Equity accounts: Owner's Capital, Retained Earnings (3000–3099)
- Revenue accounts: Sales Revenue, Other Income (4000–4099)
- Expense accounts: COGS, Rent, Utilities, Salaries (5000–5099)
Mark system-critical accounts with is_system: true.
Export SYSTEM_ACCOUNTS constant with UUIDs for use in TransactionService.
```

---

## Appendix: Key Package Versions

```json
{
  "server": {
    "node":              ">=20.0.0",
    "express":           "^5.0.0",
    "sequelize":         "^7.0.0",
    "sequelize-cli":     "^6.6.2",
    "pg":                "^8.11.0",
    "pg-hstore":         "^2.3.4",
    "zod":               "^3.22.0",
    "jsonwebtoken":      "^9.0.0",
    "bcrypt":            "^5.1.0",
    "pino":              "^9.0.0",
    "pino-http":         "^10.0.0",
    "express-rate-limit":"^7.0.0",
    "compression":       "^1.7.4",
    "helmet":            "^7.0.0",
    "cors":              "^2.8.5"
  },
  "client": {
    "react":             "^18.3.0",
    "react-dom":         "^18.3.0",
    "vite":              "^5.0.0",
    "typescript":        "^5.4.0",
    "@tanstack/react-query": "^5.0.0",
    "@tanstack/react-table":  "^8.0.0",
    "@tanstack/react-virtual": "^3.0.0",
    "axios":             "^1.6.0",
    "zustand":           "^4.4.0",
    "zod":               "^3.22.0",
    "tailwindcss":       "^3.4.0",
    "react-router-dom":  "^6.22.0"
  }
}
```
Key design decisions:

Aesthetic: Dark enterprise theme - deep navy/slate with amber/gold accents and teal highlights. Think Bloomberg Terminal × premium fintech app.
Font: Google Fonts - "Playfair Display" for brand/headings + "Plus Jakarta Sans" for body (both distinctive, not generic)
Colors:

Background: #080d1a (near black navy)
Surface: #0d1526 (dark navy)
Card: #111d33 (medium navy)
Border: rgba(255,255,255,0.08)
Primary accent: #f59e0b (amber gold)
Secondary: #0ea5e9 (sky blue)
Success: #10b981 (emerald)
Danger: #ef4444 (red)
Text primary: #f1f5f9
Text secondary: #94a3b8



Pages (from the document - exactly 7 app pages + login):

Login
Dashboard
Inventory
Transactions
Ledger
Reports
Users

Layout:

Mobile: bottom tab bar or hamburger menu
Desktop: fixed left sidebar 240px + main content

Components needed:

Sidebar with navigation
Topbar with user info, notifications
KPI metric cards
Data tables
Charts (recharts)
Forms/modals
Status badges
Alert banners

Let me build this carefully. I'll use React with useState for client-side routing and Tailwind-like inline styles.
Actually, since this is a React artifact, I can use Tailwind classes. But the artifact environment uses Tailwind core utility classes. Let me use a mix of inline styles and Tailwind.
Wait - for Google Fonts, I need to add a style tag with @import. Let me do that.
Let me plan the structure carefully:
jsx// App with client-side page routing via useState
// Pages: login, dashboard, inventory, transactions, ledger, reports, users
// Layout: Sidebar + Topbar + Content
// All pages fully populated with rich mock data
I need to be careful about the size - this will be a large component. Let me focus on making it clean and complete.
…
---

*Document maintained by: Senior Architecture Team — BookKeeping Shop Project*  
*Last updated: May 2026 | Version 1.0.0*
