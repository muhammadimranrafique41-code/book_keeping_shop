import { z } from "zod";

const UuidSchema = z.string().uuid();

export const JournalEntrySchema = z
  .object({
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    debitAccountId: UuidSchema,
    creditAccountId: UuidSchema,
    amount: z.number().positive(),
    description: z.string().min(2).max(500),
    reference: z.string().max(100).optional(),
  })
  .refine((d) => d.debitAccountId !== d.creditAccountId, {
    message: "Debit and credit accounts must differ",
    path: ["creditAccountId"],
  });

export const LedgerListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  accountId: UuidSchema.optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type JournalEntryDto = z.infer<typeof JournalEntrySchema>;
