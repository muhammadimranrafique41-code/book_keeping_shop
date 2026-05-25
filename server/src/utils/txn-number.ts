import type { TxnType } from "../models/Transaction.model";

const PREFIX: Record<TxnType, string> = {
  sale: "SALE",
  purchase: "PURC",
  return_sale: "RETS",
  return_purchase: "RETP",
  adjustment_in: "ADJI",
  adjustment_out: "ADJO",
  opening_stock: "OPEN",
};

/**
 * Generate a human-readable transaction number.
 * Format: BKS-{TYPE}-{YYYY}{6-digit sequential or random}
 *
 * For demo/seed purposes a random suffix is used. Production should pull
 * from a Postgres SEQUENCE per type for monotonic numbering.
 */
export function generateTxnNumber(type: TxnType): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `BKS-${PREFIX[type]}-${year}${random}`;
}
