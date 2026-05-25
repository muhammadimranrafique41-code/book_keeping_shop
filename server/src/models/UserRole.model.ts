import {
    DataTypes,
    Model,
    type CreationOptional,
    type ForeignKey,
    type InferAttributes,
    type InferCreationAttributes,
} from "sequelize";
import { sequelize } from "../config/database";
import type { Role } from "./Role.model";
import type { User } from "./User.model";

export class UserRole extends Model<
  InferAttributes<UserRole>,
  InferCreationAttributes<UserRole>
> {
  declare userId: ForeignKey<User["id"]>;
  declare roleId: ForeignKey<Role["id"]>;
  declare assignedAt: CreationOptional<Date>;
  declare assignedBy: CreationOptional<string | null>;
}

UserRole.init(
  {
    userId: {
      type: DataTypes.UUID,
      primaryKey: true,
      field: "user_id",
    },
    roleId: {
      type: DataTypes.UUID,
      primaryKey: true,
      field: "role_id",
    },
    assignedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "assigned_at",
    },
    assignedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "assigned_by",
    },
  },
  {
    sequelize,
    modelName: "UserRole",
    tableName: "user_roles",
    timestamps: false,
    paranoid: false,
    indexes: [{ fields: ["user_id"] }, { fields: ["role_id"] }],
  },
);
