// ─────────────────────────────────────────────────────────────────
// Mock dataset for the BookKeeping Shop demo.
// All numbers are deterministic so charts render the same on each load.
// ─────────────────────────────────────────────────────────────────

export type ItemStatus = "active" | "discontinued" | "pending";
export type Uom = "unit" | "dozen" | "ream" | "box" | "kg" | "litre" | "pack";

export interface Category {
  id: string;
  name: string;
  count: number;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  balance: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  supplier: string;
  uom: Uom;
  costPrice: number;
  sellingPrice: number;
  quantityOnHand: number;
  reorderLevel: number;
  status: ItemStatus;
  taxRate: number;
  location: string;
  updatedAt: string;
}

export type TxnType =
  | "sale"
  | "purchase"
  | "return_sale"
  | "return_purchase"
  | "adjustment_in"
  | "adjustment_out";
export type TxnStatus = "draft" | "confirmed" | "cancelled" | "void";

export interface Transaction {
  id: string;
  txnNumber: string;
  txnType: TxnType;
  txnStatus: TxnStatus;
  txnDate: string;
  party: string;
  partyType: "supplier" | "customer";
  itemCount: number;
  subtotal: number;
  tax: number;
  total: number;
  createdBy: string;
}

export type EntryType = "debit" | "credit";

export interface LedgerEntry {
  id: string;
  date: string;
  txnNumber: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  reference: string;
  createdBy: string;
}

export interface Account {
  id: string;
  code: string;
  name: string;
  type: "asset" | "liability" | "equity" | "revenue" | "expense";
  balance: number;
  isSystem: boolean;
}

export interface SystemUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  roles: ("owner" | "manager" | "cashier" | "auditor")[];
  status: "active" | "inactive" | "suspended";
  lastLogin: string;
  avatarColor: string;
}

// ── Categories ───────────────────────────────────────────────────
export const CATEGORIES: Category[] = [
  { id: "c-1", name: "Stationery", count: 184 },
  { id: "c-2", name: "Books & Journals", count: 312 },
  { id: "c-3", name: "Office Supplies", count: 96 },
  { id: "c-4", name: "Art & Craft", count: 142 },
  { id: "c-5", name: "Tech Accessories", count: 58 },
  { id: "c-6", name: "School Bags", count: 31 },
];

// ── Suppliers ────────────────────────────────────────────────────
export const SUPPLIERS: Supplier[] = [
  { id: "s-1", name: "Caldwell Paper Mills", contact: "Marcus Caldwell", phone: "+1 415 555 0101", balance: 18420.5 },
  { id: "s-2", name: "Northstar Publishing", contact: "Helena Cho", phone: "+1 212 555 0188", balance: 6480.0 },
  { id: "s-3", name: "Pacific Office Goods", contact: "Rohan Patel", phone: "+1 408 555 0273", balance: -1200.0 },
  { id: "s-4", name: "Atelier Pigment Co.", contact: "Sofia Nakamura", phone: "+1 312 555 0921", balance: 9612.75 },
  { id: "s-5", name: "Beacon Tech Imports", contact: "James Okafor", phone: "+1 617 555 0456", balance: 22150.0 },
];

