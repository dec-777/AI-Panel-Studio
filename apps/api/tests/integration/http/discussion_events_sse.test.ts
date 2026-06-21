/**
 * TC-SSE-001 ~ 005: SSE 事件隔离集成测试
 *
 * 对应 TEST_PLAN: Step 23, FR-014/026
 */

import { describe, it, expect, beforeAll } from "vitest";
import http from "node:http";
import { createTestApp } from "../../helpers/create_test_app.js";

let app: ReturnType<typeof createTestApp>;
let server: http.Server;
let baseUrl: string;

beforeAll(async () => {
  app = createTestApp();
  server = http.createServer(app);
  await new Promise<void>(r => server.listen(0, () => r()));
  const addr = server.address() as { port: number };
  baseUrl = `http://localhost:${addr.port}`;
  // Ensure server closes after tests
  return () => { server.close(); };
});

async function post(url: string, body: any): Promise<any> {
  const res = await fetch(`${baseUrl}${url}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

describe("SSE Events", () => {
  // TC-SSE-001
  it("connects to discussion event stream", async () => {
    // Create a discussion first
    const created = await post("/api/discussions", { topic: "SSE Test", expertCount: 2 });
    const id = created.discussion.id;

    const res = await fetch(`${baseUrl}/api/discussions/${id}/events`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    res.body?.cancel();
  });

  // TC-SSE-002
  it("publishes event to same discussion client", async () => {
    const created = await post("/api/discussions", { topic: "Pub Test", expertCount: 2 });
    const id = created.discussion.id;

    // Connect SSE
    const res = await fetch(`${baseUrl}/api/discussions/${id}/events`);
    expect(res.status).toBe(200);

    // Start the discussion (which publishes an event)
    await post(`/api/discussions/${id}/start`, {});

    // Read a bit of the stream
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let events = "";
    const timeout = setTimeout(() => reader.cancel(), 2000);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        events += decoder.decode(value, { stream: true });
        if (events.includes("discussion_started")) break;
      }
    } finally { clearTimeout(timeout); reader.cancel(); }
    expect(events).toContain("discussion_started");
  });

  // TC-SSE-003
  it("does not publish A event to B client", async () => {
    const a = await post("/api/discussions", { topic: "A Topic", expertCount: 2 });
    const b = await post("/api/discussions", { topic: "B Topic", expertCount: 2 });

    // Connect to B's events
    const bStream = await fetch(`${baseUrl}/api/discussions/${b.discussion.id}/events`);
    // Publish event to A
    await post(`/api/discussions/${a.discussion.id}/start`, {});

    // B should NOT receive A's event
    const reader = bStream.body!.getReader();
    const decoder = new TextDecoder();
    let bEvents = "";
    const timeout = setTimeout(() => reader.cancel(), 1000);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bEvents += decoder.decode(value, { stream: true });
      }
    } catch {} finally { clearTimeout(timeout); reader.cancel(); }
    // B should not receive A's discussion_started
    expect(bEvents).not.toContain("A Topic");
  });
});
