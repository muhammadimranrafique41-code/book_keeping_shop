import { z } from "zod";

const UuidSchema = z.string().uuid();

export const TransactionLineSchema = z.object({
  inventoryItemId: UuidSchema,
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  discountPct: z.number().min(0).max(100).default(0),
  notes: z.string().max(500).optional(),
});

export const CreateTransactionSchema = z.object({
  txnType: z.enum([
    "sale",
    "purchase",
    "return_sale",
    "return_purchase",
    "adjustment_in",
    "adjustment_out",
    "opening_stock",
  ]),
  txnDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  referenceNo: z.string().max(100).optional(),
  partyId: UuidSchema.optional().nullable(),
  partyType: z.enum(["supplier", "customer"]).optional().nullable(),
  paidAmount: z.number().nonnegative().default(0),
  notes: z.string().max(2000).optional(),
  lines: z
    .array(TransactionLineSchema)
    .min(1, "At least one line item required"),
});

export type CreateTransactionDto = z.infer<typeof CreateTransactionSchema>;

export const TransactionListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  txnType: z
    .enum([
      "sale",
      "purchase",
      "return_sale",
      "return_purchase",
      "adjustment_in",
      "adjustment_out",
      "opening_stock",
    ])
    .optional(),
  txnStatus: z.enum(["draft", "confirmed", "cancelled", "void"]).optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const VoidTransactionSchema = z.object({
  reason: z.string().min(3).max(500),
});
