/**
 * Set a custom password for any user in the database.
 *
 * Usage:
 *   node scripts/set-password.cjs <username> <newPassword>
 *
 * Example:
 *   node scripts/set-password.cjs owner MyStrongP@ss123
 *
 * Hashes the password with bcrypt (cost 10) and updates the row in-place.
 */
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { Sequelize } = require("sequelize");

const [, , username, newPassword] = process.argv;

if (!username || !newPassword) {
  console.error(
    "Usage: node scripts/set-password.cjs <username> <newPassword>",
  );
  process.exit(1);
}

if (newPassword.length < 6) {
  console.error("❌ Password must be at least 6 characters.");
  process.exit(1);
}

const useUrl = Boolean(process.env.DATABASE_URL);
const sslEnabled =
  process.env.DB_SSL === "true" ||
  process.env.NODE_ENV === "production" ||
  (process.env.DATABASE_URL || "").includes("sslmode=require");

const dialectOptions = sslEnabled
  ? { ssl: { require: true, rejectUnauthorized: false } }
  : undefined;

const sequelize = useUrl
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: "postgres",
      dialectOptions,
      logging: false,
    })
  : new Sequelize({
      dialect: "postgres",
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME,
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      dialectOptions,
      logging: false,
    });

(async () => {
  try {
    const hash = bcrypt.hashSync(newPassword, 10);
    const [, count] = await sequelize.query(
      `UPDATE users
         SET password_hash = :hash, updated_at = NOW()
       WHERE username = :username
         AND deleted_at IS NULL`,
      {
        replacements: { hash, username },
      },
    );

    const rowCount = typeof count === "number" ? count : count?.rowCount ?? 0;
    if (!rowCount) {
      console.error(`❌ No active user found with username "${username}"`);
      process.exit(1);
    }
    console.info(`✅ Password updated for user "${username}".`);
    await sequelize.close();
  } catch (err) {
    console.error("❌ Failed:", err.message);
    process.exit(1);
  }
})();