// ── Inventory Items (deterministic mock dataset) ─────────────────
export const INVENTORY: InventoryItem[] = [
  { id: "i-001", sku: "NB-A4-80GSM",   barcode: "8901234500011", name: "Premium A4 Notebook 80gsm",       category: "Books & Journals", supplier: "Northstar Publishing",   uom: "unit",  costPrice: 4.50,  sellingPrice: 7.50,  quantityOnHand: 248, reorderLevel: 50,  status: "active", taxRate: 17, location: "B-12-C", updatedAt: "2026-05-22" },
  { id: "i-002", sku: "PEN-BLU-005",   barcode: "8901234500028", name: "Glide-Tip Ballpoint Pen Blue",   category: "Stationery",       supplier: "Caldwell Paper Mills",   uom: "box",   costPrice: 12.00, sellingPrice: 19.99, quantityOnHand: 32,  reorderLevel: 40,  status: "active", taxRate: 17, location: "A-04-F", updatedAt: "2026-05-23" },
  { id: "i-003", sku: "JRN-LTH-A5",    barcode: "8901234500035", name: "Vintage Leather Journal A5",      category: "Books & Journals", supplier: "Northstar Publishing",   uom: "unit",  costPrice: 18.00, sellingPrice: 34.50, quantityOnHand: 76,  reorderLevel: 25,  status: "active", taxRate: 17, location: "C-08-A", updatedAt: "2026-05-21" },
  { id: "i-004", sku: "STA-RBR-PNK",   barcode: "8901234500042", name: "Eraser Pink Soft Premium",        category: "Stationery",       supplier: "Caldwell Paper Mills",   uom: "pack",  costPrice: 1.20,  sellingPrice: 2.50,  quantityOnHand: 5,   reorderLevel: 30,  status: "active", taxRate: 17, location: "A-02-B", updatedAt: "2026-05-24" },
  { id: "i-005", sku: "PCL-2B-DZ",     barcode: "8901234500059", name: "Graphite Pencil 2B Dozen",        category: "Stationery",       supplier: "Caldwell Paper Mills",   uom: "dozen", costPrice: 6.50,  sellingPrice: 11.00, quantityOnHand: 410, reorderLevel: 80,  status: "active", taxRate: 17, location: "A-01-A", updatedAt: "2026-05-20" },
  { id: "i-006", sku: "PRT-A4-500",    barcode: "8901234500066", name: "Printer Paper A4 500 Sheet Ream", category: "Office Supplies",  supplier: "Pacific Office Goods",   uom: "ream",  costPrice: 4.80,  sellingPrice: 8.25,  quantityOnHand: 122, reorderLevel: 40,  status: "active", taxRate: 17, location: "D-01-A", updatedAt: "2026-05-19" },
  { id: "i-007", sku: "MRK-SET-12",    barcode: "8901234500073", name: "Watercolor Marker Set 12-Color", category: "Art & Craft",      supplier: "Atelier Pigment Co.",    uom: "pack",  costPrice: 22.00, sellingPrice: 39.50, quantityOnHand: 14,  reorderLevel: 20,  status: "active", taxRate: 17, location: "E-03-D", updatedAt: "2026-05-23" },
  { id: "i-008", sku: "STC-CL-LRG",    barcode: "8901234500080", name: "Stapler Heavy Duty Large",        category: "Office Supplies",  supplier: "Pacific Office Goods",   uom: "unit",  costPrice: 14.50, sellingPrice: 24.00, quantityOnHand: 0,   reorderLevel: 10,  status: "pending", taxRate: 17, location: "D-04-B", updatedAt: "2026-05-15" },
  { id: "i-009", sku: "USB-32G-V3",    barcode: "8901234500097", name: "USB Flash Drive 32GB v3.0",      category: "Tech Accessories", supplier: "Beacon Tech Imports",    uom: "unit",  costPrice: 8.00,  sellingPrice: 14.99, quantityOnHand: 88,  reorderLevel: 25,  status: "active", taxRate: 17, location: "F-01-C", updatedAt: "2026-05-22" },
  { id: "i-010", sku: "BAG-BP-NV",     barcode: "8901234500103", name: "Student Backpack 18L Navy",      category: "School Bags",      supplier: "Beacon Tech Imports",    uom: "unit",  costPrice: 28.00, sellingPrice: 49.99, quantityOnHand: 41,  reorderLevel: 15,  status: "active", taxRate: 17, location: "G-01-A", updatedAt: "2026-05-18" },
  { id: "i-011", sku: "INK-BLK-30",    barcode: "8901234500110", name: "Refill Ink Bottle Black 30ml",   category: "Stationery",       supplier: "Caldwell Paper Mills",   uom: "unit",  costPrice: 3.40,  sellingPrice: 6.50,  quantityOnHand: 18,  reorderLevel: 30,  status: "active", taxRate: 17, location: "A-06-E", updatedAt: "2026-05-24" },
  { id: "i-012", sku: "FLD-MAN-A4",    barcode: "8901234500127", name: "Manila File Folder A4",          category: "Office Supplies",  supplier: "Pacific Office Goods",   uom: "pack",  costPrice: 5.20,  sellingPrice: 9.00,  quantityOnHand: 196, reorderLevel: 50,  status: "active", taxRate: 17, location: "D-02-A", updatedAt: "2026-05-17" },
  { id: "i-013", sku: "HBK-CLS-22",    barcode: "8901234500134", name: "Hardback Classics Anthology",    category: "Books & Journals", supplier: "Northstar Publishing",   uom: "unit",  costPrice: 15.50, sellingPrice: 28.00, quantityOnHand: 64,  reorderLevel: 18,  status: "active", taxRate: 17, location: "C-12-B", updatedAt: "2026-05-21" },
  { id: "i-014", sku: "PNT-ACR-12",    barcode: "8901234500141", name: "Acrylic Paint Set 12 x 22ml",    category: "Art & Craft",      supplier: "Atelier Pigment Co.",    uom: "pack",  costPrice: 19.00, sellingPrice: 32.50, quantityOnHand: 27,  reorderLevel: 15,  status: "active", taxRate: 17, location: "E-04-A", updatedAt: "2026-05-16" },
  { id: "i-015", sku: "CABL-USC-1M",   barcode: "8901234500158", name: "USB-C Cable 1m Braided",         category: "Tech Accessories", supplier: "Beacon Tech Imports",    uom: "unit",  costPrice: 4.20,  sellingPrice: 9.99,  quantityOnHand: 142, reorderLevel: 40,  status: "active", taxRate: 17, location: "F-02-A", updatedAt: "2026-05-22" },
  { id: "i-016", sku: "GLP-30-12",     barcode: "8901234500165", name: "Glue Stick 30g — 12pk",          category: "Stationery",       supplier: "Caldwell Paper Mills",   uom: "pack",  costPrice: 7.50,  sellingPrice: 13.20, quantityOnHand: 8,   reorderLevel: 20,  status: "active", taxRate: 17, location: "A-09-C", updatedAt: "2026-05-23" },
  { id: "i-017", sku: "TXT-MAT-A2",    barcode: "8901234500172", name: "Watercolor Sheet A2 300gsm",      category: "Art & Craft",      supplier: "Atelier Pigment Co.",    uom: "pack",  costPrice: 9.80,  sellingPrice: 17.50, quantityOnHand: 53,  reorderLevel: 20,  status: "active", taxRate: 17, location: "E-01-B", updatedAt: "2026-05-19" },
  { id: "i-018", sku: "DSK-ORG-MTL",   barcode: "8901234500189", name: "Desk Organizer Metal Mesh",      category: "Office Supplies",  supplier: "Pacific Office Goods",   uom: "unit",  costPrice: 11.00, sellingPrice: 21.50, quantityOnHand: 12,  reorderLevel: 8,   status: "discontinued", taxRate: 17, location: "D-08-A", updatedAt: "2026-04-12" },
];

