import type { Request, Response } from "express";
import { Op, col, fn, literal } from "sequelize";
import { Category, InventoryItem, Transaction } from "../models";
import { ok } from "../utils/response";

export const reportController = {
  async inventoryValuation(_req: Request, res: Response) {
    const items = await InventoryItem.findAll({
      attributes: [
        "categoryId",
        [fn("SUM", literal("quantity_on_hand * cost_price")), "costValue"],
        [fn("SUM", literal("quantity_on_hand * selling_price")), "retailValue"],
        [fn("COUNT", col("id")), "itemCount"],
      ],
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      group: ["InventoryItem.category_id", "category.id"],
    });
    return ok(res, items);
  },

  async salesSummary(req: Request, res: Response) {
    const fromDate = (req.query.fromDate as string) ?? null;
    const toDate = (req.query.toDate as string) ?? null;
    const where: Record<string, unknown> = {
      txnType: "sale",
      txnStatus: "confirmed",
    };
    if (fromDate || toDate) {
      where.txnDate = {
        ...(fromDate && { [Op.gte]: fromDate }),
        ...(toDate && { [Op.lte]: toDate }),
      };
    }
    const sales = await Transaction.findAll({
      where,
      attributes: [
        "txnDate",
        [fn("COUNT", col("id")), "count"],
        [fn("SUM", col("total_amount")), "totalSales"],
      ],
      group: ["txn_date"],
      order: [["txnDate", "ASC"]],
    });
    return ok(res, sales);
  },

  async lowStock(_req: Request, res: Response) {
    const items = await InventoryItem.findAll({
      where: {
        status: "active",
        [Op.and]: literal("quantity_on_hand <= reorder_level"),
      },
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      order: [["name", "ASC"]],
    });
    return ok(res, items);
  },
};
