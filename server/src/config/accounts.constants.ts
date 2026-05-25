/**
 * Stable UUIDs for system-critical accounts.
 *
 * These are fixed (not generated) so the seeder and the TransactionService
 * agree on which UUID belongs to which account, even across re-seeds.
 *
 * Account codes follow standard chart-of-accounts numbering:
 *   1xxx — Assets
 *   2xxx — Liabilities
 *   3xxx — Equity
 *   4xxx — Revenue
 *   5xxx — Expenses
 */
export const SYSTEM_ACCOUNTS = {
  // Assets
  CASH_AND_BANK:        "00000000-0000-4000-a000-000000001100",
  PETTY_CASH:           "00000000-0000-4000-a000-000000001110",
  INVENTORY_ASSET:      "00000000-0000-4000-a000-000000001200",
  ACCOUNTS_RECEIVABLE:  "00000000-0000-4000-a000-000000001300",

  // Liabilities
  ACCOUNTS_PAYABLE:     "00000000-0000-4000-a000-000000002000",
  TAX_PAYABLE:          "00000000-0000-4000-a000-000000002100",

  // Equity
  OWNERS_CAPITAL:       "00000000-0000-4000-a000-000000003000",
  RETAINED_EARNINGS:    "00000000-0000-4000-a000-000000003100",

  // Revenue
  SALES_REVENUE:        "00000000-0000-4000-a000-000000004000",
  OTHER_INCOME:         "00000000-0000-4000-a000-000000004100",

  // Expenses
  COST_OF_GOODS_SOLD:   "00000000-0000-4000-a000-000000005000",
  RENT_EXPENSE:         "00000000-0000-4000-a000-000000005100",
  UTILITIES_EXPENSE:    "00000000-0000-4000-a000-000000005200",
  SALARIES_EXPENSE:     "00000000-0000-4000-a000-000000005300",
} as const;

export type SystemAccountKey = keyof typeof SYSTEM_ACCOUNTS;

/**
 * Stable UUIDs for default roles. Same fixed-UUID pattern as accounts so
 * the role seeder and middleware align without runtime lookups.
 */
export const SYSTEM_ROLES = {
  OWNER:   "00000000-0000-4000-b000-000000000001",
  MANAGER: "00000000-0000-4000-b000-000000000002",
  CASHIER: "00000000-0000-4000-b000-000000000003",
  AUDITOR: "00000000-0000-4000-b000-000000000004",
} as const;
