"use client";

import {
    TRANSACTIONS,
    type Transaction,
    type TxnStatus,
    type TxnType,
} from "@/lib/mock-data";
import { apiClient, unwrap } from "./axiosClient";

export interface TransactionListQuery {
  page?: number;
  limit?: number;
  txnType?: TxnType;
  txnStatus?: TxnStatus;
  fromDate?: string;
  toDate?: string;
}

export interface TransactionLineDto {
  inventoryItemId: string;
  quantity: number;
  unitPrice: number;
  discountPct?: number;
  notes?: string;
}

export interface CreateTransactionDto {
  txnType: TxnType;
  txnDate: string; // YYYY-MM-DD
  referenceNo?: string;
  partyId?: string | null;
  partyType?: "supplier" | "customer" | null;
  paidAmount?: number;
  notes?: string;
  lines: TransactionLineDto[];
}

interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const DEMO_MODE = !process.env.NEXT_PUBLIC_API_URL;

// ── Backend → frontend row normaliser ─────────────────────────────────
//
// The Sequelize backend returns:
//   - txn_number → txnNumber, etc. (camelCase via Sequelize attribute aliases,
//     but also raw snake_case duplicates because of `underscored: true`)
//   - NUMERIC columns as strings ("166.73")
//   - txnDate as a "YYYY-MM-DD" string (DATEONLY)
//
// The page renders against the flat mock shape, so we collapse to that.

interface RawApiTxn {
  id: string;
  txnNumber: string;
  txnType: TxnType;
  txnStatus: TxnStatus;
  txnDate: string;
  referenceNo?: string | null;
  partyId?: string | null;
  partyType?: "supplier" | "customer" | null;
  subtotal?: number | string;
  taxAmount?: number | string;
  discountAmount?: number | string;
  totalAmount?: number | string;
  paidAmount?: number | string;
  notes?: string | null;
  createdBy?: string;
  creator?: { fullName?: string; full_name?: string } | null;
  lines?: Array<{
    id: string;
    inventoryItemId: string;
    quantity: number | string;
    unitPrice: number | string;
    lineTotal: number | string;
    item?: { name?: string; sku?: string } | null;
  }>;
}

function num(v: number | string | null | undefined, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeTxn(raw: RawApiTxn): Transaction {
  const partyName =
    raw.partyType === "supplier"
      ? "Supplier" // we don't fetch the supplier eagerly; show a friendly placeholder
      : raw.partyType === "customer"
        ? "Customer"
        : raw.notes
          ? raw.notes.slice(0, 40)
          : "—";

  return {
    id: raw.id,
    txnNumber: raw.txnNumber,
    txnType: raw.txnType,
    txnStatus: raw.txnStatus,
    txnDate: (raw.txnDate ?? "").slice(0, 10),
    party: partyName,
    partyType:
      raw.partyType ??
      (raw.txnType === "purchase" || raw.txnType === "return_purchase"
        ? "supplier"
        : "customer"),
    itemCount: raw.lines?.length ?? 0,
    subtotal: num(raw.subtotal),
    tax: num(raw.taxAmount),
    total: num(raw.totalAmount),
    createdBy:
      raw.creator?.fullName ?? raw.creator?.full_name ?? raw.createdBy ?? "—",
  };
}

export const transactionApi = {
  async list(
    query: TransactionListQuery = {},
  ): Promise<PaginatedResult<Transaction>> {
    if (DEMO_MODE) return demoList(query);

    const { data, meta } = await unwrap<RawApiTxn[]>(
      apiClient.get("/transactions", { params: query }),
    );
    return {
      data: data.map(normalizeTxn),
      meta: {
        page: meta?.page ?? 1,
        limit: meta?.limit ?? 50,
        total: meta?.total ?? data.length,
        totalPages: meta?.totalPages ?? 1,
      },
    };
  },

  async getById(id: string): Promise<Transaction> {
    if (DEMO_MODE) {
      const found = TRANSACTIONS.find((t) => t.id === id);
      if (!found) throw new Error("Transaction not found");
      return found;
    }
    const { data } = await unwrap<RawApiTxn>(
      apiClient.get(`/transactions/${id}`),
    );
    return normalizeTxn(data);
  },

  async create(dto: CreateTransactionDto): Promise<Transaction> {
    if (DEMO_MODE) {
      // Local-only fake create so the demo flow still finishes.
      const txn: Transaction = {
        id: `t-demo-${Date.now()}`,
        txnNumber: `BKS-${dto.txnType.toUpperCase().slice(0, 4)}-${Date.now()
          .toString()
          .slice(-6)}`,
        txnType: dto.txnType,
        txnStatus: "draft",
        txnDate: dto.txnDate,
        party: dto.partyType ?? "customer",
        partyType: dto.partyType ?? "customer",
        itemCount: dto.lines.length,
        subtotal: dto.lines.reduce(
          (s, l) => s + l.quantity * l.unitPrice,
          0,
        ),
        tax: 0,
        total: dto.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0),
        createdBy: "Demo User",
      };
      TRANSACTIONS.unshift(txn);
      return txn;
    }
    const { data } = await unwrap<RawApiTxn>(
      apiClient.post("/transactions", dto),
    );
    return normalizeTxn(data);
  },

  async confirm(id: string): Promise<Transaction> {
    if (DEMO_MODE) {
      const t = TRANSACTIONS.find((x) => x.id === id);
      if (!t) throw new Error("Transaction not found");
      t.txnStatus = "confirmed";
      return t;
    }
    const { data } = await unwrap<RawApiTxn>(
      apiClient.post(`/transactions/${id}/confirm`),
    );
    return normalizeTxn(data);
  },

  async cancel(id: string): Promise<Transaction> {
    if (DEMO_MODE) {
      const t = TRANSACTIONS.find((x) => x.id === id);
      if (!t) throw new Error("Transaction not found");
      t.txnStatus = "cancelled";
      return t;
    }
    const { data } = await unwrap<RawApiTxn>(
      apiClient.post(`/transactions/${id}/cancel`),
    );
    return normalizeTxn(data);
  },
};

// ── Demo-mode list filtering ──────────────────────────────────────────
function demoList(
  q: TransactionListQuery,
): Promise<PaginatedResult<Transaction>> {
  let list = [...TRANSACTIONS];
  if (q.txnType) list = list.filter((t) => t.txnType === q.txnType);
  if (q.txnStatus) list = list.filter((t) => t.txnStatus === q.txnStatus);
  if (q.fromDate) list = list.filter((t) => t.txnDate >= q.fromDate!);
  if (q.toDate) list = list.filter((t) => t.txnDate <= q.toDate!);

  const page = q.page ?? 1;
  const limit = q.limit ?? 50;
  const total = list.length;
  const start = (page - 1) * limit;
  const slice = list.slice(start, start + limit);
  return Promise.resolve({
    data: slice,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}
