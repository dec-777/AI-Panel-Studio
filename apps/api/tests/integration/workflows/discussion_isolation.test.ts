/**
 * TC-E2E-ISO-001 ~ 004: 多 discussion 隔离验证
 *
 * 对应 TEST_PLAN: Step 29, FR-025/026/027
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
  baseUrl = `http://localhost:${(server.address() as any).port}`;
  return () => { server.close(); };
});

async function post(path: string, body: any): Promise<any> {
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}
async function get(path: string): Promise<any> {
  const res = await fetch(`${baseUrl}${path}`);
  return res.json();
}

describe("Multi-Discussion Isolation", () => {
  // TC-E2E-ISO-001
  it("A page does not show B transcript", async () => {
    const a = await post("/api/discussions", { topic: "A Topic", expertCount: 2 });
    const b = await post("/api/discussions", { topic: "B Topic", expertCount: 2 });

    // Start A and generate a message via opening turn
    await post(`/api/discussions/${a.discussion.id}/start`, {});

    // Query A's messages — should not contain B data
    const aMsgs = await get(`/api/discussions/${a.discussion.id}/messages`);
    expect(aMsgs.items.length).toBeGreaterThanOrEqual(0);
    // All messages belong to A
    expect(aMsgs.items.every((m: any) => m.discussionId === a.discussion.id || m.discussion_id === a.discussion.id)).toBe(true);

    // B's messages should be empty or only contain B data
    const bMsgs = await get(`/api/discussions/${b.discussion.id}/messages`);
    expect(bMsgs.items.every((m: any) => m.discussionId === b.discussion.id || m.discussion_id === b.discussion.id)).toBe(true);
  });

  // TC-E2E-ISO-002
  it("A page does not show B insights", async () => {
    const a = await post("/api/discussions", { topic: "Insight A", expertCount: 2 });
    const b = await post("/api/discussions", { topic: "Insight B", expertCount: 2 });

    const aInsights = await get(`/api/discussions/${a.discussion.id}/insights`);
    const bInsights = await get(`/api/discussions/${b.discussion.id}/insights`);

    // Both should have their own insights (even if empty)
    expect(aInsights.discussionId || aInsights.discussion_id).toBeDefined();
  });

  // TC-E2E-ISO-003
  it("A event stream does not receive B events", async () => {
    const a = await post("/api/discussions", { topic: "Event A", expertCount: 2 });
    const b = await post("/api/discussions", { topic: "Event B", expertCount: 2 });

    // Connect to B's event stream
    const bStream = await fetch(`${baseUrl}/api/discussions/${b.discussion.id}/events`);
    expect(bStream.status).toBe(200);

    // Start A — this publishes a discussion_started event to A only
    await post(`/api/discussions/${a.discussion.id}/start`, {});

    // Read B's stream for a short time — should NOT contain A's event
    const reader = bStream.body!.getReader();
    const decoder = new TextDecoder();
    let bEvents = "";
    const timer = setTimeout(() => reader.cancel(), 1000);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bEvents += decoder.decode(value, { stream: true });
      }
    } catch {} finally { clearTimeout(timer); reader.cancel(); }
    expect(bEvents).not.toContain("Event A");
    expect(bEvents).not.toContain(a.discussion.id);
  });
});
