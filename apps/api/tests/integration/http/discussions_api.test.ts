/**
 * TC-API-001 ~ 011: HTTP API 集成测试
 * 使用 supertest + Fake LLM + InMemory repos
 *
 * 对应 TEST_PLAN: Step 22
 */

import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createTestApp } from "../../helpers/create_test_app.js";

let app: ReturnType<typeof createTestApp>;

beforeAll(() => { app = createTestApp(); });

describe("GET /api/discussions", () => {
  it("returns running discussions", async () => {
    // First create a discussion
    await request(app).post("/api/discussions").send({ topic: "AI 讨论", expertCount: 3 });
    const res = await request(app).get("/api/discussions");
    expect(res.status).toBe(200);
    expect(res.body.items).toBeDefined();
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });
});

describe("POST /api/discussions", () => {
  it("creates discussion and lineup", async () => {
    const res = await request(app).post("/api/discussions").send({ topic: "AI 是否会取代初级程序员", expertCount: 4 });
    expect(res.status).toBe(201);
    expect(res.body.discussion.status).toBe("preparing");
    expect(res.body.participants).toBeDefined();
  });

  it("rejects empty topic (400)", async () => {
    const res = await request(app).post("/api/discussions").send({ topic: "", expertCount: 4 });
    expect(res.status).toBe(400);
  });

  it("uses default expertCount 4", async () => {
    const res = await request(app).post("/api/discussions").send({ topic: "Test" });
    expect(res.status).toBe(201);
    expect(res.body.discussion.expertCount).toBe(4);
  });
});

describe("GET /api/discussions/:id", () => {
  it("returns detail", async () => {
    const create = await request(app).post("/api/discussions").send({ topic: "Detail test", expertCount: 2 });
    const id = create.body.discussion.id;
    const res = await request(app).get(`/api/discussions/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.discussion.topic).toBe("Detail test");
  });

  it("returns 404 for nonexistent discussion", async () => {
    const res = await request(app).get("/api/discussions/nonexistent");
    expect(res.status).toBe(404);
  });
});

describe("POST /api/discussions/:id/start", () => {
  it("starts discussion", async () => {
    const create = await request(app).post("/api/discussions").send({ topic: "Start test", expertCount: 2 });
    const id = create.body.discussion.id;
    const res = await request(app).post(`/api/discussions/${id}/start`).send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("running");
  });

  it("returns 404 for nonexistent", async () => {
    const res = await request(app).post("/api/discussions/nonexistent/start").send({});
    expect(res.status).toBe(404);
  });
});

describe("GET /api/discussions/:id/messages", () => {
  it("returns transcript", async () => {
    const create = await request(app).post("/api/discussions").send({ topic: "Msg test", expertCount: 2 });
    const id = create.body.discussion.id;
    const res = await request(app).get(`/api/discussions/${id}/messages`);
    expect(res.status).toBe(200);
    expect(res.body.items).toBeDefined();
  });
});

describe("GET /api/discussions/:id/insights", () => {
  it("returns latest insight", async () => {
    const create = await request(app).post("/api/discussions").send({ topic: "Insight test", expertCount: 2 });
    const id = create.body.discussion.id;
    const res = await request(app).get(`/api/discussions/${id}/insights`);
    expect(res.status).toBe(200);
  });
});

describe("POST /api/discussions/:id/end", () => {
  it("manually ends discussion", async () => {
    const create = await request(app).post("/api/discussions").send({ topic: "End test", expertCount: 2 });
    const id = create.body.discussion.id;
    await request(app).post(`/api/discussions/${id}/start`).send({});
    const res = await request(app).post(`/api/discussions/${id}/end`).send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ended");
  });
});
