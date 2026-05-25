"use client";

import { AppShell } from "@/components/layout/app-shell";
import { KpiCard } from "@/components/ui/kpi-card";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import {
    CATEGORY_REVENUE,
    formatCurrency,
    formatDate,
    formatNumber,
    INVENTORY,
    SALES_TREND_30D,
    TOP_ITEMS,
    TRANSACTIONS
} from "@/lib/mock-data";
import {
    AlertTriangle,
    ArrowRight,
    Box,
    ChevronRight,
    PackageSearch,
    Receipt,
    TrendingUp,
    Wallet
} from "lucide-react";
import Link from "next/link";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const sparkSales = SALES_TREND_30D.slice(-12).map((d) => d.sales);
const sparkTxns = SALES_TREND_30D.slice(-12).map(() =>
  Math.round(40 + Math.random() * 20),
);

export default function DashboardPage() {
  const lowStock = INVENTORY.filter(
    (i) => i.quantityOnHand <= i.reorderLevel && i.status === "active",
  );
  const totalInventoryValue = INVENTORY.reduce(
    (sum, i) => sum + i.quantityOnHand * i.costPrice,
    0,
  );
  const totalSku = INVENTORY.length;
  const todaySales = SALES_TREND_30D[SALES_TREND_30D.length - 1].sales;

  return (
    <AppShell
      title="Dashboard"
      subtitle="Live overview of inventory, sales, and ledger health"
    >
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Today's Revenue"
          value={formatCurrency(todaySales)}
          delta={12.4}
          deltaLabel="vs yesterday"
          icon={Wallet}
          accent="amber"
          spark={sparkSales}
        />
        <KpiCard
          label="Inventory Value"
          value={formatCurrency(totalInventoryValue)}
          delta={3.8}
          deltaLabel="this month"
          icon={Box}
          accent="sky"
          spark={[120, 122, 121, 124, 126, 128, 127, 130, 132, 134, 135, 138]}
        />
        <KpiCard
          label="Active SKUs"
          value={formatNumber(totalSku)}
          delta={2.1}
          deltaLabel="net new"
          icon={PackageSearch}
          accent="teal"
          spark={[18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18]}
        />
        <KpiCard
          label="Today's Transactions"
          value="42"
          delta={-4.2}
          deltaLabel="vs yesterday"
          icon={Receipt}
          accent="violet"
          spark={sparkTxns}
        />
      </div>

      {/* Low stock banner */}
      {lowStock.length > 0 && (
        <div className="surface mb-6 p-4 border-l-4 border-l-primary fade-in">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/15 p-2.5 ring-1 ring-primary/30">
              <AlertTriangle className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display text-base font-semibold">
                  {lowStock.length} items below reorder level
                </h3>
                <StatusBadge tone="warning" dot={false}>
                  Action required
                </StatusBadge>
              </div>
              <p className="text-sm text-text-secondary mt-1">
                {lowStock
                  .slice(0, 3)
                  .map((i) => i.name)
                  .join(", ")}
                {lowStock.length > 3 && ` and ${lowStock.length - 3} more`}.
                Consider raising purchase orders.
              </p>
            </div>
            <Link
              href="/inventory?lowStock=true"
              className="btn-secondary shrink-0"
            >
              Review
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Sales chart */}
        <Section
          title="Revenue & Purchases"
          subtitle="30-day rolling cash flow"
          className="xl:col-span-2"
          action={
            <div className="flex items-center gap-2">
              <span className="chip text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Sales
              </span>
              <span className="chip text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-secondary-400" />
                Purchases
              </span>
            </div>
          }
        >
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={SALES_TREND_30D}
                margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gPurc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  interval={3}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickFormatter={(v) => `Rs ${(v / 1000).toFixed(1)}k`}
                />
                <Tooltip
                  contentStyle={{
                    background: "#111d33",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    color: "#f1f5f9",
                    fontSize: 12,
                  }}
                  cursor={{ stroke: "#f59e0b", strokeWidth: 1 }}
                  formatter={(v: number) => formatCurrency(v)}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fill="url(#gSales)"
                />
                <Area
                  type="monotone"
                  dataKey="purchases"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#gPurc)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Section>

        {/* Category mix donut */}
        <Section
          title="Revenue by Category"
          subtitle="Past 30 days"
          action={<span className="chip">Live</span>}
        >
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={CATEGORY_REVENUE}
                  dataKey="revenue"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  stroke="none"
                >
                  {CATEGORY_REVENUE.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "#111d33",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    color: "#f1f5f9",
                    fontSize: 12,
                  }}
                  formatter={(v: number) => formatCurrency(v)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {CATEGORY_REVENUE.slice(0, 4).map((c) => (
              <div
                key={c.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="text-text-secondary">{c.name}</span>
                </div>
                <span className="font-semibold tabular">
                  {formatCurrency(c.revenue)}
                </span>
              </div>
            ))}
          </div>
        </Section>

        {/* Top items */}
        <Section
          title="Top Sellers"
          subtitle="By units this month"
          className="xl:col-span-2"
        >
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={TOP_ITEMS}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                  width={150}
                />
                <Tooltip
                  contentStyle={{
                    background: "#111d33",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    color: "#f1f5f9",
                    fontSize: 12,
                  }}
                  cursor={{ fill: "rgba(245,158,11,0.06)" }}
                />
                <Bar dataKey="units" fill="#f59e0b" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>

        {/* Recent activity */}
        <Section
          title="Recent Activity"
          action={
            <Link
              href="/transactions"
              className="text-xs text-primary hover:underline inline-flex items-center gap-1"
            >
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          }
        >
          <ul className="space-y-3">
            {TRANSACTIONS.slice(0, 6).map((t) => (
              <li
                key={t.id}
                className="flex items-center gap-3 group"
              >
                <div
                  className={`shrink-0 h-8 w-8 rounded-lg grid place-items-center text-xs font-bold ${
                    t.txnType.startsWith("sale") ||
                    t.txnType === "return_purchase"
                      ? "bg-success/10 text-success"
                      : t.txnType === "purchase"
                        ? "bg-secondary/10 text-secondary-400"
                        : "bg-primary/10 text-primary"
                  }`}
                >
                  {t.txnType.startsWith("sale")
                    ? "S"
                    : t.txnType === "purchase"
                      ? "P"
                      : "A"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.party}</p>
                  <p className="text-[11px] text-text-muted truncate">
                    {t.txnNumber} · {t.itemCount} items
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular">
                    {formatCurrency(t.total)}
                  </p>
                  <p className="text-[11px] text-text-muted">{formatDate(t.txnDate)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        {/* Quick stats footer */}
        <div className="xl:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Net Margin", value: "37.4%", trend: "+2.1pp" },
            { label: "Avg Order", value: "$112.40", trend: "+$4.10" },
            { label: "Outstanding A/R", value: "$18,420", trend: "12 invoices" },
            { label: "Outstanding A/P", value: "$55,462", trend: "8 bills" },
          ].map((s) => (
            <div key={s.label} className="surface-2 p-4 fade-in">
              <p className="text-[10px] uppercase tracking-wider text-text-muted">
                {s.label}
              </p>
              <p className="font-display text-xl font-bold mt-1 tabular">
                {s.value}
              </p>
              <p className="text-[11px] text-success mt-1 inline-flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {s.trend}
              </p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
