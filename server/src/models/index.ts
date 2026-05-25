/**
 * Model registry — central wiring of all Sequelize associations.
 *
 * Importing this module loads every model and applies its relations,
 * which is required before any query runs. Always import from here:
 *
 *   import { InventoryItem, Transaction, ... } from "../models";
 */
import { sequelize } from "../config/database";

import { Account } from "./Account.model";
import { Category } from "./Category.model";
import { InventoryItem } from "./InventoryItem.model";
import { LedgerEntry } from "./LedgerEntry.model";
import { Role } from "./Role.model";
import { Supplier } from "./Supplier.model";
import { Transaction } from "./Transaction.model";
import { TransactionLine } from "./TransactionLine.model";
import { User } from "./User.model";
import { UserRole } from "./UserRole.model";

// ── Users ↔ Roles (many-to-many via UserRole) ───────────────────────
User.belongsToMany(Role, {
  through: UserRole,
  foreignKey: "userId",
  otherKey: "roleId",
  as: "roles",
});
Role.belongsToMany(User, {
  through: UserRole,
  foreignKey: "roleId",
  otherKey: "userId",
  as: "users",
});

// ── Categories self-reference ──────────────────────────────────────
Category.belongsTo(Category, { as: "parent", foreignKey: "parentId" });
Category.hasMany(Category, { as: "children", foreignKey: "parentId" });

// ── Suppliers (audit) ──────────────────────────────────────────────
Supplier.belongsTo(User, { foreignKey: "createdBy", as: "creator" });

// ── Inventory items ────────────────────────────────────────────────
InventoryItem.belongsTo(Category, { foreignKey: "categoryId", as: "category" });
InventoryItem.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });
InventoryItem.belongsTo(User, { foreignKey: "createdBy", as: "creator" });
InventoryItem.belongsTo(User, { foreignKey: "updatedBy", as: "updater" });

Category.hasMany(InventoryItem, { foreignKey: "categoryId", as: "items" });
Supplier.hasMany(InventoryItem, { foreignKey: "supplierId", as: "items" });

// ── Transactions ───────────────────────────────────────────────────
Transaction.hasMany(TransactionLine, {
  foreignKey: "transactionId",
  as: "lines",
  onDelete: "CASCADE",
});
Transaction.belongsTo(User, { foreignKey: "createdBy", as: "creator" });
Transaction.belongsTo(User, { foreignKey: "confirmedBy", as: "confirmer" });

TransactionLine.belongsTo(Transaction, {
  foreignKey: "transactionId",
  as: "transaction",
});
TransactionLine.belongsTo(InventoryItem, {
  foreignKey: "inventoryItemId",
  as: "item",
});

// ── Accounts (chart of accounts) ───────────────────────────────────
Account.belongsTo(Account, { as: "parent", foreignKey: "parentId" });
Account.hasMany(Account, { as: "children", foreignKey: "parentId" });

// ── Ledger entries ─────────────────────────────────────────────────
LedgerEntry.belongsTo(Transaction, {
  foreignKey: "transactionId",
  as: "transaction",
});
LedgerEntry.belongsTo(Account, {
  foreignKey: "debitAccountId",
  as: "debitAccount",
});
LedgerEntry.belongsTo(Account, {
  foreignKey: "creditAccountId",
  as: "creditAccount",
});
LedgerEntry.belongsTo(User, { foreignKey: "createdBy", as: "creator" });
LedgerEntry.belongsTo(LedgerEntry, {
  foreignKey: "reversalOf",
  as: "reverses",
});

Transaction.hasMany(LedgerEntry, {
  foreignKey: "transactionId",
  as: "ledgerEntries",
});
Account.hasMany(LedgerEntry, {
  foreignKey: "debitAccountId",
  as: "debitEntries",
});
Account.hasMany(LedgerEntry, {
  foreignKey: "creditAccountId",
  as: "creditEntries",
});

export {
    Account,
    Category,
    InventoryItem,
    LedgerEntry,
    Role, sequelize, Supplier,
    Transaction,
    TransactionLine,
    User,
    UserRole
};

