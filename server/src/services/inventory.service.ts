import { SYSTEM_ACCOUNTS } from "../config/accounts.constants";
import { sequelize } from "../config/database";
import {
    Category,
    InventoryItem,
    LedgerEntry,
    Supplier,
    Transaction,
    TransactionLine,
} from "../models";
import { itemRepository } from "../repositories/item.repository";
import type {
    CreateInventoryItemDto,
    InventoryListQuery,
    StockAdjustmentDto,
    UpdateInventoryItemDto,
} from "../schemas/inventory.schema";
import { ApiError } from "../utils/ApiError";
import { generateTxnNumber } from "../utils/txn-number";

export class InventoryService {
  list(query: InventoryListQuery) {
    return itemRepository.list(query);
  }

  async getById(id: string): Promise<InventoryItem> {
    const item = await itemRepository.findById(id);
    if (!item) throw ApiError.notFound("Inventory item not found");
    return item;
  }

  async getLowStock() {
    return itemRepository.findLowStock();
  }

  async create(
    dto: CreateInventoryItemDto,
    createdBy: string,
  ): Promise<InventoryItem> {
    const existing = await itemRepository.findBySku(dto.sku);
    if (existing) {
      throw ApiError.conflict(`SKU "${dto.sku}" already exists`);
    }
    return InventoryItem.create({
      ...dto,
      barcode: dto.barcode ?? null,
      description: dto.description ?? null,
      categoryId: dto.categoryId ?? null,
      supplierId: dto.supplierId ?? null,
      maxStockLevel: dto.maxStockLevel ?? null,
      imageUrl: dto.imageUrl ?? null,
      locationCode: dto.locationCode ?? null,
      createdBy,
    });
  }

  async update(
    id: string,
    dto: UpdateInventoryItemDto,
    updatedBy: string,
  ): Promise<InventoryItem> {
    const item = await InventoryItem.findByPk(id);
    if (!item) throw ApiError.notFound("Inventory item not found");

    // Honour client-supplied version for optimistic concurrency.
    if (dto.version !== undefined && dto.version !== item.version) {
      throw ApiError.conflict(
        "Stale resource — record was modified by another user. Please refresh.",
      );
    }

    const { version: _v, ...patch } = dto;
    await item.update({ ...patch, updatedBy });
    return item.reload({
      include: [
        { model: Category, as: "category" },
        { model: Supplier, as: "supplier" },
      ],
    });
  }

  async softDelete(id: string): Promise<void> {
    const item = await InventoryItem.findByPk(id);
    if (!item) throw ApiError.notFound("Inventory item not found");
    await item.destroy(); // paranoid soft-delete
  }

  /**
   * Manual stock adjustment.
   *
   * Atomically: locks the item row, applies +/- delta, creates a stub
   * adjustment Transaction, and records the change as a ledger entry
   * (Dr COGS / Cr Inventory  for write-offs; reversed for write-ons).
   */
  async adjustStock(
    itemId: string,
    dto: StockAdjustmentDto,
    actorId: string,
  ): Promise<InventoryItem> {
    return sequelize.transaction(async (t) => {
      const item = await InventoryItem.findByPk(itemId, {
        lock: t.LOCK.UPDATE,
        transaction: t,
      });
      if (!item) throw ApiError.notFound("Inventory item not found");

      const newQty = Number(item.quantityOnHand) + dto.adjustment;
      if (newQty < 0) {
        throw ApiError.conflict(
          `Adjustment would result in negative stock (current: ${item.quantityOnHand}, delta: ${dto.adjustment})`,
        );
      }

      await item.update(
        { quantityOnHand: newQty, updatedBy: actorId },
        { transaction: t },
      );

      // Create the audit Transaction header
      const isOutflow = dto.adjustment < 0;
      const txnType = isOutflow ? "adjustment_out" : "adjustment_in";
      const valueImpact =
        Math.abs(dto.adjustment) * Number(item.costPrice);

      const txn = await Transaction.create(
        {
          txnNumber: generateTxnNumber(txnType),
          txnType,
          txnStatus: "confirmed",
          txnDate: new Date().toISOString().slice(0, 10),
          referenceNo: dto.reference ?? null,
          subtotal: valueImpact,
          totalAmount: valueImpact,
          notes: dto.reason,
          createdBy: actorId,
          confirmedBy: actorId,
          confirmedAt: new Date(),
        },
        { transaction: t },
      );

      await TransactionLine.create(
        {
          transactionId: txn.id,
          inventoryItemId: item.id,
          quantity: Math.abs(dto.adjustment),
          unitPrice: Number(item.costPrice),
          lineTotal: valueImpact,
          costPriceAtTxn: Number(item.costPrice),
          notes: dto.reason,
        },
        { transaction: t },
      );

      // Ledger entry — write-off debits COGS, write-on credits COGS.
      if (valueImpact > 0) {
        await LedgerEntry.create(
          {
            transactionId: txn.id,
            entryDate: txn.txnDate,
            debitAccountId: isOutflow
              ? SYSTEM_ACCOUNTS.COST_OF_GOODS_SOLD
              : SYSTEM_ACCOUNTS.INVENTORY_ASSET,
            creditAccountId: isOutflow
              ? SYSTEM_ACCOUNTS.INVENTORY_ASSET
              : SYSTEM_ACCOUNTS.COST_OF_GOODS_SOLD,
            amount: valueImpact,
            description: `Stock ${isOutflow ? "write-off" : "write-on"} — ${dto.reason}`,
            reference: dto.reference ?? txn.txnNumber,
            createdBy: actorId,
          },
          { transaction: t },
        );
      }

      return item.reload({ transaction: t });
    });
  }

  async dashboardStats() {
    const [totalItems, lowStockCount, valuation] = await Promise.all([
      InventoryItem.count(),
      itemRepository.lowStockCount(),
      InventoryItem.findAll({
        attributes: ["quantityOnHand", "costPrice", "sellingPrice"],
        raw: true,
      }),
    ]);

    const stockValueAtCost = valuation.reduce(
      (s, i) => s + Number(i.quantityOnHand) * Number(i.costPrice),
      0,
    );
    const stockValueAtRetail = valuation.reduce(
      (s, i) => s + Number(i.quantityOnHand) * Number(i.sellingPrice),
      0,
    );

    return { totalItems, lowStockCount, stockValueAtCost, stockValueAtRetail };
  }
}

export const inventoryService = new InventoryService();
