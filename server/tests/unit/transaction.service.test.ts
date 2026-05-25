/**
 * Unit tests for TransactionService.confirmTransaction()
 *
 * These mock Sequelize transactions entirely so they run without a real
 * database connection. They focus on:
 *   - Happy path (sale & purchase)
 *   - Insufficient stock → 409 Conflict
 *   - Already-confirmed → 409 Conflict
 *   - Inactive item → 409 Conflict
 *   - Empty lines → 400 Bad Request
 *   - Missing transaction → 404 Not Found
 *   - Void of confirmed transaction creates reversal entries
 */
import { ApiError } from "../../src/utils/ApiError";

// ── Mock Sequelize models BEFORE importing the service ───────────────
const mockTxnUpdate = jest.fn();
const mockTxnReload = jest.fn(() => Promise.resolve(mockTransactionInstance));
const mockItemUpdate = jest.fn();
const mockLineUpdate = jest.fn();

let mockTransactionInstance: any;
let mockLines: any[];
let mockItems: Record<string, any>;
let mockLedgerEntries: any[];

const TransactionFindByPk = jest.fn();
const TransactionLineFindAll = jest.fn();
const InventoryItemFindByPk = jest.fn();
const LedgerEntryCreate: jest.Mock = jest.fn(async (data: any) => {
  mockLedgerEntries.push(data);
  return data;
});
const LedgerEntryFindAll = jest.fn();

jest.mock("../../src/models", () => ({
  Transaction: { findByPk: (...args: any[]) => TransactionFindByPk(...(args as [any])) },
  TransactionLine: {
    findAll: (...args: any[]) => TransactionLineFindAll(...(args as [any])),
  },
  InventoryItem: {
    findByPk: (...args: any[]) => InventoryItemFindByPk(...(args as [any])),
  },
  LedgerEntry: {
    create: (data: any, options: any) => LedgerEntryCreate(data, options),
    findAll: (...args: any[]) => LedgerEntryFindAll(...(args as [any])),
  },
}));

// Mock the Sequelize managed transaction so the callback runs inline.
jest.mock("../../src/config/database", () => ({
  sequelize: {
    transaction: jest.fn(async (_optsOrFn: any, fn?: any) => {
      const callback = typeof _optsOrFn === "function" ? _optsOrFn : fn;
      const fakeT = {
        LOCK: { UPDATE: "UPDATE" },
      };
      return callback(fakeT);
    }),
  },
}));

import { SYSTEM_ACCOUNTS } from "../../src/config/accounts.constants";
import { TransactionService } from "../../src/services/transaction.service";

const userId = "user-confirmer-uuid";

function buildSaleScenario(overrides: Partial<{ status: string; type: string }> = {}) {
  mockLedgerEntries = [];
  mockTransactionInstance = {
    id: "txn-1",
    txnNumber: "BKS-SALE-2026000001",
    txnType: overrides.type ?? "sale",
    txnStatus: overrides.status ?? "draft",
    txnDate: "2026-05-25",
    update: mockTxnUpdate,
    reload: mockTxnReload,
  };
  mockLines = [
    {
      inventoryItemId: "item-1",
      quantity: 2,
      unitPrice: 10,
      discountPct: 0,
      update: mockLineUpdate,
    },
  ];
  mockItems = {
    "item-1": {
      id: "item-1",
      name: "Test Item",
      status: "active",
      quantityOnHand: 50,
      costPrice: 5,
      taxRate: 10,
      update: mockItemUpdate,
    },
  };
  TransactionFindByPk.mockResolvedValue(mockTransactionInstance);
  TransactionLineFindAll.mockResolvedValue(mockLines);
  InventoryItemFindByPk.mockImplementation(async (id: string) => mockItems[id]);
  LedgerEntryFindAll.mockResolvedValue([]);
  mockTxnUpdate.mockResolvedValue(mockTransactionInstance);
  mockItemUpdate.mockResolvedValue(undefined);
  mockLineUpdate.mockResolvedValue(undefined);
}