// ── Transactions ─────────────────────────────────────────────────
export const TRANSACTIONS: Transaction[] = [
  { id: "t-001", txnNumber: "BKS-SALE-202600218", txnType: "sale",       txnStatus: "confirmed", txnDate: "2026-05-25", party: "Walk-in Customer",        partyType: "customer", itemCount: 5,  subtotal: 142.50, tax: 24.23,  total: 166.73,  createdBy: "Diego Rivera" },
  { id: "t-002", txnNumber: "BKS-PURC-202600055", txnType: "purchase",   txnStatus: "confirmed", txnDate: "2026-05-25", party: "Caldwell Paper Mills",    partyType: "supplier", itemCount: 12, subtotal: 4820.00, tax: 819.40, total: 5639.40, createdBy: "Priya Shah" },
  { id: "t-003", txnNumber: "BKS-SALE-202600219", txnType: "sale",       txnStatus: "confirmed", txnDate: "2026-05-24", party: "Brookfield High School",  partyType: "customer", itemCount: 24, subtotal: 1820.00, tax: 309.40, total: 2129.40, createdBy: "Diego Rivera" },
  { id: "t-004", txnNumber: "BKS-SALE-202600220", txnType: "sale",       txnStatus: "draft",     txnDate: "2026-05-25", party: "Lyra Hartman",            partyType: "customer", itemCount: 3,  subtotal: 86.50,  tax: 14.71,  total: 101.21,  createdBy: "Diego Rivera" },
  { id: "t-005", txnNumber: "BKS-ADJ-202600012",  txnType: "adjustment_out", txnStatus: "confirmed", txnDate: "2026-05-23", party: "Damaged stock",     partyType: "supplier", itemCount: 1,  subtotal: 67.50,  tax: 0,      total: 67.50,    createdBy: "Priya Shah" },
  { id: "t-006", txnNumber: "BKS-PURC-202600056", txnType: "purchase",   txnStatus: "confirmed", txnDate: "2026-05-22", party: "Atelier Pigment Co.",     partyType: "supplier", itemCount: 8,  subtotal: 1640.00, tax: 278.80, total: 1918.80, createdBy: "Alex Morgan" },
  { id: "t-007", txnNumber: "BKS-SALE-202600221", txnType: "sale",       txnStatus: "confirmed", txnDate: "2026-05-22", party: "Walk-in Customer",        partyType: "customer", itemCount: 7,  subtotal: 218.40, tax: 37.13,  total: 255.53,  createdBy: "Diego Rivera" },
  { id: "t-008", txnNumber: "BKS-RET-202600003",  txnType: "return_sale", txnStatus: "confirmed", txnDate: "2026-05-21", party: "Walk-in Customer",       partyType: "customer", itemCount: 2,  subtotal: 47.00,  tax: 7.99,   total: 54.99,    createdBy: "Diego Rivera" },
  { id: "t-009", txnNumber: "BKS-SALE-202600222", txnType: "sale",       txnStatus: "void",      txnDate: "2026-05-20", party: "Walk-in Customer",        partyType: "customer", itemCount: 4,  subtotal: 132.00, tax: 22.44,  total: 154.44,   createdBy: "Diego Rivera" },
  { id: "t-010", txnNumber: "BKS-SALE-202600223", txnType: "sale",       txnStatus: "confirmed", txnDate: "2026-05-19", party: "Greenfield Library",      partyType: "customer", itemCount: 18, subtotal: 1140.00, tax: 193.80, total: 1333.80, createdBy: "Priya Shah" },
  { id: "t-011", txnNumber: "BKS-PURC-202600057", txnType: "purchase",   txnStatus: "confirmed", txnDate: "2026-05-18", party: "Beacon Tech Imports",     partyType: "supplier", itemCount: 6,  subtotal: 3120.00, tax: 530.40, total: 3650.40, createdBy: "Alex Morgan" },
  { id: "t-012", txnNumber: "BKS-SALE-202600224", txnType: "sale",       txnStatus: "confirmed", txnDate: "2026-05-18", party: "Walk-in Customer",        partyType: "customer", itemCount: 9,  subtotal: 287.50, tax: 48.88,  total: 336.38,   createdBy: "Diego Rivera" },
];

