import request from "supertest";
import { createApp } from "../../src/app";
import { auth, isDatabaseReachable, tokenFor } from "./helpers";

const app = createApp();

describe("POST /api/v1/inventory/items (integration)", () => {
  let dbOk = false;

  beforeAll(async () => {
    dbOk = await isDatabaseReachable();
    if (!dbOk) {
      // eslint-disable-next-line no-console
      console.warn("⚠️  Skipping integration tests — no test database reachable");
    }
  });

  it("rejects missing auth (401)", async () => {
    const res = await request(app).post("/api/v1/inventory/items").send({});
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects insufficient role (403)", async () => {
    const token = tokenFor(["cashier"]);
    const res = await request(app)
      .post("/api/v1/inventory/items")
      .set(auth(token))
      .send({
        sku: "TEST-001",
        name: "Test",
        costPrice: 1,
        sellingPrice: 2,
      });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects invalid payload (400)", async () => {
    const token = tokenFor(["owner"]);
    const res = await request(app)
      .post("/api/v1/inventory/items")
      .set(auth(token))
      .send({
        sku: "BAD SKU WITH SPACES",
        name: "x",
        costPrice: -1,
        sellingPrice: 0,
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });
});

describe("POST /api/v1/inventory/items/:id/adjust-stock (integration)", () => {
  it("rejects insufficient role (403)", async () => {
    const token = tokenFor(["cashier"]);
    const res = await request(app)
      .post("/api/v1/inventory/items/abc/adjust-stock")
      .set(auth(token))
      .send({ adjustment: -1, reason: "test" });
    expect(res.status).toBe(403);
  });

  it("validates body", async () => {
    const token = tokenFor(["owner"]);
    const res = await request(app)
      .post("/api/v1/inventory/items/abc/adjust-stock")
      .set(auth(token))
      .send({ adjustment: 0, reason: "" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/v1/transactions/:id/confirm (integration)", () => {
  it("rejects missing auth", async () => {
    const res = await request(app).post(
      "/api/v1/transactions/some-id/confirm",
    );
    expect(res.status).toBe(401);
  });

  it("rejects cashier role (403)", async () => {
    const token = tokenFor(["cashier"]);
    const res = await request(app)
      .post("/api/v1/transactions/some-id/confirm")
      .set(auth(token));
    expect(res.status).toBe(403);
  });
});
