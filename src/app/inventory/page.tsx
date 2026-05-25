"use client";

import type { InventoryListQuery } from "@/api/inventoryApi";
import { AppShell } from "@/components/layout/app-shell";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import {
    useAdjustStock,
    useCategories,
    useCreateInventoryItem,
    useInventoryItems,
    useLowStockItems,
} from "@/hooks/useInventory";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";
import {
    formatCurrency,
    formatNumber,
    type InventoryItem,
} from "@/lib/mock-data";
import { useToast } from "@/lib/toast";
import {
    flexRender,
    getCoreRowModel,
    useReactTable,
    type ColumnDef,
    type SortingState,
} from "@tanstack/react-table";
import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Filter,
    Loader2,
    Package,
    PackagePlus,
    Pencil,
    Search,
    SlidersHorizontal,
    Trash2,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

export default function InventoryPage() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canEdit = hasRole("owner", "manager");
  const canDelete = hasRole("owner");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ]);
  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);

  // ── Data hooks ───────────────────────────────────────────────────
  const query = useMemo<InventoryListQuery>(() => {
    const sortBy = (sorting[0]?.id as InventoryListQuery["sortBy"]) ?? "name";
    return {
      page: 1,
      limit: 200,
      search: search.trim() || undefined,
      categoryId: undefined, // (use name filter below — UI filters by name not id)
      status:
        statusFilter !== "all"
          ? (statusFilter as InventoryListQuery["status"])
          : undefined,
      lowStock: lowStockOnly || undefined,
      sortBy,
      sortOrder: sorting[0]?.desc ? "desc" : "asc",
    };
  }, [search, statusFilter, lowStockOnly, sorting]);

  const { data: itemsResult, isLoading, isFetching } = useInventoryItems(query);
  const { data: lowStock } = useLowStockItems();
  const { data: categories } = useCategories();
  const createMutation = useCreateInventoryItem();
  const adjustMutation = useAdjustStock();

  // Apply category filter client-side (the demo API filters by id; this UI
  // filters by display name to match the existing select)
  const items = useMemo(() => {
    const list = itemsResult?.data ?? [];
    if (category === "all") return list;
    return list.filter((i) => i.category === category);
  }, [itemsResult?.data, category]);

  // ── TanStack Table column definitions ────────────────────────────
  const columns = useMemo<ColumnDef<InventoryItem>[]>(
    () => [
      {
        accessorKey: "sku",
        header: "SKU",
        cell: ({ getValue }) => (
          <code className="text-xs text-primary font-semibold tabular">
            {getValue<string>()}
          </code>
        ),
      },
      {
        accessorKey: "name",
        header: "Item",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card-2 ring-1 ring-border text-text-muted">
                <Package className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">
                  {item.name}
                </p>
                <p className="text-[11px] text-text-muted">
                  {item.supplier} · {item.location}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "category",
        header: "Category",
        enableSorting: false,
        cell: ({ getValue }) => (
          <span className="text-text-secondary text-xs">
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: "quantityOnHand",
        header: () => <span className="text-right">Qty</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isLow =
            item.quantityOnHand <= item.reorderLevel &&
            item.status === "active";
          return (
            <div className="text-right">
              <div className="flex items-center justify-end gap-2">
                <span
                  className={cn(
                    "tabular text-sm font-semibold",
                    isLow ? "text-danger" : "text-text-primary",
                  )}
                >
                  {formatNumber(item.quantityOnHand)}
                </span>
                <span className="text-[10px] uppercase text-text-muted">
                  {item.uom}
                </span>
                {isLow && <AlertTriangle className="h-3.5 w-3.5 text-danger" />}
              </div>
              <p className="text-[10px] text-text-muted mt-0.5">
                Reorder @ {formatNumber(item.reorderLevel)}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: "sellingPrice",
        header: () => <span className="text-right">Price</span>,
        cell: ({ row }) => (
          <div className="text-right tabular">
            <p className="text-sm font-semibold">
              {formatCurrency(row.original.sellingPrice)}
            </p>
            <p className="text-[10px] text-text-muted">
              cost {formatCurrency(row.original.costPrice)}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        enableSorting: false,
        cell: ({ getValue }) => {
          const status = getValue<InventoryItem["status"]>();
          return (
            <StatusBadge
              tone={
                status === "active"
                  ? "success"
                  : status === "pending"
                    ? "warning"
                    : "muted"
              }
            >
              {status}
            </StatusBadge>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="text-right block">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <div
            className="text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1">
              {canEdit && (
                <button
                  onClick={() => setAdjustingItem(row.original)}
                  className="rounded-md p-1.5 text-text-muted hover:bg-card-2 hover:text-text-primary"
                  aria-label="Adjust stock"
                  title="Adjust stock"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              )}
              {canEdit && (
                <button
                  onClick={() => setSelected(row.original)}
                  className="rounded-md p-1.5 text-text-muted hover:bg-card-2 hover:text-text-primary"
                  aria-label="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              {canDelete && (
                <button
                  className="rounded-md p-1.5 text-text-muted hover:bg-danger/10 hover:text-danger"
                  aria-label="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ),
      },
    ],
    [canEdit, canDelete],
  );

  const table = useReactTable({
    data: items,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true, // sorting is driven by the API/hook, not client-side
  });

  const totalValue = items.reduce(
    (s, i) => s + i.quantityOnHand * i.costPrice,
    0,
  );
  const lowStockCount = lowStock?.length ?? 0;

  return (
    <AppShell
      title="Inventory"
      subtitle="Manage stock, pricing, and reorder thresholds"
    >
      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <SummaryTile
          label="Total SKUs"
          value={formatNumber(itemsResult?.meta.total ?? 0)}
          tone="text-text-primary"
        />
        <SummaryTile
          label="Stock Value @ Cost"
          value={formatCurrency(
            (itemsResult?.data ?? []).reduce(
              (s, i) => s + i.quantityOnHand * i.costPrice,
              0,
            ),
          )}
          tone="text-secondary-400"
        />
        <SummaryTile
          label="Stock Value @ Retail"
          value={formatCurrency(
            (itemsResult?.data ?? []).reduce(
              (s, i) => s + i.quantityOnHand * i.sellingPrice,
              0,
            ),
          )}
          tone="text-primary"
        />
        <SummaryTile
          label="Low Stock Alerts"
          value={formatNumber(lowStockCount)}
          tone="text-danger"
        />
      </div>

      {/* Low stock alert banner */}
      {lowStockCount > 0 && (
        <div className="surface mb-6 p-4 border-l-4 border-l-primary fade-in">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-primary/15 p-2.5 ring-1 ring-primary/30">
              <AlertTriangle className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-display text-base font-semibold">
                {lowStockCount} item{lowStockCount === 1 ? "" : "s"} below reorder level
              </h3>
              <p className="text-sm text-text-secondary mt-1">
                {(lowStock ?? [])
                  .slice(0, 3)
                  .map((i) => i.name)
                  .join(", ")}
                {lowStockCount > 3 && ` and ${lowStockCount - 3} more`}.
              </p>
            </div>
            <button
              onClick={() => setLowStockOnly(true)}
              className="btn-secondary shrink-0"
            >
              Show only low stock
            </button>
          </div>
        </div>
      )}

      <Section
        title={`Inventory items (${items.length}${isFetching ? " · syncing…" : ""})`}
        subtitle={`Filtered value: ${formatCurrency(totalValue)} at cost`}
        bodyClassName="p-0"
        action={
          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                onClick={() => setShowCreate(true)}
                className="btn-primary text-sm"
              >
                <PackagePlus className="h-4 w-4" />
                New Item
              </button>
            )}
          </div>
        }
      >
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-3 p-4 border-b border-border bg-card-2/30">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, SKU, or barcode…"
              className="input pl-10 h-10"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input h-10 lg:w-44"
          >
            <option value="all">All categories</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input h-10 lg:w-36"
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="discontinued">Discontinued</option>
          </select>
          <button
            onClick={() => setLowStockOnly((v) => !v)}
            className={cn(
              "btn h-10 text-sm",
              lowStockOnly
                ? "bg-primary/15 text-primary border border-primary/40"
                : "bg-card-2 text-text-secondary border border-border hover:border-border-2",
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            Low stock
          </button>
        </div>

        {/* Table — TanStack Table v8 */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="text-left text-xs uppercase tracking-wider text-text-muted border-b border-border"
                >
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sortDir = header.column.getIsSorted();
                    return (
                      <th key={header.id} className="table-cell">
                        {header.isPlaceholder ? null : (
                          <button
                            onClick={
                              canSort
                                ? header.column.getToggleSortingHandler()
                                : undefined
                            }
                            className={cn(
                              "inline-flex items-center gap-1 text-xs uppercase tracking-wider transition-colors",
                              canSort && "hover:text-text-primary",
                              sortDir
                                ? "text-primary"
                                : "text-text-muted",
                              !canSort && "cursor-default",
                            )}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {canSort && (
                              <>
                                {sortDir === "asc" ? (
                                  <ArrowUp className="h-3 w-3" />
                                ) : sortDir === "desc" ? (
                                  <ArrowDown className="h-3 w-3" />
                                ) : (
                                  <ArrowUpDown className="h-3 w-3" />
                                )}
                              </>
                            )}
                          </button>
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className="p-12 text-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-16 text-center">
                    <Package className="h-10 w-10 mx-auto text-text-muted/40 mb-2" />
                    <p className="text-sm text-text-secondary">
                      No items match your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelected(row.original)}
                    className="border-b border-border/60 hover:bg-card-2/40 transition-colors cursor-pointer"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="table-cell">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border text-xs text-text-secondary">
          <span>
            Showing{" "}
            <span className="text-text-primary font-semibold">
              {items.length}
            </span>{" "}
            of {itemsResult?.meta.total ?? 0} items
          </span>
          <span className="text-text-muted">
            {isFetching ? "Refreshing data…" : "Up to date"}
          </span>
        </div>
      </Section>

      {selected && (
        <ItemSlideOver
          item={selected}
          onClose={() => setSelected(null)}
          canEdit={canEdit}
          onAdjustClick={() => {
            setAdjustingItem(selected);
            setSelected(null);
          }}
        />
      )}
      {showCreate && canEdit && (
        <CreateItemModal
          onClose={() => setShowCreate(false)}
          onSubmit={async (dto) => {
            await createMutation.mutateAsync(dto);
            toast.push({
              tone: "success",
              title: "Item created",
              body: `${dto.name} (${dto.sku}) is now in your inventory.`,
            });
            setShowCreate(false);
          }}
          isPending={createMutation.isPending}
        />
      )}
      {adjustingItem && canEdit && (
        <AdjustStockModal
          item={adjustingItem}
          onClose={() => setAdjustingItem(null)}
          onSubmit={async (input) => {
            await adjustMutation.mutateAsync(input);
            toast.push({
              tone: "success",
              title: "Stock adjusted",
              body: `${input.adjustment > 0 ? "+" : ""}${input.adjustment} units · ${input.reason}`,
            });
            setAdjustingItem(null);
          }}
          isPending={adjustMutation.isPending}
        />
      )}
    </AppShell>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────

function SummaryTile({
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

function ItemSlideOver({
  item,
  onClose,
  canEdit,
  onAdjustClick,
}: {
  item: InventoryItem;
  onClose: () => void;
  canEdit: boolean;
  onAdjustClick: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-bg/70 backdrop-blur-sm" onClick={onClose} />
      <aside className="w-full max-w-md bg-surface border-l border-border h-full overflow-y-auto fade-in">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-border bg-surface/95 backdrop-blur-xl">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-text-muted">
              Item Details
            </p>
            <h3 className="font-display text-lg font-semibold">{item.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="SKU" value={item.sku} mono />
            <Stat label="Barcode" value={item.barcode} mono />
            <Stat label="Category" value={item.category} />
            <Stat label="Supplier" value={item.supplier} />
            <Stat label="Location" value={item.location} mono />
            <Stat label="UoM" value={item.uom.toUpperCase()} />
          </div>

          <div className="surface-2 p-4">
            <p className="text-xs uppercase tracking-wider text-text-muted mb-3">
              Pricing
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] uppercase text-text-muted">Cost</p>
                <p className="font-display text-lg font-bold tabular text-secondary-400">
                  {formatCurrency(item.costPrice)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-text-muted">Sell</p>
                <p className="font-display text-lg font-bold tabular text-primary">
                  {formatCurrency(item.sellingPrice)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-text-muted">Margin</p>
                <p className="font-display text-lg font-bold tabular text-success">
                  {(
                    ((item.sellingPrice - item.costPrice) /
                      item.sellingPrice) *
                    100
                  ).toFixed(1)}
                  %
                </p>
              </div>
            </div>
          </div>

          <div className="surface-2 p-4">
            <p className="text-xs uppercase tracking-wider text-text-muted mb-3">
              Stock Levels
            </p>
            <div className="space-y-3">
              <StockBar
                label="On Hand"
                value={item.quantityOnHand}
                max={Math.max(item.quantityOnHand, item.reorderLevel * 4)}
                color="bg-primary"
              />
              <StockBar
                label="Reorder Level"
                value={item.reorderLevel}
                max={Math.max(item.quantityOnHand, item.reorderLevel * 4)}
                color="bg-secondary-400"
              />
            </div>
          </div>

          {canEdit && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onAdjustClick} className="btn-secondary">
                Adjust Stock
              </button>
              <button className="btn-primary">Edit Item</button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Stat({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="surface-2 p-3">
      <p className="text-[10px] uppercase tracking-wider text-text-muted">
        {label}
      </p>
      <p
        className={cn(
          "text-sm font-semibold mt-0.5",
          mono && "font-mono text-xs text-primary",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function StockBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-text-secondary">{label}</span>
        <span className="font-semibold tabular">{formatNumber(value)}</span>
      </div>
      <div className="h-2 rounded-full bg-bg/60 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Create item modal ──────────────────────────────────────────────────
function CreateItemModal({
  onClose,
  onSubmit,
  isPending,
}: {
  onClose: () => void;
  onSubmit: (
    dto: import("@/api/inventoryApi").CreateInventoryItemDto,
  ) => Promise<void>;
  isPending: boolean;
}) {
  const { data: categories } = useCategories();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-bg/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl surface fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/15 p-2 ring-1 ring-primary/30">
              <PackagePlus className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-text-muted">
                New Inventory Item
              </p>
              <h3 className="font-display text-lg font-semibold">Create item</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const fd = new FormData(e.currentTarget);
            const costPrice = Number(fd.get("costPrice"));
            const sellingPrice = Number(fd.get("sellingPrice"));

            if (sellingPrice < costPrice) {
              setError("Selling price must be ≥ cost price");
              return;
            }

            try {
              await onSubmit({
                sku: String(fd.get("sku")).toUpperCase(),
                barcode: String(fd.get("barcode") || "") || null,
                name: String(fd.get("name")),
                categoryId: String(fd.get("categoryId") || "") || null,
                uom: fd.get("uom") as InventoryItem["uom"],
                costPrice,
                sellingPrice,
                quantityOnHand: Number(fd.get("quantityOnHand") || 0),
                reorderLevel: Number(fd.get("reorderLevel") || 0),
                taxRate: Number(fd.get("taxRate") || 0),
                locationCode: String(fd.get("locationCode") || "") || null,
              });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to create item");
            }
          }}
          className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2">
            <label className="label">Item Name</label>
            <input
              name="name"
              required
              minLength={2}
              placeholder="e.g. Premium A4 Notebook"
              className="input h-10"
            />
          </div>
          <div>
            <label className="label">SKU</label>
            <input
              name="sku"
              required
              pattern="[A-Za-z0-9_\-]+"
              placeholder="NB-A4-80GSM"
              className="input h-10 font-mono uppercase"
            />
          </div>
          <div>
            <label className="label">Barcode</label>
            <input
              name="barcode"
              placeholder="EAN-13"
              className="input h-10 font-mono"
            />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="categoryId" className="input h-10">
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">UoM</label>
            <select name="uom" defaultValue="unit" className="input h-10">
              {["unit", "dozen", "ream", "box", "kg", "litre", "pack"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Cost Price</label>
            <input
              name="costPrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={0}
              required
              className="input h-10 tabular"
            />
          </div>
          <div>
            <label className="label">Selling Price</label>
            <input
              name="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={0}
              required
              className="input h-10 tabular"
            />
          </div>
          <div>
            <label className="label">Initial Qty</label>
            <input
              name="quantityOnHand"
              type="number"
              min="0"
              defaultValue={0}
              className="input h-10 tabular"
            />
          </div>
          <div>
            <label className="label">Reorder Level</label>
            <input
              name="reorderLevel"
              type="number"
              min="0"
              defaultValue={0}
              className="input h-10 tabular"
            />
          </div>
          <div>
            <label className="label">Tax Rate %</label>
            <input
              name="taxRate"
              type="number"
              min="0"
              max="100"
              defaultValue={17}
              className="input h-10 tabular"
            />
          </div>
          <div>
            <label className="label">Location Code</label>
            <input
              name="locationCode"
              placeholder="A-04-F"
              className="input h-10 font-mono"
            />
          </div>

          {error && (
            <div className="sm:col-span-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 mt-2 border-t border-border">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SlidersHorizontal className="h-4 w-4" />
              )}
              Create Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Stock adjustment modal ─────────────────────────────────────────────
function AdjustStockModal({
  item,
  onClose,
  onSubmit,
  isPending,
}: {
  item: InventoryItem;
  onClose: () => void;
  onSubmit: (
    input: import("@/api/inventoryApi").StockAdjustmentDto,
  ) => Promise<void>;
  isPending: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-bg/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md surface fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-text-muted">
              Stock Adjustment
            </p>
            <h3 className="font-display text-lg font-semibold">{item.name}</h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Current on hand: {formatNumber(item.quantityOnHand)} {item.uom}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-text-secondary hover:bg-card-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const fd = new FormData(e.currentTarget);
            const adjustment = Number(fd.get("adjustment"));
            const reason = String(fd.get("reason"));
            if (adjustment === 0) {
              setError("Adjustment cannot be zero");
              return;
            }
            if (item.quantityOnHand + adjustment < 0) {
              setError(
                `Adjustment would result in negative stock (current: ${item.quantityOnHand})`,
              );
              return;
            }
            try {
              await onSubmit({
                itemId: item.id,
                adjustment,
                reason,
                reference: String(fd.get("reference") || "") || undefined,
              });
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to adjust");
            }
          }}
          className="p-6 space-y-4"
        >
          <div>
            <label className="label">Adjustment (+/- units)</label>
            <input
              name="adjustment"
              type="number"
              required
              defaultValue={-1}
              className="input h-10 tabular"
            />
            <p className="text-[10px] text-text-muted mt-1">
              Use negative values to write off stock (damaged / lost). Positive
              values for write-on / found.
            </p>
          </div>
          <div>
            <label className="label">Reason</label>
            <input
              name="reason"
              required
              minLength={3}
              placeholder="e.g. Damaged stock write-off"
              className="input h-10"
            />
          </div>
          <div>
            <label className="label">Reference (optional)</label>
            <input
              name="reference"
              placeholder="DAMAGE-2026-0045"
              className="input h-10 font-mono"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={isPending} className="btn-primary">
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Apply Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