// ── Accounts (Chart of Accounts) ─────────────────────────────────
export const ACCOUNTS: Account[] = [
  { id: "a-1100", code: "1100", name: "Cash & Bank",          type: "asset",     balance: 142_580.45, isSystem: true },
  { id: "a-1110", code: "1110", name: "Petty Cash",           type: "asset",     balance: 1_245.00,   isSystem: true },
  { id: "a-1200", code: "1200", name: "Inventory Asset",      type: "asset",     balance: 286_140.18, isSystem: true },
  { id: "a-1300", code: "1300", name: "Accounts Receivable",  type: "asset",     balance: 18_420.00,  isSystem: true },
  { id: "a-2000", code: "2000", name: "Accounts Payable",     type: "liability", balance: 55_462.25,  isSystem: true },
  { id: "a-2100", code: "2100", name: "Tax Payable",          type: "liability", balance: 8_240.50,   isSystem: true },
  { id: "a-3000", code: "3000", name: "Owner's Capital",      type: "equity",    balance: 250_000.00, isSystem: true },
  { id: "a-3100", code: "3100", name: "Retained Earnings",    type: "equity",    balance: 134_682.88, isSystem: true },
  { id: "a-4000", code: "4000", name: "Sales Revenue",        type: "revenue",   balance: 218_540.30, isSystem: true },
  { id: "a-4100", code: "4100", name: "Other Income",         type: "revenue",   balance: 1_820.00,   isSystem: false },
  { id: "a-5000", code: "5000", name: "Cost of Goods Sold",   type: "expense",   balance: 124_802.40, isSystem: true },
  { id: "a-5100", code: "5100", name: "Rent Expense",         type: "expense",   balance: 14_400.00,  isSystem: false },
  { id: "a-5200", code: "5200", name: "Utilities Expense",    type: "expense",   balance: 3_240.18,   isSystem: false },
  { id: "a-5300", code: "5300", name: "Salaries Expense",     type: "expense",   balance: 42_180.00,  isSystem: false },
];

