import {
    type Transaction as DbTransaction,
    Transaction as SequelizeTransaction,
} from "sequelize";
import { SYSTEM_ACCOUNTS } from "../config/accounts.constants";
import { sequelize } from "../config/database";
import {
    InventoryItem,
    LedgerEntry,
    Transaction,
    TransactionLine,
} from "../models";
import type {
    CreateTransactionDto,
} from "../schemas/transaction.schema";
import { ApiError } from "../utils/ApiError";
import { generateTxnNumber } from "../utils/txn-number";

const SALE_LIKE_TYPES = ["sale", "return_purchase"] as const;
const PURCHASE_LIKE_TYPES = ["purchase", "return_sale"] as const;

export class TransactionService {
  /**
   * Create a draft transaction with its line items. No stock or ledger
   * impact until `confirmTransaction` is called.
   */
  async createDraft(
    dto: CreateTransactionDto,
    createdBy: string,
  ): Promise<Transaction> {
    return sequelize.transaction(async (t) => {
      const txn = await Transaction.create(
        {
          txnNumber: generateTxnNumber(dto.txnType),
          txnType: dto.txnType,
          txnStatus: "draft",
          txnDate: dto.txnDate,
          referenceNo: dto.referenceNo ?? null,
          partyId: dto.partyId ?? null,
          partyType: dto.partyType ?? null,
          paidAmount: dto.paidAmount,
          notes: dto.notes ?? null,
          totalAmount: 0,
          createdBy,
        },
        { transaction: t },
      );

      for (const line of dto.lines) {
        const item = await InventoryItem.findByPk(line.inventoryItemId, {
          transaction: t,
        });
        if (!item) {
          throw ApiError.badRequest(
            `Inventory item ${line.inventoryItemId} not found`,
          );
        }
        await TransactionLine.create(
          {
            transactionId: txn.id,
            inventoryItemId: line.inventoryItemId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discountPct: line.discountPct,
            taxRate: Number(item.taxRate),
            costPriceAtTxn: Number(item.costPrice),
            lineTotal: line.quantity * line.unitPrice,
            notes: line.notes ?? null,
          },
          { transaction: t },
        );
      }

      const reloaded = await txn.reload({ transaction: t });
      return reloaded;
    });
  }

