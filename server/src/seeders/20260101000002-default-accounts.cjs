"use strict";

/**
 * Default chart of accounts for the BookKeeping Shop.
 *
 * Numbering follows the standard pattern used worldwide:
 *   1xxx — Assets
 *   2xxx — Liabilities
 *   3xxx — Equity
 *   4xxx — Revenue
 *   5xxx — Expenses
 *
 * UUIDs are stable (matched to src/config/accounts.constants.ts so the
 * TransactionService can post entries to known accounts without runtime
 * lookups).
 *
 * `is_system: true` marks accounts that the application code refers to
 * by code/UUID — these must never be deleted from the chart.
 */
const SYSTEM_ACCOUNTS = {
  CASH_AND_BANK:        "00000000-0000-4000-a000-000000001100",
  PETTY_CASH:           "00000000-0000-4000-a000-000000001110",
  INVENTORY_ASSET:      "00000000-0000-4000-a000-000000001200",
  ACCOUNTS_RECEIVABLE:  "00000000-0000-4000-a000-000000001300",
  ACCOUNTS_PAYABLE:     "00000000-0000-4000-a000-000000002000",
  TAX_PAYABLE:          "00000000-0000-4000-a000-000000002100",
  OWNERS_CAPITAL:       "00000000-0000-4000-a000-000000003000",
  RETAINED_EARNINGS:    "00000000-0000-4000-a000-000000003100",
  SALES_REVENUE:        "00000000-0000-4000-a000-000000004000",
  OTHER_INCOME:         "00000000-0000-4000-a000-000000004100",
  COST_OF_GOODS_SOLD:   "00000000-0000-4000-a000-000000005000",
  RENT_EXPENSE:         "00000000-0000-4000-a000-000000005100",
  UTILITIES_EXPENSE:    "00000000-0000-4000-a000-000000005200",
  SALARIES_EXPENSE:     "00000000-0000-4000-a000-000000005300",
};

const NOW = new Date();

const ACCOUNTS = [
  // Assets (1xxx)
  { id: SYSTEM_ACCOUNTS.CASH_AND_BANK,        code: "1100", name: "Cash & Bank",         type: "asset",     systemic: true,  description: "Operational cash and primary bank accounts" },
  { id: SYSTEM_ACCOUNTS.PETTY_CASH,           code: "1110", name: "Petty Cash",          type: "asset",     systemic: true,  description: "Small denominations held on premises" },
  { id: SYSTEM_ACCOUNTS.INVENTORY_ASSET,      code: "1200", name: "Inventory Asset",     type: "asset",     systemic: true,  description: "Carrying value of goods on hand" },
  { id: SYSTEM_ACCOUNTS.ACCOUNTS_RECEIVABLE,  code: "1300", name: "Accounts Receivable", type: "asset",     systemic: true,  description: "Amounts owed by customers" },

  // Liabilities (2xxx)
  { id: SYSTEM_ACCOUNTS.ACCOUNTS_PAYABLE,     code: "2000", name: "Accounts Payable",    type: "liability", systemic: true,  description: "Amounts owed to suppliers" },
  { id: SYSTEM_ACCOUNTS.TAX_PAYABLE,          code: "2100", name: "Tax Payable",         type: "liability", systemic: true,  description: "Sales tax / VAT collected and not yet remitted" },

  // Equity (3xxx)
  { id: SYSTEM_ACCOUNTS.OWNERS_CAPITAL,       code: "3000", name: "Owner's Capital",     type: "equity",    systemic: true,  description: "Owner's invested capital" },
  { id: SYSTEM_ACCOUNTS.RETAINED_EARNINGS,    code: "3100", name: "Retained Earnings",   type: "equity",    systemic: true,  description: "Accumulated profits retained in the business" },

  // Revenue (4xxx)
  { id: SYSTEM_ACCOUNTS.SALES_REVENUE,        code: "4000", name: "Sales Revenue",       type: "revenue",   systemic: true,  description: "Revenue from primary sales operations" },
  { id: SYSTEM_ACCOUNTS.OTHER_INCOME,         code: "4100", name: "Other Income",        type: "revenue",   systemic: false, description: "Non-operating income" },

  // Expenses (5xxx)
  { id: SYSTEM_ACCOUNTS.COST_OF_GOODS_SOLD,   code: "5000", name: "Cost of Goods Sold",  type: "expense",   systemic: true,  description: "Cost of inventory sold or written off" },
  { id: SYSTEM_ACCOUNTS.RENT_EXPENSE,         code: "5100", name: "Rent Expense",        type: "expense",   systemic: false, description: "Monthly facility rent" },
  { id: SYSTEM_ACCOUNTS.UTILITIES_EXPENSE,    code: "5200", name: "Utilities Expense",   type: "expense",   systemic: false, description: "Electricity, water, internet, etc." },
  { id: SYSTEM_ACCOUNTS.SALARIES_EXPENSE,     code: "5300", name: "Salaries Expense",    type: "expense",   systemic: false, description: "Staff salaries and wages" },
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert(
      "accounts",
      ACCOUNTS.map((a) => ({
        id: a.id,
        account_code: a.code,
        name: a.name,
        account_type: a.type,
        is_system: a.systemic,
        opening_balance: 0,
        current_balance: 0,
        description: a.description,
        created_at: NOW,
        updated_at: NOW,
      })),
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("accounts", {
      id: ACCOUNTS.map((a) => a.id),
    });
  },
};