// ── Ledger Entries ───────────────────────────────────────────────
export const LEDGER_ENTRIES: LedgerEntry[] = [
  { id: "l-001", date: "2026-05-25", txnNumber: "BKS-SALE-202600218", description: "Sale — BKS-SALE-202600218",     debitAccount: "Cash & Bank",        creditAccount: "Sales Revenue",     amount: 166.73,  reference: "BKS-SALE-202600218", createdBy: "Diego Rivera" },
  { id: "l-002", date: "2026-05-25", txnNumber: "BKS-SALE-202600218", description: "COGS — BKS-SALE-202600218",     debitAccount: "Cost of Goods Sold", creditAccount: "Inventory Asset",   amount: 86.20,   reference: "BKS-SALE-202600218", createdBy: "Diego Rivera" },
  { id: "l-003", date: "2026-05-25", txnNumber: "BKS-PURC-202600055", description: "Purchase — BKS-PURC-202600055", debitAccount: "Inventory Asset",    creditAccount: "Accounts Payable",  amount: 5639.40, reference: "BKS-PURC-202600055", createdBy: "Priya Shah" },
  { id: "l-004", date: "2026-05-24", txnNumber: "BKS-SALE-202600219", description: "Sale — BKS-SALE-202600219",     debitAccount: "Accounts Receivable",creditAccount: "Sales Revenue",     amount: 2129.40, reference: "BKS-SALE-202600219", createdBy: "Diego Rivera" },
  { id: "l-005", date: "2026-05-24", txnNumber: "BKS-SALE-202600219", description: "COGS — BKS-SALE-202600219",     debitAccount: "Cost of Goods Sold", creditAccount: "Inventory Asset",   amount: 1140.00, reference: "BKS-SALE-202600219", createdBy: "Diego Rivera" },
  { id: "l-006", date: "2026-05-23", txnNumber: "BKS-ADJ-202600012",  description: "Stock write-off — damaged",     debitAccount: "Cost of Goods Sold", creditAccount: "Inventory Asset",   amount: 67.50,   reference: "DAMAGE-2026-0045",  createdBy: "Priya Shah" },
  { id: "l-007", date: "2026-05-22", txnNumber: "BKS-PURC-202600056", description: "Purchase — BKS-PURC-202600056", debitAccount: "Inventory Asset",    creditAccount: "Accounts Payable",  amount: 1918.80, reference: "BKS-PURC-202600056", createdBy: "Alex Morgan" },
  { id: "l-008", date: "2026-05-22", txnNumber: "BKS-SALE-202600221", description: "Sale — BKS-SALE-202600221",     debitAccount: "Cash & Bank",        creditAccount: "Sales Revenue",     amount: 255.53,  reference: "BKS-SALE-202600221", createdBy: "Diego Rivera" },
  { id: "l-009", date: "2026-05-22", txnNumber: "BKS-SALE-202600221", description: "COGS — BKS-SALE-202600221",     debitAccount: "Cost of Goods Sold", creditAccount: "Inventory Asset",   amount: 132.40,  reference: "BKS-SALE-202600221", createdBy: "Diego Rivera" },
  { id: "l-010", date: "2026-05-21", txnNumber: "BKS-RET-202600003",  description: "Return — BKS-RET-202600003",    debitAccount: "Sales Revenue",      creditAccount: "Cash & Bank",       amount: 54.99,   reference: "BKS-RET-202600003",  createdBy: "Diego Rivera" },
  { id: "l-011", date: "2026-05-19", txnNumber: "BKS-SALE-202600223", description: "Sale — BKS-SALE-202600223",     debitAccount: "Accounts Receivable",creditAccount: "Sales Revenue",     amount: 1333.80, reference: "BKS-SALE-202600223", createdBy: "Priya Shah" },
  { id: "l-012", date: "2026-05-18", txnNumber: "BKS-PURC-202600057", description: "Purchase — BKS-PURC-202600057", debitAccount: "Inventory Asset",    creditAccount: "Accounts Payable",  amount: 3650.40, reference: "BKS-PURC-202600057", createdBy: "Alex Morgan" },
  { id: "l-013", date: "2026-05-15", txnNumber: "JV-202600022",       description: "Monthly rent payment",          debitAccount: "Rent Expense",       creditAccount: "Cash & Bank",       amount: 2400.00, reference: "JV-202600022",       createdBy: "Alex Morgan" },
  { id: "l-014", date: "2026-05-12", txnNumber: "JV-202600021",       description: "Utility bill — May",            debitAccount: "Utilities Expense",  creditAccount: "Cash & Bank",       amount: 540.18,  reference: "ELEC-2026-05",       createdBy: "Alex Morgan" },
];