  /**
   * Confirm a draft transaction.
   *
   * Isolation level: SERIALIZABLE — strongest ACID guarantee.
   * PostgreSQL detects write-write conflicts at commit time via SSI.
   * Optimistic lock (`version: true` on InventoryItem) provides
   * application-level defense-in-depth against concurrent stock writes.
   */
  async confirmTransaction(
    transactionId: string,
    confirmedBy: string,
  ): Promise<Transaction> {
    return sequelize.transaction(
      { isolationLevel: SequelizeTransaction.ISOLATION_LEVELS.SERIALIZABLE },
      async (t) => {
        // 1. Lock the transaction row FOR UPDATE.
        const txn = await Transaction.findByPk(transactionId, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        if (!txn) throw ApiError.notFound("Transaction not found");
        if (txn.txnStatus !== "draft") {
          throw ApiError.conflict(
            `Transaction is already ${txn.txnStatus}`,
          );
        }

        // 2. Load lines.
        const lines = await TransactionLine.findAll({
          where: { transactionId },
          transaction: t,
        });
        if (!lines.length) {
          throw ApiError.badRequest("Transaction has no line items");
        }

        // 3. Process each line — stock update under FOR UPDATE row lock.
        let subtotal = 0;
        let totalTax = 0;
        let totalDiscount = 0;
        let cogsTotal = 0;

        const isSaleType = (SALE_LIKE_TYPES as readonly string[]).includes(
          txn.txnType,
        );
        const isPurchaseType = (
          PURCHASE_LIKE_TYPES as readonly string[]
        ).includes(txn.txnType);

        for (const line of lines) {
          const item = await InventoryItem.findByPk(line.inventoryItemId, {
            lock: t.LOCK.UPDATE,
            transaction: t,
          });
          if (!item) {
            throw ApiError.notFound(
              `Item ${line.inventoryItemId} not found`,
            );
          }
          if (item.status !== "active") {
            throw ApiError.conflict(
              `Item "${item.name}" is not active`,
            );
          }

          const qty = Number(line.quantity);
          const unitPrice = Number(line.unitPrice);
          const discountPct = Number(line.discountPct);

          const qtyDelta = isSaleType
            ? -qty
            : isPurchaseType
              ? +qty
              : txn.txnType === "adjustment_in" ||
                  txn.txnType === "opening_stock"
                ? +qty
                : -qty;

          const newQty = Number(item.quantityOnHand) + qtyDelta;
          if (newQty < 0) {
            throw ApiError.conflict(
              `Insufficient stock for "${item.name}". Available: ${item.quantityOnHand}, Required: ${qty}`,
            );
          }

          await item.update(
            { quantityOnHand: newQty, updatedBy: confirmedBy },
            { transaction: t },
          );

          // Line financials
          const lineSubtotal = qty * unitPrice;
          const discountAmt = lineSubtotal * (discountPct / 100);
          const taxableAmt = lineSubtotal - discountAmt;
          const taxAmt = taxableAmt * (Number(item.taxRate) / 100);
          const lineTotal = taxableAmt + taxAmt;

          await line.update(
            {
              taxRate: Number(item.taxRate),
              taxAmount: round2(taxAmt),
              discountAmount: round2(discountAmt),
              lineTotal: round2(lineTotal),
              costPriceAtTxn: Number(item.costPrice),
            },
            { transaction: t },
          );

          subtotal += lineSubtotal;
          totalTax += taxAmt;
          totalDiscount += discountAmt;
          cogsTotal += Number(item.costPrice) * qty;
        }

        const totalAmount = subtotal - totalDiscount + totalTax;

        // 4. Update transaction header.
        await txn.update(
          {
            txnStatus: "confirmed",
            subtotal: round2(subtotal),
            taxAmount: round2(totalTax),
            discountAmount: round2(totalDiscount),
            totalAmount: round2(totalAmount),
            confirmedBy,
            confirmedAt: new Date(),
          },
          { transaction: t },
        );

        // 5. Create double-entry ledger entries.
        await this._createLedgerEntries(
          txn,
          round2(totalAmount),
          round2(cogsTotal),
          confirmedBy,
          t,
        );

        return txn.reload({ transaction: t });
      },
    );
  }

  /**
   * Create the standard double-entry pair for a confirmed transaction.
   *
   * SALE:
   *   Dr Cash/Receivable    Cr Sales Revenue    (total_amount)
   *   Dr COGS               Cr Inventory Asset  (cogs_total)
   *
   * PURCHASE:
   *   Dr Inventory Asset    Cr Accounts Payable (total_amount)
   *
   * RETURNS / ADJUSTMENTS — symmetric reversals of the above.
   */
  private async _createLedgerEntries(
    txn: Transaction,
    totalAmount: number,
    cogsTotal: number,
    createdBy: string,
    t: DbTransaction,
  ): Promise<void> {
    const accts = SYSTEM_ACCOUNTS;
    const ref = txn.txnNumber;

    if (txn.txnType === "sale") {
      await LedgerEntry.create(
        {
          transactionId: txn.id,
          entryDate: txn.txnDate,
          debitAccountId: accts.CASH_AND_BANK,
          creditAccountId: accts.SALES_REVENUE,
          amount: totalAmount,
          description: `Sale — ${ref}`,
          reference: ref,
          createdBy,
        },
        { transaction: t },
      );
      if (cogsTotal > 0) {
        await LedgerEntry.create(
          {
            transactionId: txn.id,
            entryDate: txn.txnDate,
            debitAccountId: accts.COST_OF_GOODS_SOLD,
            creditAccountId: accts.INVENTORY_ASSET,
            amount: cogsTotal,
            description: `COGS — ${ref}`,
            reference: ref,
            createdBy,
          },
          { transaction: t },
        );
      }
    } else if (txn.txnType === "purchase") {
      await LedgerEntry.create(
        {
          transactionId: txn.id,
          entryDate: txn.txnDate,
          debitAccountId: accts.INVENTORY_ASSET,
          creditAccountId: accts.ACCOUNTS_PAYABLE,
          amount: totalAmount,
          description: `Purchase — ${ref}`,
          reference: ref,
          createdBy,
        },
        { transaction: t },
      );
    } else if (txn.txnType === "return_sale") {
      // Customer returns goods → reverse the original sale entries.
      await LedgerEntry.create(
        {
          transactionId: txn.id,
          entryDate: txn.txnDate,
          debitAccountId: accts.SALES_REVENUE,
          creditAccountId: accts.CASH_AND_BANK,
          amount: totalAmount,
          description: `Sale return — ${ref}`,
          reference: ref,
          createdBy,
        },
        { transaction: t },
      );
      if (cogsTotal > 0) {
        await LedgerEntry.create(
          {
            transactionId: txn.id,
            entryDate: txn.txnDate,
            debitAccountId: accts.INVENTORY_ASSET,
            creditAccountId: accts.COST_OF_GOODS_SOLD,
            amount: cogsTotal,
            description: `COGS return — ${ref}`,
            reference: ref,
            createdBy,
          },
          { transaction: t },
        );
      }
    } else if (txn.txnType === "return_purchase") {
      await LedgerEntry.create(
        {
          transactionId: txn.id,
          entryDate: txn.txnDate,
          debitAccountId: accts.ACCOUNTS_PAYABLE,
          creditAccountId: accts.INVENTORY_ASSET,
          amount: totalAmount,
          description: `Purchase return — ${ref}`,
          reference: ref,
          createdBy,
        },
        { transaction: t },
      );
    }
    // adjustment_in / adjustment_out / opening_stock: handled by
    // InventoryService.adjustStock or seed scripts.
  }

  /**
   * Cancel a draft transaction (no ledger or stock impact yet).
   */
  async cancelDraft(transactionId: string): Promise<Transaction> {
    const txn = await Transaction.findByPk(transactionId);
    if (!txn) throw ApiError.notFound("Transaction not found");
    if (txn.txnStatus !== "draft") {
      throw ApiError.conflict("Only draft transactions can be cancelled");
    }
    await txn.update({ txnStatus: "cancelled" });
    return txn;
  }

  /**
   * Void a confirmed transaction.
   *
   * Reverses both stock movements and the ledger pair by appending new
   * compensating entries (the original entries remain untouched — the
   * ledger is append-only, enforced by DB triggers).
   */
  async voidTransaction(
    transactionId: string,
    voidedBy: string,
    reason: string,
  ): Promise<Transaction> {
    return sequelize.transaction(
      { isolationLevel: SequelizeTransaction.ISOLATION_LEVELS.SERIALIZABLE },
      async (t) => {
        const txn = await Transaction.findByPk(transactionId, {
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        if (!txn) throw ApiError.notFound("Transaction not found");
        if (txn.txnStatus !== "confirmed") {
          throw ApiError.conflict(
            "Only confirmed transactions can be voided",
          );
        }

        const lines = await TransactionLine.findAll({
          where: { transactionId },
          transaction: t,
        });

        const isSaleLike = (SALE_LIKE_TYPES as readonly string[]).includes(
          txn.txnType,
        );

        // Reverse stock movements
        for (const line of lines) {
          const item = await InventoryItem.findByPk(line.inventoryItemId, {
            lock: t.LOCK.UPDATE,
            transaction: t,
          });
          if (!item) continue;
          const reversalDelta = isSaleLike
            ? +Number(line.quantity)
            : -Number(line.quantity);
          await item.update(
            {
              quantityOnHand:
                Number(item.quantityOnHand) + reversalDelta,
              updatedBy: voidedBy,
            },
            { transaction: t },
          );
        }

        // Append reversal ledger entries (swap dr/cr).
        const original = await LedgerEntry.findAll({
          where: { transactionId },
          transaction: t,
        });
        for (const entry of original) {
          await LedgerEntry.create(
            {
              transactionId: txn.id,
              entryDate: new Date().toISOString().slice(0, 10),
              debitAccountId: entry.creditAccountId,
              creditAccountId: entry.debitAccountId,
              amount: Number(entry.amount),
              description: `VOID of ${entry.description} — ${reason}`,
              reference: txn.txnNumber,
              isReversal: true,
              reversalOf: entry.id,
              createdBy: voidedBy,
            },
            { transaction: t },
          );
        }

        await txn.update({ txnStatus: "void" }, { transaction: t });
        return txn.reload({ transaction: t });
      },
    );
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const transactionService = new TransactionService();
