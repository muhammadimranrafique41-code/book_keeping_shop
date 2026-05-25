"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import {
    ACCOUNTS,
    formatCurrency,
    formatDate,
    LEDGER_ENTRIES,
    type Account
} from "@/lib/mock-data";
import {
    ArrowDownRight,
    ArrowUpRight,
    Lock,
    Scale,
    ScrollText,
    Search
} from "lucide-react";
import { useMemo, useState } from "react";

const TYPE_TONE: Record<
  Account["type"],
  "success" | "warning" | "info" | "danger" | "muted"
> = {
  asset: "success",
  liability: "warning",
  equity: "info",
  revenue: "success",
  expense: "danger",
};

export default function LedgerPage() {
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"entries" | "accounts" | "trial">(
    "entries",
  );

  const totalDebits = LEDGER_ENTRIES.reduce((s, e) => s + e.amount, 0);
  const totalCredits = totalDebits; // double-entry balanced

  const filteredEntries = useMemo(() => {
    if (!search.trim()) return LEDGER_ENTRIES;
    const q = search.toLowerCase();
    return LEDGER_ENTRIES.filter(
      (e) =>
        e.description.toLowerCase().includes(q) ||
        e.txnNumber.toLowerCase().includes(q) ||
        e.debitAccount.toLowerCase().includes(q) ||
        e.creditAccount.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <AppShell
      title="Ledger"
      subtitle="Append-only double-entry journal · trial balance · accounts"
      requireRoles={["owner", "manager", "auditor"]}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatTile
          label="Total Debits"
          value={formatCurrency(totalDebits)}
          tone="text-success"
          icon={ArrowDownRight}
        />
        <StatTile
          label="Total Credits"
          value={formatCurrency(totalCredits)}
          tone="text-danger"
          icon={ArrowUpRight}
        />
        <StatTile
          label="Balance Check"
          value="Balanced"
          tone="text-success"
          icon={Scale}
        />
        <StatTile
          label="Journal Entries"
          value={String(LEDGER_ENTRIES.length)}
          tone="text-text-primary"
          icon={ScrollText}
        />
      </div>

      <div className="flex items-center gap-1 mb-4 surface-2 p-1 inline-flex">
        {[
          { id: "entries", label: "Journal Entries" },
          { id: "accounts", label: "Chart of Accounts" },
          { id: "trial", label: "Trial Balance" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setView(tab.id as typeof view)}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              view === tab.id
                ? "bg-primary/15 text-primary"
                : "text-text-secondary hover:text-text-primary",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === "entries" && (
        <Section
          title={`Journal entries (${filteredEntries.length})`}
          subtitle="Append-only — entries cannot be edited or deleted"
          bodyClassName="p-0"
          action={
            <span className="chip text-text-secondary">
              <Lock className="h-3 w-3" />
              Immutable
            </span>
          }
        >
          <div className="p-4 border-b border-border bg-card-2/30">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entries by description, txn, or account…"
                className="input pl-10 h-10"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
                  <th className="table-cell">Date</th>
                  <th className="table-cell">Reference</th>
                  <th className="table-cell">Description</th>
                  <th className="table-cell">Debit</th>
                  <th className="table-cell">Credit</th>
                  <th className="table-cell text-right">Amount</th>
                  <th className="table-cell">By</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((e) => (
                  <tr
                    key={e.id}
                    className="border-b border-border/60 hover:bg-card-2/40 transition-colors"
                  >
                    <td className="table-cell text-text-secondary text-sm tabular">
                      {formatDate(e.date)}
                    </td>
                    <td className="table-cell">
                      <code className="text-xs text-primary font-semibold tabular">
                        {e.reference}
                      </code>
                    </td>
                    <td className="table-cell text-sm">{e.description}</td>
                    <td className="table-cell">
                      <span className="text-success text-sm font-medium">
                        ↓ {e.debitAccount}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className="text-danger text-sm font-medium">
                        ↑ {e.creditAccount}
                      </span>
                    </td>
                    <td className="table-cell text-right font-display text-base font-bold tabular text-text-primary">
                      {formatCurrency(e.amount)}
                    </td>
                    <td className="table-cell text-xs text-text-secondary">
                      {e.createdBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {view === "accounts" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(["asset", "liability", "equity", "revenue", "expense"] as Account["type"][]).map(
            (group) => {
              const accs = ACCOUNTS.filter((a) => a.type === group);
              const groupTotal = accs.reduce((s, a) => s + a.balance, 0);
              return (
                <Section
                  key={group}
                  title={group.charAt(0).toUpperCase() + group.slice(1) + " Accounts"}
                  subtitle={`Total: ${formatCurrency(groupTotal)}`}
                  bodyClassName="p-0"
                  action={
                    <StatusBadge tone={TYPE_TONE[group]} dot={false}>
                      {accs.length}
                    </StatusBadge>
                  }
                >
                  <ul className="divide-y divide-border">
                    {accs.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-center justify-between px-5 py-3 hover:bg-card-2/40 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <code className="text-[11px] text-primary font-semibold tabular w-12">
                            {a.code}
                          </code>
                          <div>
                            <p className="text-sm font-medium">{a.name}</p>
                            {a.isSystem && (
                              <p className="text-[10px] text-text-muted inline-flex items-center gap-1">
                                <Lock className="h-2.5 w-2.5" /> System
                              </p>
                            )}
                          </div>
                        </div>
                        <p
                          className={cn(
                            "tabular text-sm font-semibold",
                            group === "expense"
                              ? "text-danger"
                              : group === "asset" || group === "revenue"
                                ? "text-success"
                                : "text-text-primary",
                          )}
                        >
                          {formatCurrency(a.balance)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </Section>
              );
            },
          )}
        </div>
      )}

      {view === "trial" && <TrialBalance />}
    </AppShell>
  );
}

function StatTile({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  tone: string;
  icon: any;
}) {
  return (
    <div className="surface p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-text-muted">
            {label}
          </p>
          <p className={cn("font-display text-2xl font-bold tabular mt-1", tone)}>
            {value}
          </p>
        </div>
        <div className="rounded-lg bg-card-2 p-2 ring-1 ring-border">
          <Icon className="h-4 w-4 text-text-secondary" />
        </div>
      </div>
    </div>
  );
}

function TrialBalance() {
  // Simulated trial balance — debits and credits derived per account type
  const rows = ACCOUNTS.map((a) => {
    const isDebitNormal = a.type === "asset" || a.type === "expense";
    return {
      ...a,
      debit: isDebitNormal ? a.balance : 0,
      credit: !isDebitNormal ? a.balance : 0,
    };
  });
  const totalDr = rows.reduce((s, r) => s + r.debit, 0);
  const totalCr = rows.reduce((s, r) => s + r.credit, 0);

  return (
    <Section
      title="Trial Balance"
      subtitle="As of May 25, 2026"
      bodyClassName="p-0"
      action={
        totalDr === totalCr ? (
          <StatusBadge tone="success">Balanced</StatusBadge>
        ) : (
          <StatusBadge tone="danger">Out of balance</StatusBadge>
        )
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
              <th className="table-cell">Code</th>
              <th className="table-cell">Account</th>
              <th className="table-cell">Type</th>
              <th className="table-cell text-right">Debit</th>
              <th className="table-cell text-right">Credit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className="border-b border-border/60 hover:bg-card-2/40 transition-colors"
              >
                <td className="table-cell">
                  <code className="text-xs text-primary font-semibold tabular">
                    {r.code}
                  </code>
                </td>
                <td className="table-cell text-sm font-medium">{r.name}</td>
                <td className="table-cell">
                  <StatusBadge tone={TYPE_TONE[r.type]} dot={false}>
                    {r.type}
                  </StatusBadge>
                </td>
                <td className="table-cell text-right tabular">
                  {r.debit > 0 ? (
                    <span className="text-success font-semibold">
                      {formatCurrency(r.debit)}
                    </span>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </td>
                <td className="table-cell text-right tabular">
                  {r.credit > 0 ? (
                    <span className="text-danger font-semibold">
                      {formatCurrency(r.credit)}
                    </span>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            <tr className="bg-card-2/60 border-t-2 border-primary/30">
              <td className="table-cell" colSpan={3}>
                <span className="font-display text-base font-bold uppercase tracking-wider">
                  Totals
                </span>
              </td>
              <td className="table-cell text-right">
                <span className="font-display text-lg font-bold tabular text-success">
                  {formatCurrency(totalDr)}
                </span>
              </td>
              <td className="table-cell text-right">
                <span className="font-display text-lg font-bold tabular text-danger">
                  {formatCurrency(totalCr)}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Section>
  );
}