// ── Users ────────────────────────────────────────────────────────
export const SYSTEM_USERS: SystemUser[] = [
  { id: "u-001", fullName: "Alex Morgan",   username: "owner",   email: "alex.morgan@bks.shop",   roles: ["owner"],            status: "active",   lastLogin: "25-05-2026 09:14", avatarColor: "#f59e0b" },
  { id: "u-002", fullName: "Priya Shah",    username: "manager", email: "priya.shah@bks.shop",    roles: ["manager"],          status: "active",   lastLogin: "25-05-2026 08:42", avatarColor: "#0ea5e9" },
  { id: "u-003", fullName: "Diego Rivera",  username: "cashier", email: "diego.rivera@bks.shop",  roles: ["cashier"],          status: "active",   lastLogin: "25-05-2026 09:01", avatarColor: "#14b8a6" },
  { id: "u-004", fullName: "Naomi Osei",    username: "auditor", email: "naomi.osei@bks.shop",    roles: ["auditor"],          status: "active",   lastLogin: "24-05-2026 17:30", avatarColor: "#a78bfa" },
  { id: "u-005", fullName: "Mei Tanaka",    username: "mei.t",   email: "mei.tanaka@bks.shop",    roles: ["cashier"],          status: "active",   lastLogin: "25-05-2026 08:55", avatarColor: "#f472b6" },
  { id: "u-006", fullName: "Liam Whitaker", username: "liam.w",  email: "liam.w@bks.shop",        roles: ["manager","auditor"],status: "inactive", lastLogin: "12-05-2026 14:20", avatarColor: "#22d3ee" },
];

// ── Time-series for charts ───────────────────────────────────────
export const SALES_TREND_30D = [
  { date: "Apr 26", sales: 1840, purchases: 920 },
  { date: "Apr 27", sales: 2120, purchases: 600 },
  { date: "Apr 28", sales: 1980, purchases: 4200 },
  { date: "Apr 29", sales: 2480, purchases: 800 },
  { date: "Apr 30", sales: 2210, purchases: 1100 },
  { date: "May 01", sales: 2850, purchases: 6800 },
  { date: "May 02", sales: 3120, purchases: 1450 },
  { date: "May 03", sales: 2640, purchases: 920 },
  { date: "May 04", sales: 2480, purchases: 1100 },
  { date: "May 05", sales: 2920, purchases: 3200 },
  { date: "May 06", sales: 3380, purchases: 1480 },
  { date: "May 07", sales: 3140, purchases: 800 },
  { date: "May 08", sales: 2780, purchases: 4600 },
  { date: "May 09", sales: 2920, purchases: 1240 },
  { date: "May 10", sales: 3210, purchases: 1080 },
  { date: "May 11", sales: 3540, purchases: 920 },
  { date: "May 12", sales: 3320, purchases: 5400 },
  { date: "May 13", sales: 2980, purchases: 1180 },
  { date: "May 14", sales: 3120, purchases: 920 },
  { date: "May 15", sales: 3680, purchases: 2400 },
  { date: "May 16", sales: 3920, purchases: 1320 },
  { date: "May 17", sales: 3540, purchases: 980 },
  { date: "May 18", sales: 3820, purchases: 3650 },
  { date: "May 19", sales: 4120, purchases: 1240 },
  { date: "May 20", sales: 3680, purchases: 920 },
  { date: "May 21", sales: 3940, purchases: 1080 },
  { date: "May 22", sales: 4280, purchases: 1918 },
  { date: "May 23", sales: 3920, purchases: 1240 },
  { date: "May 24", sales: 4580, purchases: 980 },
  { date: "May 25", sales: 4720, purchases: 5639 },
];