describe("TransactionService.confirmTransaction", () => {
  let service: TransactionService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TransactionService();
  });

  it("confirms a draft sale and creates revenue + COGS ledger entries", async () => {
    buildSaleScenario();

    await service.confirmTransaction("txn-1", userId);

    // Stock decremented: 50 - 2 = 48
    expect(mockItemUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ quantityOnHand: 48, updatedBy: userId }),
      expect.objectContaining({ transaction: expect.anything() }),
    );

    // Status flipped to confirmed with calculated totals
    expect(mockTxnUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        txnStatus: "confirmed",
        confirmedBy: userId,
        // 2 * 10 = 20 subtotal; tax 10% = 2; total = 22
        subtotal: 20,
        taxAmount: 2,
        totalAmount: 22,
      }),
      expect.anything(),
    );

    // Two ledger entries: revenue + COGS
    expect(mockLedgerEntries).toHaveLength(2);
    expect(mockLedgerEntries[0]).toMatchObject({
      debitAccountId: SYSTEM_ACCOUNTS.CASH_AND_BANK,
      creditAccountId: SYSTEM_ACCOUNTS.SALES_REVENUE,
      amount: 22,
    });
    expect(mockLedgerEntries[1]).toMatchObject({
      debitAccountId: SYSTEM_ACCOUNTS.COST_OF_GOODS_SOLD,
      creditAccountId: SYSTEM_ACCOUNTS.INVENTORY_ASSET,
      amount: 10, // 2 units × $5 cost
    });
  });

  it("confirms a draft purchase with a single inventory/payable entry", async () => {
    buildSaleScenario({ type: "purchase" });
    mockItems["item-1"].quantityOnHand = 50;

    await service.confirmTransaction("txn-1", userId);

    // Stock incremented: 50 + 2 = 52
    expect(mockItemUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ quantityOnHand: 52 }),
      expect.anything(),
    );
    expect(mockLedgerEntries).toHaveLength(1);
    expect(mockLedgerEntries[0]).toMatchObject({
      debitAccountId: SYSTEM_ACCOUNTS.INVENTORY_ASSET,
      creditAccountId: SYSTEM_ACCOUNTS.ACCOUNTS_PAYABLE,
    });
  });

  it("throws 409 when stock is insufficient for a sale", async () => {
    buildSaleScenario();
    mockItems["item-1"].quantityOnHand = 1; // less than line.quantity (2)

    await expect(
      service.confirmTransaction("txn-1", userId),
    ).rejects.toMatchObject({ statusCode: 409, code: "CONFLICT" });
  });

  it("throws 404 when transaction does not exist", async () => {
    buildSaleScenario();
    TransactionFindByPk.mockResolvedValue(null);

    await expect(
      service.confirmTransaction("missing", userId),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(
      service.confirmTransaction("missing", userId),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("throws 409 when transaction is not in draft state", async () => {
    buildSaleScenario({ status: "confirmed" });

    await expect(
      service.confirmTransaction("txn-1", userId),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it("throws 400 when there are no line items", async () => {
    buildSaleScenario();
    TransactionLineFindAll.mockResolvedValue([]);

    await expect(
      service.confirmTransaction("txn-1", userId),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("throws 409 when an item is not active", async () => {
    buildSaleScenario();
    mockItems["item-1"].status = "discontinued";

    await expect(
      service.confirmTransaction("txn-1", userId),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe("TransactionService.voidTransaction", () => {
  let service: TransactionService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TransactionService();
  });

  it("creates reversal entries with swapped debit/credit", async () => {
    buildSaleScenario({ status: "confirmed" });

    LedgerEntryFindAll.mockResolvedValue([
      {
        id: "le-1",
        debitAccountId: SYSTEM_ACCOUNTS.CASH_AND_BANK,
        creditAccountId: SYSTEM_ACCOUNTS.SALES_REVENUE,
        amount: 22,
        description: "Sale — BKS-SALE-2026000001",
      },
    ]);

    await service.voidTransaction("txn-1", userId, "Customer dispute");

    // Stock should be added back: 50 + 2 = 52
    expect(mockItemUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ quantityOnHand: 52 }),
      expect.anything(),
    );

    // Reversal entry has swapped accounts and isReversal flag
    expect(mockLedgerEntries).toHaveLength(1);
    expect(mockLedgerEntries[0]).toMatchObject({
      debitAccountId: SYSTEM_ACCOUNTS.SALES_REVENUE,
      creditAccountId: SYSTEM_ACCOUNTS.CASH_AND_BANK,
      isReversal: true,
      reversalOf: "le-1",
    });
    expect(mockTxnUpdate).toHaveBeenCalledWith(
      { txnStatus: "void" },
      expect.anything(),
    );
  });

  it("refuses to void a draft transaction", async () => {
    buildSaleScenario({ status: "draft" });

    await expect(
      service.voidTransaction("txn-1", userId, "test"),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});
