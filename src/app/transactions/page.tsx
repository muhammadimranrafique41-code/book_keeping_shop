"use client";

import type { CreateTransactionDto } from "@/api/transactionApi";
import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { useInventoryItems } from "@/hooks/useInventory";
import {
    useCancelTransaction,
    useConfirmTransaction,
    useCreateTransaction,
    useTransactions,
} from "@/hooks/useTransactions";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";
import {
    formatCurrency,
    formatDate,
    formatNumber,
    type Transaction,
    type TxnStatus,
    type TxnType
} from "@/lib/mock-data";
import { useToast } from "@/lib/toast";
import {
    ArrowDownLeft,
    ArrowUpRight,
    Calendar,
    CheckCircle2,
    Loader2,
    Plus,
    RefreshCw,
    Search,
    ShoppingCart,
    Trash2,
    Truck,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

const TYPE_META: Record<
  TxnType,
  { label: string; tone: "success" | "info" | "warning" | "danger"; icon: any }
> = {
  sale: { label: "Sale", tone: "success", icon: ArrowUpRight },
  purchase: { label: "Purchase", tone: "info", icon: Truck },
  return_sale: { label: "Sale Return", tone: "warning", icon: ArrowDownLeft },
  return_purchase: {
    label: "Purchase Return",
    tone: "warning",
    icon: ArrowDownLeft,
  },
  adjustment_in: {
    label: "Adjustment In",
    tone: "info",
    icon: RefreshCw,
  },
  adjustment_out: {
    label: "Adjustment Out",
    tone: "danger",
    icon: RefreshCw,
  },
};

const STATUS_TONE: Record<
  TxnStatus,
  "success" | "warning" | "muted" | "danger"
> = {
  confirmed: "success",
  draft: "warning",
  cancelled: "muted",
  void: "danger",
};

export default function TransactionsPage() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canCreate = hasRole("owner", "manager", "cashier");
  const canConfirm = hasRole("owner", "manager");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<Transaction | null>(null);

  // ── Data hooks ───────────────────────────────────────────────────
  const { data: result, isLoading } = useTransactions({
    page: 1,
    limit: 200,
    txnType: typeFilter !== "all" ? (typeFilter as TxnType) : undefined,
    txnStatus:
      statusFilter !== "all" ? (statusFilter as TxnStatus) : undefined,
  });

  const createMutation = useCreateTransaction();
  const confirmMutation = useConfirmTransaction();
  const cancelMutation = useCancelTransaction();

  // Client-side search on top of the list (the API filters by type/status)
  const filtered = useMemo(() => {
    const list = result?.data ?? [];
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (t) =>
        t.txnNumber.toLowerCase().includes(q) ||
        t.party.toLowerCase().includes(q),
    );
  }, [result?.data, search]);

  const today = new Date().toISOString().slice(0, 10);
  const todayTotal = (result?.data ?? [])
    .filter(
      (t) =>
        t.txnDate === today && t.txnStatus === "confirmed" && t.txnType === "sale",
    )
    .reduce((s, t) => s + t.total, 0);

  const monthTotal = (result?.data ?? [])
    .filter((t) => t.txnStatus === "confirmed" && t.txnType === "sale")
    .reduce((s, t) => s + t.total, 0);

  const draftCount = (result?.data ?? []).filter(
    (t) => t.txnStatus === "draft",
  ).length;

  return (
    <AppShell
      title="Transactions"
      subtitle="Sales, purchases, returns, and stock adjustments"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat
          label="Today's Sales"
          value={formatCurrency(todayTotal)}
          tone="text-primary"
        />
        <Stat
          label="Pending Drafts"
          value={String(draftCount)}
          tone="text-secondary-400"
        />
        <Stat
          label="Confirmed Sales"
          value={formatCurrency(monthTotal)}
          tone="text-text-primary"
        />
        <Stat
          label="Total Transactions"
          value={formatNumber(result?.meta.total ?? 0)}
          tone="text-text-primary"
        />
      </div>

      <Section
        title={`Transactions (${filtered.length})`}
        bodyClassName="p-0"
        action={
          canCreate && (
            <button
              onClick={() => setShowCreate(true)}
              className="btn-primary text-sm"
            >
              <Plus className="h-4 w-4" />
              New Transaction
            </button>
          )
        }
      >
        <div className="flex flex-col lg:flex-row gap-3 p-4 border-b border-border bg-card-2/30">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search txn number or party…"
              className="input pl-10 h-10"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input h-10 lg:w-44"
          >
            <option value="all">All types</option>
            {Object.entries(TYPE_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input h-10 lg:w-36"
          >
            <option value="all">All status</option>
            <option value="draft">Draft</option>
            <option value="confirmed">Confirmed</option>
            <option value="void">Void</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
                <th className="table-cell">Txn #</th>
                <th className="table-cell">Type</th>
                <th className="table-cell">Date</th>
                <th className="table-cell">Party</th>
                <th className="table-cell text-right">Items</th>
                <th className="table-cell text-right">Total</th>
                <th className="table-cell">Status</th>
                <th className="table-cell">Created By</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-16 text-center text-text-secondary"
                  >
                    <ShoppingCart className="h-10 w-10 mx-auto text-text-muted/40 mb-2" />
                    <p className="text-sm">
                      No transactions match your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const meta = TYPE_META[t.txnType];
                  const Icon = meta.icon;
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSelected(t)}
                      className="border-b border-border/60 hover:bg-card-2/40 cursor-pointer transition-colors"
                    >
                      <td className="table-cell">
                        <code className="text-xs font-semibold text-primary tabular">
                          {t.txnNumber}
                        </code>
                      </td>
                      <td className="table-cell">
                        <span className="inline-flex items-center gap-2 text-sm">
                          <span
                            className={cn(
                              "rounded-md p-1",
                              meta.tone === "success" &&
                                "bg-success/10 text-success",
                              meta.tone === "info" &&
                                "bg-secondary/10 text-secondary-400",
                              meta.tone === "warning" &&
                                "bg-primary/10 text-primary",
                              meta.tone === "danger" &&
                                "bg-danger/10 text-danger",
                            )}
                          >
                            <Icon className="h-3 w-3" />
                          </span>
                          {meta.label}
                        </span>
                      </td>
                      <td className="table-cell text-sm text-text-secondary tabular">
                        {formatDate(t.txnDate)}
                      </td>
                      <td className="table-cell">
                        <p className="text-sm font-medium">{t.party}</p>
                        <p className="text-[11px] text-text-muted capitalize">
                          {t.partyType}
                        </p>
                      </td>
                      <td className="table-cell text-right tabular text-sm">
                        {t.itemCount}
                      </td>
                      <td className="table-cell text-right tabular">
                        <p className="text-sm font-semibold">
                          {formatCurrency(t.total)}
                        </p>
                        <p className="text-[10px] text-text-muted">
                          +tax {formatCurrency(t.tax)}
                        </p>
                      </td>
                      <td className="table-cell">
                        <StatusBadge tone={STATUS_TONE[t.txnStatus]}>
                          {t.txnStatus}
                        </StatusBadge>
                      </td>
                      <td className="table-cell text-xs text-text-secondary">
                        {t.createdBy}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Section>

      {selected && (
        <TxnDetailModal
          txn={selected}
          canConfirm={canConfirm}
          onClose={() => setSelected(null)}
          onConfirm={async () => {
            try {
              await confirmMutation.mutateAsync(selected.id);
              toast.push({
                tone: "success",
                title: "Transaction confirmed",
                body: `${selected.txnNumber} — stock and ledger updated.`,
              });
              setSelected(null);
            } catch (err) {
              toast.push({
                tone: "error",
                title: "Could not confirm",
                body: err instanceof Error ? err.message : "Unknown error",
              });
            }
          }}
          onCancel={async () => {
            try {
              await cancelMutation.mutateAsync(selected.id);
              toast.push({
                tone: "success",
                title: "Draft cancelled",
                body: selected.txnNumber,
              });
              setSelected(null);
            } catch (err) {
              toast.push({
                tone: "error",
                title: "Could not cancel",
                body: err instanceof Error ? err.message : "Unknown error",
              });
            }
          }}
          isPending={confirmMutation.isPending || cancelMutation.isPending}
        />
      )}

      {showCreate && canCreate && (
        <NewTxnModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (dto) => {
            const txn = await createMutation.mutateAsync(dto);
            toast.push({
              tone: "success",
              title: "Draft saved",
              body: `${txn.txnNumber} — confirm it to commit stock & ledger.`,
            });
            setShowCreate(false);
          }}
          isPending={createMutation.isPending}
        />
      )}
    </AppShell>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="surface p-4">
      <p className="text-xs uppercase tracking-wider text-text-muted">
        {label}
      </p>
      <p className={cn("font-display text-2xl font-bold tabular mt-1", tone)}>
        {value}
      </p>
    </div>
  );
}

