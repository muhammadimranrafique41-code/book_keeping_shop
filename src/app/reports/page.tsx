"use client";

import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import {
    CATEGORIES,
    CATEGORY_REVENUE,
    formatCurrency,
    INVENTORY,
    PROFIT_LOSS_MONTHLY,
    TOP_ITEMS,
} from "@/lib/mock-data";
import {
    AlertTriangle,
    Calendar,
    Download,
    FileSpreadsheet,
    Printer,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import { useState } from "react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

export default function ReportsPage() {
  const [range, setRange] = useState("30d");

  const totalRevenue = PROFIT_LOSS_MONTHLY.reduce(
    (s, m) => s + m.revenue,
    0,
  );
  const totalExpenses = PROFIT_LOSS_MONTHLY.reduce(
    (s, m) => s + m.expenses,
    0,
  );
  const totalProfit = totalRevenue - totalExpenses;
  const margin = (totalProfit / totalRevenue) * 100;

  const inventoryValuationCost = INVENTORY.reduce(
    (s, i) => s + i.quantityOnHand * i.costPrice,
    0,
  );
  const inventoryValuationRetail = INVENTORY.reduce(
    (s, i) => s + i.quantityOnHand * i.sellingPrice,
    0,
  );

  const lowStockItems = INVENTORY.filter(
    (i) => i.quantityOnHand <= i.reorderLevel && i.status === "active",
  );

  return (
    <AppShell
      title="Reports"
      subtitle="P&L · Inventory valuation · Sales · Stock movement"
      requireRoles={["owner", "manager", "auditor"]}
    >
      {/* Range selector + actions */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6 items-stretch sm:items-center justify-between">
        <div className="surface-2 p-1 inline-flex">
          {[
            { id: "7d", label: "7 days" },
            { id: "30d", label: "30 days" },
            { id: "90d", label: "Quarter" },
            { id: "ytd", label: "YTD" },
            { id: "12m", label: "12 months" },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                range === r.id
                  ? "bg-primary/15 text-primary"
                  : "text-text-secondary hover:text-text-primary",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-sm">
            <Calendar className="h-4 w-4" />
            Custom range
          </button>
          <button className="btn-secondary text-sm">
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button className="btn-primary text-sm">
            <Download className="h-4 w-4" />
            Export
          </button>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <ReportTile
          label="Revenue (6mo)"
          value={formatCurrency(totalRevenue)}
          delta={14.2}
          deltaUp
        />
        <ReportTile
          label="Expenses (6mo)"
          value={formatCurrency(totalExpenses)}
          delta={6.8}
          deltaUp
        />
        <ReportTile
          label="Net Profit"
          value={formatCurrency(totalProfit)}
          delta={22.4}
          deltaUp
          tone="text-success"
        />
        <ReportTile
          label="Net Margin"
          value={`${margin.toFixed(1)}%`}
          delta={2.1}
          deltaUp
          tone="text-primary"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* P&L line */}
        <Section
          title="Profit & Loss"
          subtitle="Last 6 months · revenue / expenses / profit"
          className="xl:col-span-2"
        >
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={PROFIT_LOSS_MONTHLY}
                margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  tickFormatter={(v) => `Rs ${(v / 1000).toFixed(0)}k`}
                />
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
                <Legend
                  iconType="plainline"
                  wrapperStyle={{ fontSize: 12, color: "#94a3b8" }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#f59e0b" }}
                  name="Revenue"
                />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#ef4444" }}
                  name="Expenses"
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#10b981" }}
                  name="Net Profit"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Section>

        {/* Category bar */}
        <Section title="Sales by Category" subtitle="30-day distribution">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={CATEGORY_REVENUE}
                layout="vertical"
                margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="rgba(255,255,255,0.04)"
                />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickFormatter={(v) => `Rs ${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  width={100}
                />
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
                <Bar dataKey="revenue" radius={[0, 6, 6, 0]} fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      </div>

      {/* Inventory valuation */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <Section
          title="Inventory Valuation"
          subtitle="By category — cost basis vs retail basis"
          className="xl:col-span-2"
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
                  <th className="table-cell">Category</th>
                  <th className="table-cell text-right">Items</th>
                  <th className="table-cell text-right">Units on Hand</th>
                  <th className="table-cell text-right">Cost Value</th>
                  <th className="table-cell text-right">Retail Value</th>
                  <th className="table-cell text-right">Markup</th>
                </tr>
              </thead>
              <tbody>
                {CATEGORIES.map((c) => {
                  const items = INVENTORY.filter((i) => i.category === c.name);
                  const units = items.reduce(
                    (s, i) => s + i.quantityOnHand,
                    0,
                  );
                  const cost = items.reduce(
                    (s, i) => s + i.quantityOnHand * i.costPrice,
                    0,
                  );
                  const retail = items.reduce(
                    (s, i) => s + i.quantityOnHand * i.sellingPrice,
                    0,
                  );
                  const markup = cost > 0 ? ((retail - cost) / cost) * 100 : 0;
                  return (
                    <tr
                      key={c.id}
                      className="border-b border-border/60 hover:bg-card-2/40"
                    >
                      <td className="table-cell font-medium">{c.name}</td>
                      <td className="table-cell text-right tabular text-text-secondary">
                        {items.length}
                      </td>
                      <td className="table-cell text-right tabular">
                        {Math.round(units)}
                      </td>
                      <td className="table-cell text-right tabular text-secondary-400">
                        {formatCurrency(cost)}
                      </td>
                      <td className="table-cell text-right tabular text-primary font-semibold">
                        {formatCurrency(retail)}
                      </td>
                      <td className="table-cell text-right tabular text-success">
                        +{markup.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-card-2/60 border-t-2 border-primary/30">
                  <td className="table-cell font-display font-bold uppercase tracking-wider">
                    Totals
                  </td>
                  <td className="table-cell text-right tabular font-semibold">
                    {INVENTORY.length}
                  </td>
                  <td className="table-cell text-right tabular font-semibold">
                    {Math.round(
                      INVENTORY.reduce((s, i) => s + i.quantityOnHand, 0),
                    )}
                  </td>
                  <td className="table-cell text-right">
                    <span className="font-display text-lg font-bold tabular text-secondary-400">
                      {formatCurrency(inventoryValuationCost)}
                    </span>
                  </td>
                  <td className="table-cell text-right">
                    <span className="font-display text-lg font-bold tabular text-primary">
                      {formatCurrency(inventoryValuationRetail)}
                    </span>
                  </td>
                  <td className="table-cell text-right text-success font-semibold tabular">
                    +
                    {(
                      ((inventoryValuationRetail - inventoryValuationCost) /
                        inventoryValuationCost) *
                      100
                    ).toFixed(1)}
                    %
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section
          title="Top Sellers"
          subtitle="By units this month"
          bodyClassName="p-0"
        >
          <ul className="divide-y divide-border">
            {TOP_ITEMS.map((t, idx) => (
              <li
                key={t.name}
                className="flex items-center gap-3 px-5 py-3 hover:bg-card-2/40"
              >
                <span className="font-display text-2xl font-bold tabular text-primary/60 w-8">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{t.name}</p>
                  <p className="text-[11px] text-text-muted">
                    {t.units} units sold
                  </p>
                </div>
                <p className="text-sm font-semibold tabular">
                  {formatCurrency(t.revenue)}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {/* Low stock report */}
      <Section
        title={`Low stock report (${lowStockItems.length})`}
        subtitle="Items at or below their reorder level — recommend purchase orders"
        bodyClassName="p-0"
        action={
          <StatusBadge tone="warning" dot={false}>
            <AlertTriangle className="h-3 w-3" />
            {lowStockItems.length} alerts
          </StatusBadge>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border">
                <th className="table-cell">SKU</th>
                <th className="table-cell">Item</th>
                <th className="table-cell">Supplier</th>
                <th className="table-cell text-right">On Hand</th>
                <th className="table-cell text-right">Reorder Level</th>
                <th className="table-cell text-right">Suggested PO</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.map((i) => (
                <tr
                  key={i.id}
                  className="border-b border-border/60 hover:bg-card-2/40"
                >
                  <td className="table-cell">
                    <code className="text-xs text-primary font-semibold tabular">
                      {i.sku}
                    </code>
                  </td>
                  <td className="table-cell text-sm">{i.name}</td>
                  <td className="table-cell text-xs text-text-secondary">
                    {i.supplier}
                  </td>
                  <td className="table-cell text-right tabular text-danger font-semibold">
                    {i.quantityOnHand} {i.uom}
                  </td>
                  <td className="table-cell text-right tabular text-text-secondary">
                    {i.reorderLevel}
                  </td>
                  <td className="table-cell text-right">
                    <button className="btn-primary text-xs h-8 px-3">
                      <FileSpreadsheet className="h-3 w-3" />
                      Create PO
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {lowStockItems.length === 0 && (
            <div className="text-center py-12 text-text-secondary text-sm">
              All stock levels are healthy.
            </div>
          )}
        </div>
      </Section>
    </AppShell>
  );
}

function ReportTile({
  label,
  value,
  delta,
  deltaUp,
  tone = "text-text-primary",
}: {
  label: string;
  value: string;
  delta: number;
  deltaUp: boolean;
  tone?: string;
}) {
  return (
    <div className="surface p-4">
      <p className="text-xs uppercase tracking-wider text-text-muted">
        {label}
      </p>
      <p className={cn("font-display text-2xl font-bold tabular mt-1", tone)}>
        {value}
      </p>
      <p
        className={cn(
          "text-xs mt-1 inline-flex items-center gap-1",
          deltaUp ? "text-success" : "text-danger",
        )}
      >
        {deltaUp ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        )}
        +{delta.toFixed(1)}% vs previous
      </p>
    </div>
  );
}
