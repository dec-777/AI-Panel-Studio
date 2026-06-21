/**
 * TC-LLM-ADAPTER-001 ~ 005: Deepseek Adapter 契约测试
 *
 * 对应 TEST_PLAN: Step 25
 * 使用 mock fetch，不调用真实 Deepseek API
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DeepseekLineupGenerator } from "../../src/infrastructure/llm/deepseek/deepseek_lineup_generator.js";
import { DeepseekClient } from "../../src/infrastructure/llm/deepseek/deepseek_client.js";

const originalFetch = globalThis.fetch;

afterEach(() => { globalThis.fetch = originalFetch; });

/** Wrap content in DeepSeek API response format: { choices: [{ message: { content } }] } */
function ds(content: unknown) { return { choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] }; }
function mockFetch(content: unknown, status = 200) {
  globalThis.fetch = (async () => ({ ok: status < 400, status, json: async () => ds(content), text: async () => JSON.stringify(ds(content)) })) as any;
}

describe("DeepseekLineupGenerator", () => {
  // TC-LLM-ADAPTER-001
  it("maps timeout to application error", async () => {
    globalThis.fetch = (() => new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 10))) as any;
    const client = new DeepseekClient("sk-test", 50);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 4 })).rejects.toThrow("模型调用超时");
  });

  // TC-LLM-ADAPTER-002
  it("rejects non-json lineup output", async () => {
    globalThis.fetch = (async () => ({ ok: true, status: 200, json: async () => { throw new Error("invalid json"); }, text: async () => "not json" })) as any;
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow(/JSON|模型调用失败/);
  });

  // TC-LLM-ADAPTER-003
  it("validates schema before returning result", async () => {
    mockFetch({ host: { name: "H" }, experts: [] }); // missing fields, expert count mismatch
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow("Schema");
  });

  // TC-LLM-ADAPTER-005
  it("maps model failure to safe application error", async () => {
    globalThis.fetch = (async () => ({ ok: false, status: 500, text: async () => "server error" })) as any;
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow("模型调用失败");
  });
});
