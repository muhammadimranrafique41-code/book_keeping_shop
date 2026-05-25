import {
    DataTypes,
    Model,
    type CreationOptional,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/database";

export class LedgerEntry extends Model<
  InferAttributes<LedgerEntry>,
  InferCreationAttributes<LedgerEntry>
> {
  declare id: CreationOptional<string>;
  declare transactionId: ForeignKey<string>;
  declare entryDate: string | Date;
  declare debitAccountId: ForeignKey<string>;
  declare creditAccountId: ForeignKey<string>;
  declare amount: number;
  declare description: string;
  declare reference: CreationOptional<string | null>;
  declare isReversal: CreationOptional<boolean>;
  declare reversalOf: CreationOptional<string | null>;
  declare createdBy: ForeignKey<string>;
  declare createdAt: CreationOptional<Date>;
  // NOTE: no updatedAt / deletedAt — append-only.
}

LedgerEntry.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    transactionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "transaction_id",
    },
    entryDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "entry_date",
    },
    debitAccountId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "debit_account_id",
    },
    creditAccountId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "credit_account_id",
    },
    amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
      validate: { min: 0.01 },
    },
    description: { type: DataTypes.STRING(500), allowNull: false },
    reference: { type: DataTypes.STRING(100), allowNull: true },
    isReversal: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: "is_reversal",
    },
    reversalOf: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "reversal_of",
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "created_by",
    },
    createdAt: {
      type: DataTypes.DATE,
      field: "created_at",
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "LedgerEntry",
    tableName: "ledger_entries",
    paranoid: false,
    timestamps: true,
    updatedAt: false, // immutable: no updatedAt column
    indexes: [
      { fields: ["transaction_id"] },
      { fields: ["debit_account_id", "entry_date"] },
      { fields: ["credit_account_id", "entry_date"] },
      { fields: ["entry_date"] },
      { fields: ["created_by"] },
    ],
    hooks: {
      // Application-level guard. Database triggers (see migration) are the
      // primary defense — these hooks just give a friendlier message if
      // someone tries to .save() or .destroy() a loaded instance.
      beforeUpdate: () => {
        throw new Error(
          "LedgerEntry is append-only. Create a reversal entry instead.",
        );
      },
      beforeDestroy: () => {
        throw new Error("LedgerEntry is append-only and cannot be deleted.");
      },
    },
  },
);
