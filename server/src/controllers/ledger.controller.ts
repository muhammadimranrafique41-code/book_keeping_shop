import type { Request, Response } from "express";
import { Op, type WhereOptions } from "sequelize";
import { Account, LedgerEntry } from "../models";
import { ApiError } from "../utils/ApiError";
import { buildMeta } from "../utils/pagination";
import { ok } from "../utils/response";

export const ledgerController = {
  async listEntries(req: Request, res: Response) {
    const q =
      ((req as Request & { parsedQuery: any }).parsedQuery) ?? {
        page: 1,
        limit: 50,
      };

    const where: WhereOptions = {};
    if (q.accountId) {
      Object.assign(where, {
        [Op.or]: [
          { debitAccountId: q.accountId },
          { creditAccountId: q.accountId },
        ],
      });
    }
    if (q.fromDate || q.toDate) {
      Object.assign(where, {
        entryDate: {
          ...(q.fromDate && { [Op.gte]: q.fromDate }),
          ...(q.toDate && { [Op.lte]: q.toDate }),
        },
      });
    }

    const { rows, count } = await LedgerEntry.findAndCountAll({
      where,
      limit: q.limit,
      offset: (q.page - 1) * q.limit,
      include: [
        { model: Account, as: "debitAccount", attributes: ["id", "code", "name"] },
        { model: Account, as: "creditAccount", attributes: ["id", "code", "name"] },
      ],
      order: [
        ["entryDate", "DESC"],
        ["createdAt", "DESC"],
      ],
    });

    return ok(res, rows, undefined, buildMeta(q.page, q.limit, count));
  },

  async getEntry(req: Request, res: Response) {
    const entry = await LedgerEntry.findByPk(req.params.id, {
      include: [
        { model: Account, as: "debitAccount" },
        { model: Account, as: "creditAccount" },
      ],
    });
    if (!entry) throw ApiError.notFound("Ledger entry not found");
    return ok(res, entry);
  },

  async listAccounts(_req: Request, res: Response) {
    const accounts = await Account.findAll({
      order: [["accountCode", "ASC"]],
    });
    return ok(res, accounts);
  },

  async accountBalance(req: Request, res: Response) {
    const account = await Account.findByPk(req.params.id);
    if (!account) throw ApiError.notFound("Account not found");

    const entries = await LedgerEntry.findAll({
      where: {
        [Op.or]: [
          { debitAccountId: account.id },
          { creditAccountId: account.id },
        ],
      },
      order: [["entryDate", "DESC"]],
      limit: 100,
    });

    return ok(res, { account, entries });
  },

  async trialBalance(_req: Request, res: Response) {
    const accounts = await Account.findAll({
      order: [["accountCode", "ASC"]],
    });
    const rows = accounts.map((a) => {
      const debitNormal = a.accountType === "asset" || a.accountType === "expense";
      const balance = Number(a.currentBalance);
      return {
        id: a.id,
        code: a.accountCode,
        name: a.name,
        type: a.accountType,
        debit: debitNormal ? balance : 0,
        credit: debitNormal ? 0 : balance,
      };
    });
    const totals = rows.reduce(
      (acc, r) => {
        acc.debit += r.debit;
        acc.credit += r.credit;
        return acc;
      },
      { debit: 0, credit: 0 },
    );
    return ok(res, { rows, totals, balanced: totals.debit === totals.credit });
  },
};
