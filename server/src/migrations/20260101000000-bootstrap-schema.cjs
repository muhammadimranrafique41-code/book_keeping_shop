"use strict";

/**
 * Bootstrap migration — creates the full schema verbatim from §3.2 of
 * implement_plan_bookkeeping.md.
 *
 * Includes:
 *   - PostgreSQL extensions (uuid-ossp, pgcrypto, pg_trgm)
 *   - Domain enum types
 *   - All 10 tables with constraints and FKs
 *   - Partial / GIN / composite indexes
 *   - Append-only ledger triggers
 *   - Auto-balance ledger trigger
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(/* sql */ `
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";
      CREATE EXTENSION IF NOT EXISTS "pg_trgm";

      DO $$ BEGIN
        CREATE TYPE user_status AS ENUM ('active','inactive','suspended');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE txn_type AS ENUM (
          'sale','purchase','return_sale','return_purchase',
          'adjustment_in','adjustment_out','opening_stock'
        );
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE txn_status AS ENUM ('draft','confirmed','cancelled','void');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE account_type AS ENUM ('asset','liability','equity','revenue','expense');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE item_status AS ENUM ('active','discontinued','pending');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      DO $$ BEGIN
        CREATE TYPE uom_type AS ENUM ('unit','dozen','ream','box','kg','litre','pack');
      EXCEPTION WHEN duplicate_object THEN NULL; END $$;

      -- ── roles ───────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS roles (
        id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
        name        VARCHAR(50)  NOT NULL UNIQUE,
        permissions JSONB        NOT NULL DEFAULT '{}',
        description TEXT,
        created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      );

      -- ── users ───────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS users (
        id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
        username      VARCHAR(50)  NOT NULL UNIQUE,
        email         VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name     VARCHAR(150) NOT NULL,
        phone         VARCHAR(20),
        status        user_status  NOT NULL DEFAULT 'active',
        last_login_at TIMESTAMPTZ,
        created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        deleted_at    TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email)    WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_users_status   ON users(status)   WHERE deleted_at IS NULL;

      -- ── user_roles ──────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS user_roles (
        user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role_id     UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
        assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        assigned_by UUID REFERENCES users(id),
        PRIMARY KEY (user_id, role_id)
      );
      CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role_id);

      -- ── categories ──────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS categories (
        id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
        name        VARCHAR(100) NOT NULL UNIQUE,
        parent_id   UUID         REFERENCES categories(id),
        description TEXT,
        created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
        deleted_at  TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id) WHERE deleted_at IS NULL;

      -- ── suppliers ───────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS suppliers (
        id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        name            VARCHAR(200)  NOT NULL,
        contact_name    VARCHAR(150),
        email           VARCHAR(255),
        phone           VARCHAR(20),
        address         TEXT,
        tax_number      VARCHAR(50),
        opening_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
        current_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
        created_by      UUID          REFERENCES users(id),
        created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        deleted_at      TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name) WHERE deleted_at IS NULL;

      -- ── inventory_items ─────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS inventory_items (
        id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        sku               VARCHAR(100)  NOT NULL UNIQUE,
        barcode           VARCHAR(100)  UNIQUE,
        name              VARCHAR(250)  NOT NULL,
        description       TEXT,
        category_id       UUID          REFERENCES categories(id),
        supplier_id       UUID          REFERENCES suppliers(id),
        uom               uom_type      NOT NULL DEFAULT 'unit',
        cost_price        NUMERIC(12,4) NOT NULL DEFAULT 0.0000,
        selling_price     NUMERIC(12,4) NOT NULL DEFAULT 0.0000,
        quantity_on_hand  NUMERIC(12,3) NOT NULL DEFAULT 0.000,
        reorder_level     NUMERIC(12,3) NOT NULL DEFAULT 0.000,
        reorder_quantity  NUMERIC(12,3) NOT NULL DEFAULT 0.000,
        max_stock_level   NUMERIC(12,3),
        status            item_status   NOT NULL DEFAULT 'active',
        tax_rate          NUMERIC(5,2)  NOT NULL DEFAULT 0.00,
        image_url         VARCHAR(500),
        location_code     VARCHAR(50),
        version           INTEGER       NOT NULL DEFAULT 0,
        created_by        UUID          NOT NULL REFERENCES users(id),
        updated_by        UUID          REFERENCES users(id),
        created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        deleted_at        TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_inv_items_sku       ON inventory_items(sku)         WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_barcode   ON inventory_items(barcode)     WHERE deleted_at IS NULL AND barcode IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_category  ON inventory_items(category_id) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_supplier  ON inventory_items(supplier_id) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_status    ON inventory_items(status)      WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_reorder   ON inventory_items(quantity_on_hand, reorder_level)
                                                        WHERE deleted_at IS NULL AND status = 'active';
      CREATE INDEX IF NOT EXISTS idx_inv_items_name_trgm ON inventory_items USING gin(name gin_trgm_ops)
                                                        WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_inv_items_low_stock ON inventory_items(quantity_on_hand)
                                                        WHERE deleted_at IS NULL AND status = 'active'
                                                          AND quantity_on_hand <= reorder_level;

      -- ── transactions ────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS transactions (
        id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        txn_number      VARCHAR(30)   NOT NULL UNIQUE,
        txn_type        txn_type      NOT NULL,
        txn_status      txn_status    NOT NULL DEFAULT 'draft',
        txn_date        DATE          NOT NULL DEFAULT CURRENT_DATE,
        reference_no    VARCHAR(100),
        party_id        UUID,
        party_type      VARCHAR(20),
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
        CONSTRAINT chk_txn_amounts CHECK (
          subtotal >= 0 AND tax_amount >= 0
          AND discount_amount >= 0 AND total_amount >= 0
        )
      );
      CREATE INDEX IF NOT EXISTS idx_txn_number     ON transactions(txn_number);
      CREATE INDEX IF NOT EXISTS idx_txn_type_date  ON transactions(txn_type, txn_date DESC) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_txn_status     ON transactions(txn_status)              WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_txn_party      ON transactions(party_id, party_type)    WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_txn_date_range ON transactions(txn_date DESC)           WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_txn_created_by ON transactions(created_by)              WHERE deleted_at IS NULL;

      -- ── transaction_lines ───────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS transaction_lines (
        id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        transaction_id    UUID          NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
        inventory_item_id UUID          NOT NULL REFERENCES inventory_items(id),
        quantity          NUMERIC(12,3) NOT NULL,
        unit_price        NUMERIC(12,4) NOT NULL,
        tax_rate          NUMERIC(5,2)  NOT NULL DEFAULT 0.00,
        tax_amount        NUMERIC(12,2) NOT NULL DEFAULT 0.00,
        discount_pct      NUMERIC(5,2)  NOT NULL DEFAULT 0.00,
        discount_amount   NUMERIC(12,2) NOT NULL DEFAULT 0.00,
        line_total        NUMERIC(14,2) NOT NULL,
        cost_price_at_txn NUMERIC(12,4) NOT NULL,
        notes             TEXT,
        CONSTRAINT chk_line_qty   CHECK (quantity > 0),
        CONSTRAINT chk_line_price CHECK (unit_price >= 0)
      );
      CREATE INDEX IF NOT EXISTS idx_txn_lines_txn  ON transaction_lines(transaction_id);
      CREATE INDEX IF NOT EXISTS idx_txn_lines_item ON transaction_lines(inventory_item_id);

      -- ── accounts ────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS accounts (
        id              UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        account_code    VARCHAR(20)   NOT NULL UNIQUE,
        name            VARCHAR(150)  NOT NULL,
        account_type    account_type  NOT NULL,
        parent_id       UUID          REFERENCES accounts(id),
        is_system       BOOLEAN       NOT NULL DEFAULT false,
        opening_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
        current_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
        description     TEXT,
        created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        deleted_at      TIMESTAMPTZ
      );
      CREATE INDEX IF NOT EXISTS idx_accounts_code   ON accounts(account_code) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_accounts_type   ON accounts(account_type) WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS idx_accounts_parent ON accounts(parent_id)    WHERE deleted_at IS NULL;

      -- ── ledger_entries (append-only) ────────────────────────────────
      CREATE TABLE IF NOT EXISTS ledger_entries (
        id                UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
        transaction_id    UUID          NOT NULL REFERENCES transactions(id),
        entry_date        DATE          NOT NULL DEFAULT CURRENT_DATE,
        debit_account_id  UUID          NOT NULL REFERENCES accounts(id),
        credit_account_id UUID          NOT NULL REFERENCES accounts(id),
        amount            NUMERIC(15,2) NOT NULL,
        description       VARCHAR(500)  NOT NULL,
        reference         VARCHAR(100),
        is_reversal       BOOLEAN       NOT NULL DEFAULT false,
        reversal_of       UUID          REFERENCES ledger_entries(id),
        created_by        UUID          NOT NULL REFERENCES users(id),
        created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
        CONSTRAINT chk_ledger_amount        CHECK (amount > 0),
        CONSTRAINT chk_ledger_diff_accounts CHECK (debit_account_id <> credit_account_id),
        CONSTRAINT chk_ledger_reversal      CHECK (
          (is_reversal = false AND reversal_of IS NULL) OR
          (is_reversal = true  AND reversal_of IS NOT NULL)
        )
      );
      CREATE INDEX IF NOT EXISTS idx_ledger_transaction ON ledger_entries(transaction_id);
      CREATE INDEX IF NOT EXISTS idx_ledger_debit_acct  ON ledger_entries(debit_account_id,  entry_date DESC);
      CREATE INDEX IF NOT EXISTS idx_ledger_credit_acct ON ledger_entries(credit_account_id, entry_date DESC);
      CREATE INDEX IF NOT EXISTS idx_ledger_date        ON ledger_entries(entry_date DESC);
      CREATE INDEX IF NOT EXISTS idx_ledger_created_by  ON ledger_entries(created_by);

      -- ── trigger: prevent UPDATE / DELETE on ledger_entries ──────────
      CREATE OR REPLACE FUNCTION fn_ledger_immutable()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION
          'ledger_entries is append-only. Reverse the entry instead. (id: %)', OLD.id
          USING ERRCODE = 'restrict_violation';
        RETURN NULL;
      END; $$;

      DROP TRIGGER IF EXISTS trg_ledger_no_update ON ledger_entries;
      CREATE TRIGGER trg_ledger_no_update
        BEFORE UPDATE ON ledger_entries
        FOR EACH ROW EXECUTE FUNCTION fn_ledger_immutable();

      DROP TRIGGER IF EXISTS trg_ledger_no_delete ON ledger_entries;
      CREATE TRIGGER trg_ledger_no_delete
        BEFORE DELETE ON ledger_entries
        FOR EACH ROW EXECUTE FUNCTION fn_ledger_immutable();

      -- ── trigger: auto-update account balances ───────────────────────
      CREATE OR REPLACE FUNCTION fn_update_account_balance()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        UPDATE accounts
        SET current_balance = current_balance +
            CASE account_type
              WHEN 'asset'   THEN  NEW.amount
              WHEN 'expense' THEN  NEW.amount
              ELSE                -NEW.amount
            END,
            updated_at = NOW()
        WHERE id = NEW.debit_account_id;

        UPDATE accounts
        SET current_balance = current_balance +
            CASE account_type
              WHEN 'asset'   THEN -NEW.amount
              WHEN 'expense' THEN -NEW.amount
              ELSE                 NEW.amount
            END,
            updated_at = NOW()
        WHERE id = NEW.credit_account_id;
        RETURN NEW;
      END; $$;

      DROP TRIGGER IF EXISTS trg_ledger_update_balances ON ledger_entries;
      CREATE TRIGGER trg_ledger_update_balances
        AFTER INSERT ON ledger_entries
        FOR EACH ROW EXECUTE FUNCTION fn_update_account_balance();
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(/* sql */ `
      DROP TRIGGER IF EXISTS trg_ledger_update_balances ON ledger_entries;
      DROP TRIGGER IF EXISTS trg_ledger_no_delete       ON ledger_entries;
      DROP TRIGGER IF EXISTS trg_ledger_no_update       ON ledger_entries;
      DROP FUNCTION IF EXISTS fn_update_account_balance();
      DROP FUNCTION IF EXISTS fn_ledger_immutable();

      DROP TABLE IF EXISTS ledger_entries     CASCADE;
      DROP TABLE IF EXISTS accounts           CASCADE;
      DROP TABLE IF EXISTS transaction_lines  CASCADE;
      DROP TABLE IF EXISTS transactions       CASCADE;
      DROP TABLE IF EXISTS inventory_items    CASCADE;
      DROP TABLE IF EXISTS suppliers          CASCADE;
      DROP TABLE IF EXISTS categories         CASCADE;
      DROP TABLE IF EXISTS user_roles         CASCADE;
      DROP TABLE IF EXISTS users              CASCADE;
      DROP TABLE IF EXISTS roles              CASCADE;

      DROP TYPE IF EXISTS uom_type;
      DROP TYPE IF EXISTS item_status;
      DROP TYPE IF EXISTS account_type;
      DROP TYPE IF EXISTS txn_status;
      DROP TYPE IF EXISTS txn_type;
      DROP TYPE IF EXISTS user_status;
    `);
  },
};
