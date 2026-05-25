import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { Role, User, sequelize } from "../models";
import type { CreateUserDto, LoginDto } from "../schemas/auth.schema";
import { ApiError } from "../utils/ApiError";

export class AuthService {
  async login(dto: LoginDto) {
    const user = await User.scope("withSecret").findOne({
      where: { username: dto.username },
      include: [{ model: Role, as: "roles" }],
    });
    if (!user || user.status !== "active") {
      throw ApiError.unauthorized("Invalid credentials");
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw ApiError.unauthorized("Invalid credentials");

    await user.update({ lastLoginAt: new Date() });

    const roles = (user.roles ?? []).map((r) => r.name);
    const token = jwt.sign(
      { sub: user.id, username: user.username, roles },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN } as SignOptions,
    );

    return {
      accessToken: token,
      tokenType: "Bearer",
      expiresIn: parseExpiresInToSeconds(env.JWT_EXPIRES_IN),
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        roles,
      },
    };
  }

  async createUser(dto: CreateUserDto, _createdBy?: string) {
    const existing = await User.findOne({
      where: { username: dto.username },
    });
    if (existing) throw ApiError.conflict("Username already taken");

    const passwordHash = await bcrypt.hash(dto.password, env.BCRYPT_ROUNDS);

    return sequelize.transaction(async (t) => {
      const user = await User.create(
        {
          username: dto.username,
          email: dto.email,
          fullName: dto.fullName,
          phone: dto.phone ?? null,
          passwordHash,
          status: "active",
        },
        { transaction: t },
      );

      const roleRows = await Role.findAll({
        where: { name: dto.roles },
        transaction: t,
      });
      if (roleRows.length !== dto.roles.length) {
        throw ApiError.badRequest("One or more roles not found");
      }

      // Sequelize 6 generates `setRoles` from the User.belongsToMany(Role)
      // association declared in models/index.ts. The previous `$set` call
      // (sequelize-typescript syntax) silently no-oped under vanilla
      // Sequelize, leaving every newly-created user with zero roles.
      await (
        user as User & {
          setRoles: (
            roles: Role[],
            options: { transaction: typeof t },
          ) => Promise<void>;
        }
      ).setRoles(roleRows, { transaction: t });

      // Re-fetch with roles eagerly loaded so the controller returns the
      // full record (with role names) in the success envelope.
      const withRoles = await User.findByPk(user.id, {
        include: [{ model: Role, as: "roles" }],
        transaction: t,
      });

      return withRoles ?? user;
    });
  }

  async me(userId: string) {
    const user = await User.findByPk(userId, {
      include: [{ model: Role, as: "roles" }],
    });
    if (!user) throw ApiError.notFound("User not found");
    return user;
  }
}

function parseExpiresInToSeconds(value: string): number {
  // Supports formats like "8h", "30m", "3600", "2d"
  const m = /^(\d+)\s*([smhd]?)$/i.exec(value.trim());
  if (!m) return 28_800;
  const n = Number(m[1]);
  const unit = (m[2] || "s").toLowerCase();
  const mult = unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86_400;
  return n * mult;
}

export const authService = new AuthService();
