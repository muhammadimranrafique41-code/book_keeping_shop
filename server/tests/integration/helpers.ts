/**
 * Integration test helpers.
 *
 * The integration suite requires a reachable PostgreSQL instance (the
 * test database is created/cleaned per run via `sequelize.sync({ force: true })`).
 * If no database is reachable, the suite calls `skipIfNoDb()` to declare
 * itself skipped rather than fail — letting unit tests still run in CI.
 */
import jwt from "jsonwebtoken";
import { sequelize } from "../../src/config/database";
import { env } from "../../src/config/env";

let dbAvailable: boolean | null = null;

export async function isDatabaseReachable(): Promise<boolean> {
  if (dbAvailable !== null) return dbAvailable;
  try {
    await sequelize.authenticate();
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
  return dbAvailable;
}

export function tokenFor(roles: string[], userId = "test-user-id"): string {
  return jwt.sign(
    { sub: userId, username: "tester", roles },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

export const auth = (token: string) => ({
  Authorization: `Bearer ${token}`,
});
