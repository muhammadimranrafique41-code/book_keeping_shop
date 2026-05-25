"use client";

import {
    CATEGORIES,
    INVENTORY,
    SUPPLIERS,
    type Category,
    type InventoryItem,
    type Supplier,
} from "@/lib/mock-data";
import { apiClient, unwrap } from "./axiosClient";

export interface InventoryListQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  status?: "active" | "discontinued" | "pending";
  lowStock?: boolean;
  sortBy?: "name" | "sku" | "quantityOnHand" | "createdAt" | "sellingPrice";
  sortOrder?: "asc" | "desc";
}

export interface CreateInventoryItemDto {
  sku: string;
  name: string;
  barcode?: string | null;
  description?: string | null;
  categoryId?: string | null;
  supplierId?: string | null;
  uom?: InventoryItem["uom"];
  costPrice: number;
  sellingPrice: number;
  quantityOnHand?: number;
  reorderLevel?: number;
  reorderQuantity?: number;
  taxRate?: number;
  locationCode?: string | null;
  status?: InventoryItem["status"];
}

export interface StockAdjustmentDto {
  itemId: string;
  adjustment: number;
  reason: string;
  reference?: string;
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

/**
 * Demo mode runs entirely against `mock-data.ts` so the UI is fully
 * interactive without a backend. Switch on `NEXT_PUBLIC_API_URL` to flip
 * to live HTTP calls.
 */
const DEMO_MODE = !process.env.NEXT_PUBLIC_API_URL;

// ── Backend → frontend row normaliser ─────────────────────────────────
//
// The Sequelize backend returns:
//   - category / supplier as nested { id, name } objects (or null)
//   - Postgres NUMERIC columns as strings ("4.5000" rather than 4.5)
//   - barcode / location_code as nullable strings
//   - createdAt / updatedAt as ISO timestamps
//
// The page components expect a flat `InventoryItem` (mock-data shape):
//   - category / supplier as plain strings (display names)
//   - all numeric columns as JavaScript numbers
//   - barcode / location as plain strings (empty when missing)
//   - updatedAt as a "YYYY-MM-DD" string
//
// Centralising the conversion here means every page reads from the same
// shape regardless of whether the data came from the live API or the
// in-memory demo store.

interface RawApiItem {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  uom: InventoryItem["uom"];
  costPrice?: number | string;
  sellingPrice?: number | string;
  quantityOnHand?: number | string;
  reorderLevel?: number | string;
  status: InventoryItem["status"];
  taxRate?: number | string;
  locationCode?: string | null;
  category?: { id: string; name: string } | string | null;
  supplier?: { id: string; name: string } | string | null;
  updatedAt?: string;
}

function num(v: number | string | null | undefined, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function nameOf(
  v: { id: string; name: string } | string | null | undefined,
  fallback = "—",
): string {
  if (!v) return fallback;
  if (typeof v === "string") return v;
  return v.name ?? fallback;
}

function normalize(raw: RawApiItem): InventoryItem {
  return {
    id: raw.id,
    sku: raw.sku,
    barcode: raw.barcode ?? "",
    name: raw.name,
    category: nameOf(raw.category, "Uncategorised"),
    supplier: nameOf(raw.supplier, "—"),
    uom: raw.uom ?? "unit",
    costPrice: num(raw.costPrice),
    sellingPrice: num(raw.sellingPrice),
    quantityOnHand: num(raw.quantityOnHand),
    reorderLevel: num(raw.reorderLevel),
    status: raw.status ?? "active",
    taxRate: num(raw.taxRate),
    location: raw.locationCode ?? "",
    updatedAt: (raw.updatedAt ?? "").slice(0, 10),
  };
}

export const inventoryApi = {
  async list(query: InventoryListQuery = {}): Promise<PaginatedResult<InventoryItem>> {
    if (DEMO_MODE) return demoList(query);

    const { data, meta } = await unwrap<RawApiItem[]>(
      apiClient.get("/inventory/items", { params: query }),
    );
    return {
      data: data.map(normalize),
      meta: {
        page: meta?.page ?? 1,
        limit: meta?.limit ?? 50,
        total: meta?.total ?? data.length,
        totalPages: meta?.totalPages ?? 1,
      },
    };
  },

  async getById(id: string): Promise<InventoryItem> {
    if (DEMO_MODE) {
      const found = INVENTORY.find((i) => i.id === id);
      if (!found) throw new Error("Item not found");
      return found;
    }
    const { data } = await unwrap<RawApiItem>(
      apiClient.get(`/inventory/items/${id}`),
    );
    return normalize(data);
  },

  async create(dto: CreateInventoryItemDto): Promise<InventoryItem> {
    if (DEMO_MODE) {
      const created: InventoryItem = {
        id: `i-demo-${Date.now()}`,
        sku: dto.sku,
        barcode: dto.barcode ?? "",
        name: dto.name,
        category:
          CATEGORIES.find((c) => c.id === dto.categoryId)?.name ??
          CATEGORIES[0].name,
        supplier:
          SUPPLIERS.find((s) => s.id === dto.supplierId)?.name ??
          SUPPLIERS[0].name,
        uom: dto.uom ?? "unit",
        costPrice: dto.costPrice,
        sellingPrice: dto.sellingPrice,
        quantityOnHand: dto.quantityOnHand ?? 0,
        reorderLevel: dto.reorderLevel ?? 0,
        status: dto.status ?? "active",
        taxRate: dto.taxRate ?? 0,
        location: dto.locationCode ?? "",
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      INVENTORY.unshift(created);
      return created;
    }
    const { data } = await unwrap<RawApiItem>(
      apiClient.post("/inventory/items", dto),
    );
    return normalize(data);
  },

  async adjustStock(input: StockAdjustmentDto): Promise<InventoryItem> {
    if (DEMO_MODE) {
      const item = INVENTORY.find((i) => i.id === input.itemId);
      if (!item) throw new Error("Item not found");
      item.quantityOnHand = Math.max(
        0,
        item.quantityOnHand + input.adjustment,
      );
      item.updatedAt = new Date().toISOString().slice(0, 10);
      return item;
    }
    const { data } = await unwrap<RawApiItem>(
      apiClient.post(`/inventory/items/${input.itemId}/adjust-stock`, {
        adjustment: input.adjustment,
        reason: input.reason,
        reference: input.reference,
      }),
    );
    return normalize(data);
  },

  async getLowStock(): Promise<InventoryItem[]> {
    if (DEMO_MODE) {
      return INVENTORY.filter(
        (i) => i.quantityOnHand <= i.reorderLevel && i.status === "active",
      );
    }
    const { data } = await unwrap<RawApiItem[]>(
      apiClient.get("/inventory/items/low-stock"),
    );
    return data.map(normalize);
  },

  async listCategories(): Promise<Category[]> {
    if (DEMO_MODE) return CATEGORIES;
    const { data } = await unwrap<Array<{ id: string; name: string }>>(
      apiClient.get("/inventory/categories"),
    );
    // Backend rows don't include a count column; fill 0 so the type stays happy.
    return data.map((c) => ({ id: c.id, name: c.name, count: 0 }));
  },

  async listSuppliers(): Promise<Supplier[]> {
    if (DEMO_MODE) return SUPPLIERS;
    const { data } = await unwrap<
      Array<{
        id: string;
        name: string;
        contactName?: string | null;
        phone?: string | null;
        currentBalance?: number | string;
      }>
    >(apiClient.get("/inventory/suppliers"));
    return data.map((s) => ({
      id: s.id,
      name: s.name,
      contact: s.contactName ?? "",
      phone: s.phone ?? "",
      balance: num(s.currentBalance),
    }));
  },
};

// ── Demo-mode in-memory list filtering / sorting ───────────────────────
function demoList(
  q: InventoryListQuery,
): Promise<PaginatedResult<InventoryItem>> {
  let list = [...INVENTORY];

  if (q.search) {
    const s = q.search.toLowerCase();
    list = list.filter(
      (i) =>
        i.name.toLowerCase().includes(s) ||
        i.sku.toLowerCase().includes(s) ||
        i.barcode.includes(s),
    );
  }
  if (q.categoryId) {
    const cat = CATEGORIES.find((c) => c.id === q.categoryId)?.name;
    if (cat) list = list.filter((i) => i.category === cat);
  }
  if (q.supplierId) {
    const sup = SUPPLIERS.find((s) => s.id === q.supplierId)?.name;
    if (sup) list = list.filter((i) => i.supplier === sup);
  }
  if (q.status) list = list.filter((i) => i.status === q.status);
  if (q.lowStock) {
    list = list.filter(
      (i) => i.quantityOnHand <= i.reorderLevel && i.status === "active",
    );
  }

  const sortBy = q.sortBy ?? "name";
  const dir = q.sortOrder === "desc" ? -1 : 1;
  list.sort((a, b) => {
    const av = a[sortBy as keyof InventoryItem] as string | number;
    const bv = b[sortBy as keyof InventoryItem] as string | number;
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av).localeCompare(String(bv)) * dir;
  });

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
