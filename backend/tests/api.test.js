const request = require("supertest");

// Mock environment for tests
process.env.NODE_ENV = "test";
process.env.API_KEY = "test-api-key";
process.env.GEMINI_API_KEY = "test-gemini-key";
process.env.SMTP_HOST = "smtp.test.com";
process.env.SMTP_USER = "test@test.com";
process.env.SMTP_PASS = "testpass";

const app = require("../src/index");

describe("Health Check", () => {
  it("GET /api/health should return 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain("running");
  });
});

describe("API Security", () => {
  it("POST /api/analyze without API key should return 401", async () => {
    const res = await request(app).post("/api/analyze");
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/analyze with wrong API key should return 403", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .set("x-api-key", "wrong-key");
    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/analyze without file should return 400", async () => {
    const res = await request(app)
      .post("/api/analyze")
      .set("x-api-key", "test-api-key");
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe("Swagger Docs", () => {
  it("GET /api-docs should return 200 (HTML)", async () => {
    const res = await request(app).get("/api-docs/").redirects(5);
    expect(res.statusCode).toBe(200);
  });

  it("GET /swagger.json should return OpenAPI spec", async () => {
    const res = await request(app).get("/swagger.json");
    expect(res.statusCode).toBe(200);
    expect(res.body.openapi).toBe("3.0.0");
    expect(res.body.info.title).toContain("Sales Insight");
  });
});

describe("404 Handler", () => {
  it("GET /nonexistent without auth should return 401", async () => {
    const res = await request(app).get("/nonexistent");
    expect(res.statusCode).toBe(401);
  });

  it("GET /nonexistent with auth should return 404", async () => {
    const res = await request(app)
      .get("/nonexistent")
      .set("x-api-key", "test-api-key");
    expect(res.statusCode).toBe(404);
    expect(res.body.error).toContain("not found");
  });
});
