// Jest test bootstrap
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_must_be_at_least_32_chars_long";
process.env.JWT_EXPIRES_IN = "8h";
process.env.BCRYPT_ROUNDS = "4";
process.env.DB_HOST = process.env.DB_HOST || "localhost";
process.env.DB_PORT = process.env.DB_PORT || "5432";
process.env.DB_NAME = process.env.DB_NAME || "bookkeeping_shop_test";
process.env.DB_USER = process.env.DB_USER || "bks_dev_user";
process.env.DB_PASSWORD = process.env.DB_PASSWORD || "test_password";

jest.setTimeout(30_000);