function TxnDetailModal({
  txn,
  canConfirm,
  onClose,
  onConfirm,
  onCancel,
  isPending,
}: {
  txn: Transaction;
  canConfirm: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  onCancel: () => Promise<void>;
  isPending: boolean;
}) {
  const meta = TYPE_META[txn.txnType];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl surface fade-in max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 border-b border-border bg-surface/95 backdrop-blur-xl z-10">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/15 p-2 ring-1 ring-primary/30">
              <meta.icon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted">
                {meta.label}
              </p>
              <h3 className="font-display text-lg font-semibold">
                {txn.txnNumber}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <KV
              label="Status"
              value={
                <StatusBadge tone={STATUS_TONE[txn.txnStatus]}>
                  {txn.txnStatus}
                </StatusBadge>
              }
            />
            <KV label="Date" value={formatDate(txn.txnDate)} />
            <KV label="Party" value={txn.party} />
            <KV label="Created By" value={txn.createdBy} />
          </div>

          <div className="surface-2 p-4">
            <p className="text-xs uppercase tracking-wider text-text-muted mb-3">
              Financial Summary
            </p>
            <dl className="space-y-2 text-sm">
              <Row label="Subtotal" value={formatCurrency(txn.subtotal)} />
              <Row label="Tax" value={formatCurrency(txn.tax)} />
              <div className="divider my-2" />
              <Row
                label="Total"
                value={formatCurrency(txn.total)}
                emphasize
              />
            </dl>
          </div>

          {txn.txnStatus === "draft" && canConfirm && (
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={onCancel}
                disabled={isPending}
                className="btn-secondary"
              >
                Cancel Draft
              </button>
              <button
                onClick={onConfirm}
                disabled={isPending}
                className="btn-primary"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Confirm Transaction
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KV({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="surface-2 p-3">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">
        {label}
      </p>
      <div className="text-sm font-medium mt-0.5">{value}</div>
    </div>
  );
}

function Row({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex justify-between items-center">
      <dt
        className={cn(
          "text-text-secondary",
          emphasize &&
            "text-text-primary font-semibold uppercase text-xs tracking-wider",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "tabular",
          emphasize
            ? "font-display text-2xl font-bold text-primary"
            : "font-medium",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

// ── New Transaction modal ─────────────────────────────────────────────
//
// Pulls real inventory items via useInventoryItems so the dropdown reflects
// what's actually in the database. Lines are managed locally — Add Line
// duplicates the last line, each line has its own id so React's key works.
// On submit, we POST the fully-typed CreateTransactionDto to the backend.

interface FormLine {
  id: number;
  inventoryItemId: string;
  quantity: number;
  unitPrice: number;
}

let lineIdSeq = 1;

function NewTxnModal({
  onClose,
  onSubmit,
  isPending,
}: {
  onClose: () => void;
  onSubmit: (dto: CreateTransactionDto) => Promise<void>;
  isPending: boolean;
}) {
  const { data: itemsResult, isLoading } = useInventoryItems({
    page: 1,
    limit: 200,
    status: "active",
    sortBy: "name",
    sortOrder: "asc",
  });
  const inventory = itemsResult?.data ?? [];
  // We need item ids for the API but the demo InventoryItem doesn't carry the
  // id of a category. Fortunately each item already has a top-level `id`.

  const [type, setType] = useState<TxnType>("sale");
  const [txnDate, setTxnDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<FormLine[]>([
    { id: lineIdSeq++, inventoryItemId: "", quantity: 1, unitPrice: 0 },
  ]);
  const [error, setError] = useState<string | null>(null);

  const updateLine = (id: number, patch: Partial<FormLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    );
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      { id: lineIdSeq++, inventoryItemId: "", quantity: 1, unitPrice: 0 },
    ]);
  };

  const removeLine = (id: number) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  // When you pick an item, prefill its price so most of the time you don't
  // have to type anything.
  const handleItemPick = (lineId: number, itemId: string) => {
    const item = inventory.find((i) => i.id === itemId);
    if (!item) {
      updateLine(lineId, { inventoryItemId: itemId });
      return;
    }
    updateLine(lineId, {
      inventoryItemId: itemId,
      // For purchases use cost price; for sales use selling price.
      unitPrice: type === "purchase" ? item.costPrice : item.sellingPrice,
    });
  };

  const lineTotals = lines.map((l) => l.quantity * l.unitPrice);
  const subtotal = lineTotals.reduce((s, n) => s + n, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validation up front so users see the issue immediately.
    const cleanLines = lines.filter((l) => l.inventoryItemId);
    if (cleanLines.length === 0) {
      setError("Add at least one line item with a selected product.");
      return;
    }
    for (const l of cleanLines) {
      if (l.quantity <= 0) {
        setError("Quantity must be greater than zero on every line.");
        return;
      }
      if (l.unitPrice < 0) {
        setError("Unit price cannot be negative.");
        return;
      }
    }

    const dto: CreateTransactionDto = {
      txnType: type,
      txnDate,
      referenceNo: referenceNo || undefined,
      partyType:
        type === "purchase" || type === "return_purchase"
          ? "supplier"
          : "customer",
      paidAmount: 0,
      notes: notes || undefined,
      lines: cleanLines.map((l) => ({
        inventoryItemId: l.inventoryItemId,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        discountPct: 0,
      })),
    };

    try {
      await onSubmit(dto);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save draft");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-3xl surface fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-text-muted">
              New transaction
            </p>
            <h3 className="font-display text-lg font-semibold">
              Create draft
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {(["sale", "purchase"] as TxnType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left transition",
                  type === t
                    ? "border-primary/60 bg-primary/10"
                    : "border-border bg-card-2 hover:border-border-2",
                )}
              >
                <div
                  className={cn(
                    "rounded-lg p-2",
                    type === t
                      ? "bg-primary/20 text-primary"
                      : "bg-bg/60 text-text-secondary",
                  )}
                >
                  {t === "sale" ? (
                    <ShoppingCart className="h-4 w-4" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="font-semibold capitalize">{t}</p>
                  <p className="text-xs text-text-muted">
                    {t === "sale"
                      ? "Stock-out, revenue"
                      : "Stock-in, payable"}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Reference No.</label>
              <input
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder={
                  type === "purchase" ? "Supplier invoice #" : "PO #"
                }
                className="input h-10"
              />
            </div>
            <div>
              <label className="label">Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="date"
                  value={txnDate}
                  onChange={(e) => setTxnDate(e.target.value)}
                  required
                  className="input pl-10 h-10"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-text-muted mb-2">
              Line Items
            </p>
            <div className="surface-2 p-3 space-y-2">
              <div className="grid grid-cols-12 gap-2 text-[10px] uppercase tracking-wider text-text-muted px-2">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-2 text-right">Price</span>
                <span className="col-span-2 text-right">Total</span>
              </div>
              {lines.map((l, idx) => (
                <div
                  key={l.id}
                  className="grid grid-cols-12 gap-2 items-center text-sm"
                >
                  <select
                    value={l.inventoryItemId}
                    onChange={(e) => handleItemPick(l.id, e.target.value)}
                    className="input col-span-6 h-9 text-xs"
                    required
                  >
                    <option value="">
                      {isLoading ? "Loading inventory…" : "Select item…"}
                    </option>
                    {inventory.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.sku} — {i.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={l.quantity}
                    onChange={(e) =>
                      updateLine(l.id, {
                        quantity: Number(e.target.value || 0),
                      })
                    }
                    className="input col-span-2 h-9 text-right tabular"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={l.unitPrice}
                    onChange={(e) =>
                      updateLine(l.id, {
                        unitPrice: Number(e.target.value || 0),
                      })
                    }
                    className="input col-span-2 h-9 text-right tabular"
                  />
                  <div className="col-span-2 flex items-center gap-1 justify-end">
                    <span className="text-sm tabular text-text-secondary flex-1 text-right">
                      {formatCurrency(lineTotals[idx] ?? 0)}
                    </span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(l.id)}
                        aria-label="Remove line"
                        className="rounded-md p-1 text-text-muted hover:text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addLine}
                className="btn-ghost w-full justify-center text-xs h-8 mt-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add line
              </button>
            </div>
          </div>

          <div>
            <label className="label">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="input"
              placeholder="Any internal note about this transaction"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-card-2/50 px-4 py-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted">
                Subtotal (before tax)
              </p>
              <p className="font-display text-xl font-bold tabular text-primary">
                {formatCurrency(subtotal)}
              </p>
            </div>
            <p className="text-xs text-text-secondary max-w-xs text-right">
              Tax and ledger entries will be calculated when you confirm the draft.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div className="flex justify-between items-center pt-2 border-t border-border">
            <p className="text-xs text-text-secondary">
              Saved as{" "}
              <span className="text-primary font-semibold">draft</span>{" "}
              until confirmed.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Save Draft
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
