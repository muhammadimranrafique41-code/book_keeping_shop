import { Op, type WhereOptions } from "sequelize";
import {
    InventoryItem,
    Transaction,
    TransactionLine,
} from "../models";

interface ListQuery {
  page: number;
  limit: number;
  txnType?: string;
  txnStatus?: string;
  fromDate?: string;
  toDate?: string;
}

export class TransactionRepository {
  async list(q: ListQuery) {
    const where: WhereOptions = {};
    if (q.txnType) Object.assign(where, { txnType: q.txnType });
    if (q.txnStatus) Object.assign(where, { txnStatus: q.txnStatus });
    if (q.fromDate || q.toDate) {
      Object.assign(where, {
        txnDate: {
          ...(q.fromDate && { [Op.gte]: q.fromDate }),
          ...(q.toDate && { [Op.lte]: q.toDate }),
        },
      });
    }

    const { rows, count } = await Transaction.findAndCountAll({
      where,
      limit: q.limit,
      offset: (q.page - 1) * q.limit,
      order: [
        ["txnDate", "DESC"],
        ["createdAt", "DESC"],
      ],
    });
    return { rows, total: count };
  }

  findById(id: string) {
    return Transaction.findByPk(id, {
      include: [
        {
          model: TransactionLine,
          as: "lines",
          include: [{ model: InventoryItem, as: "item" }],
        },
      ],
    });
  }
}

export const transactionRepository = new TransactionRepository();
