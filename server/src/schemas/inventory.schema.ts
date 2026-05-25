import { z } from "zod";

const UuidSchema = z.string().uuid("Invalid UUID format");

export const CreateInventoryItemSchema = z
  .object({
    sku: z
      .string()
      .min(1)
      .max(100)
      .regex(
        /^[A-Z0-9-_]+$/i,
        "SKU: alphanumeric, hyphens, underscores only",
      ),
    barcode: z.string().max(100).optional().nullable(),
    name: z.string().min(2).max(250),
    description: z.string().max(2000).optional().nullable(),
    categoryId: UuidSchema.optional().nullable(),
    supplierId: UuidSchema.optional().nullable(),
    uom: z
      .enum(["unit", "dozen", "ream", "box", "kg", "litre", "pack"])
      .default("unit"),
    costPrice: z.number().nonnegative(),
    sellingPrice: z.number().nonnegative(),
    quantityOnHand: z.number().nonnegative().default(0),
    reorderLevel: z.number().nonnegative().default(0),
    reorderQuantity: z.number().nonnegative().default(0),
    maxStockLevel: z.number().positive().optional().nullable(),
    taxRate: z.number().min(0).max(100).default(0),
    imageUrl: z.string().url().optional().nullable(),
    locationCode: z.string().max(50).optional().nullable(),
    status: z.enum(["active", "discontinued", "pending"]).default("active"),
  })
  .refine((d) => d.sellingPrice >= d.costPrice, {
    message: "Selling price must be ≥ cost price",
    path: ["sellingPrice"],
  });

export type CreateInventoryItemDto = z.infer<typeof CreateInventoryItemSchema>;

export const UpdateInventoryItemSchema = z
  .object({
    barcode: z.string().max(100).optional().nullable(),
    name: z.string().min(2).max(250).optional(),
    description: z.string().max(2000).optional().nullable(),
    categoryId: UuidSchema.optional().nullable(),
    supplierId: UuidSchema.optional().nullable(),
    uom: z
      .enum(["unit", "dozen", "ream", "box", "kg", "litre", "pack"])
      .optional(),
    costPrice: z.number().nonnegative().optional(),
    sellingPrice: z.number().nonnegative().optional(),
    reorderLevel: z.number().nonnegative().optional(),
    reorderQuantity: z.number().nonnegative().optional(),
    maxStockLevel: z.number().positive().optional().nullable(),
    taxRate: z.number().min(0).max(100).optional(),
    imageUrl: z.string().url().optional().nullable(),
    locationCode: z.string().max(50).optional().nullable(),
    status: z.enum(["active", "discontinued", "pending"]).optional(),
    /** Required for optimistic locking on update. */
    version: z.number().int().nonnegative().optional(),
  })
  .refine(
    (d) =>
      d.costPrice === undefined ||
      d.sellingPrice === undefined ||
      d.sellingPrice >= d.costPrice,
    {
      message: "Selling price must be ≥ cost price",
      path: ["sellingPrice"],
    },
  );

export type UpdateInventoryItemDto = z.infer<typeof UpdateInventoryItemSchema>;

export const StockAdjustmentSchema = z.object({
  adjustment: z.number().refine((n) => n !== 0, "Adjustment cannot be zero"),
  reason: z.string().min(3).max(500),
  reference: z.string().max(100).optional(),
});

export type StockAdjustmentDto = z.infer<typeof StockAdjustmentSchema>;

export const InventoryListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().max(100).optional(),
  categoryId: UuidSchema.optional(),
  supplierId: UuidSchema.optional(),
  status: z.enum(["active", "discontinued", "pending"]).optional(),
  lowStock: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((v) => v === true || v === "true")
    .optional(),
  sortBy: z
    .enum(["name", "sku", "quantityOnHand", "createdAt", "sellingPrice"])
    .default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type InventoryListQuery = z.infer<typeof InventoryListQuerySchema>;

export const CreateCategorySchema = z.object({
  name: z.string().min(2).max(100),
  parentId: UuidSchema.optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
});

export const CreateSupplierSchema = z.object({
  name: z.string().min(2).max(200),
  contactName: z.string().max(150).optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(2000).optional().nullable(),
  taxNumber: z.string().max(50).optional().nullable(),
  openingBalance: z.number().default(0),
});