export const CATEGORY_REVENUE = [
  { name: "Books & Journals", revenue: 64_240, color: "#f59e0b" },
  { name: "Stationery",       revenue: 48_120, color: "#0ea5e9" },
  { name: "Office Supplies",  revenue: 32_450, color: "#14b8a6" },
  { name: "Art & Craft",      revenue: 28_380, color: "#a78bfa" },
  { name: "Tech Accessories", revenue: 24_650, color: "#f472b6" },
  { name: "School Bags",      revenue: 12_840, color: "#22d3ee" },
];

export const TOP_ITEMS = [
  { name: "Premium A4 Notebook", units: 482, revenue: 3615 },
  { name: "Glide-Tip Ballpoint", units: 412, revenue: 8235 },
  { name: "Graphite Pencil 2B",  units: 386, revenue: 4246 },
  { name: "USB-C Cable 1m",      units: 248, revenue: 2477 },
  { name: "Manila File Folder",  units: 220, revenue: 1980 },
];

export const PROFIT_LOSS_MONTHLY = [
  { month: "Dec", revenue: 78_400, expenses: 52_120, profit: 26_280 },
  { month: "Jan", revenue: 84_120, expenses: 56_840, profit: 27_280 },
  { month: "Feb", revenue: 79_380, expenses: 54_200, profit: 25_180 },
  { month: "Mar", revenue: 92_580, expenses: 61_240, profit: 31_340 },
  { month: "Apr", revenue: 98_240, expenses: 64_180, profit: 34_060 },
  { month: "May", revenue: 108_540, expenses: 68_120, profit: 40_420 },
];

// ── Helpers ──────────────────────────────────────────────────────

/**
 * Currency formatter — Pakistani Rupee.
 *
 * `Intl.NumberFormat` with `currency: "PKR"` renders the symbol as either
 * "PKR" or "Rs" depending on the host's CLDR data, which is not reliable
 * across browsers and Node versions. We format the number with en-PK
 * grouping and prepend a hard-coded "Rs " so the output is identical
 * everywhere the app runs.
 */
export const formatCurrency = (n: number) =>
  `Rs ${new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)}`;

export const formatNumber = (n: number, fractionDigits = 0) =>
  new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(n);

/**
 * Pad a number to two digits ("3" → "03").
 */
const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Parse a value into a Date without surprises:
 *   - "YYYY-MM-DD"            → local-midnight Date (avoids the UTC shift
 *                              that `new Date("2026-05-25")` produces)
 *   - "YYYY-MM-DD HH:mm[:ss]" → local Date
 *   - any other ISO / Date    → passed through to the Date constructor
 */
function parseDate(value: string | Date): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== "string" || value.trim() === "") return null;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  const dateTime =
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (dateTime) {
    const [, y, m, d, hh, mi, ss] = dateTime;
    return new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mi),
      ss ? Number(ss) : 0,
    );
  }

  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Format a date as "DD-MM-YYYY". Returns "—" for missing / unparseable
 * input so table cells never crash on a bad row.
 */
export const formatDate = (value: string | Date | null | undefined): string => {
  if (value === null || value === undefined) return "—";
  const d = parseDate(value);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
};

/**
 * Format a date as "DD-MM-YYYY HH:mm" (24-hour). Same fallback semantics
 * as `formatDate`.
 */
export const formatDateTime = (
  value: string | Date | null | undefined,
): string => {
  if (value === null || value === undefined) return "—";
  const d = parseDate(value);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/** Short relative label used in tooltips / sparklines. */
export const formatRelative = (iso: string) => {
  const d = parseDate(iso);
  if (!d) return "—";
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}`;
};
