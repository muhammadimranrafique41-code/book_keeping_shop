import type { Request, Response } from "express";
import { LedgerEntry } from "../models";
import { transactionRepository } from "../repositories/transaction.repository";
import { transactionService } from "../services/transaction.service";
import { ApiError } from "../utils/ApiError";
import { buildMeta } from "../utils/pagination";
import { created, ok } from "../utils/response";

export const transactionController = {
  async list(req: Request, res: Response) {
    const q =
      ((req as Request & { parsedQuery: any }).parsedQuery) ?? {
        page: 1,
        limit: 50,
      };
    const { rows, total } = await transactionRepository.list(q);
    return ok(res, rows, undefined, buildMeta(q.page, q.limit, total));
  },

  async getOne(req: Request, res: Response) {
    const txn = await transactionRepository.findById(req.params.id);
    if (!txn) throw ApiError.notFound("Transaction not found");
    return ok(res, txn);
  },

  async create(req: Request, res: Response) {
    const txn = await transactionService.createDraft(req.body, req.user!.id);
    return created(res, txn, "Draft transaction created");
  },

  async confirm(req: Request, res: Response) {
    const txn = await transactionService.confirmTransaction(
      req.params.id,
      req.user!.id,
    );
    return ok(res, txn, "Transaction confirmed");
  },

  async cancel(req: Request, res: Response) {
    const txn = await transactionService.cancelDraft(req.params.id);
    return ok(res, txn, "Transaction cancelled");
  },

  async void(req: Request, res: Response) {
    const reason = req.body.reason as string;
    const txn = await transactionService.voidTransaction(
      req.params.id,
      req.user!.id,
      reason,
    );
    return ok(res, txn, "Transaction voided");
  },

  async ledger(req: Request, res: Response) {
    const entries = await LedgerEntry.findAll({
      where: { transactionId: req.params.id },
      order: [["createdAt", "ASC"]],
    });
    return ok(res, entries);
  },
};
