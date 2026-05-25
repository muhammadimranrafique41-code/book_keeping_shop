import request from "supertest";
import { createApp } from "../../src/app";

const app = createApp();

describe("POST /api/v1/auth/login (integration — validation)", () => {
  it("rejects empty body with 400", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects missing password", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ username: "owner" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/v1/auth/me", () => {
  it("requires auth", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });
});
