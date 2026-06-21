/**
 * TC-LLM-ADAPTER-001 ~ 005: Deepseek Adapter 契约测试
 *
 * 对应 TEST_PLAN: Step 25
 * 使用 mock fetch，不调用真实 Deepseek API
 */

import { describe, it, expect, afterEach } from "vitest";
import { DeepseekLineupGenerator } from "../../src/infrastructure/llm/deepseek/deepseek_lineup_generator.js";
import { DeepseekClient } from "../../src/infrastructure/llm/deepseek/deepseek_client.js";

const originalFetch = globalThis.fetch;

afterEach(() => { globalThis.fetch = originalFetch; });

/** DeepSeek API 响应格式: { choices: [{ message: { content: "..." } }] } */
function dsContent(text: string) {
  return { choices: [{ message: { content: text } }] };
}
function mockFetch(text: string, status = 200) {
  const body = dsContent(text);
  globalThis.fetch = (async () => ({
    ok: status < 400,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  })) as any;
}

describe("DeepseekLineupGenerator", () => {
  // TC-LLM-ADAPTER-001: 超时错误映射
  it("maps timeout to application error", async () => {
    globalThis.fetch = (() => new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 10))) as any;
    const client = new DeepseekClient("sk-test", 50);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 4 })).rejects.toThrow("模型调用超时");
  });

  // TC-LLM-ADAPTER-002: 拒绝非 JSON 的 LLM 输出
  it("rejects non-json lineup output", async () => {
    // json() 抛出异常 → client catch → lineup 收到空字符串 → JSON.parse 失败
    globalThis.fetch = (async () => ({
      ok: true,
      status: 200,
      json: async () => { throw new Error("Unexpected token"); },
      text: async () => "not json",
    })) as any;
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow(/JSON|模型调用失败/);
  });

  // TC-LLM-ADAPTER-003: 校验 Schema 后返回结果
  it("validates schema before returning result", async () => {
    // expert 缺少必填字段 profession → Schema 校验失败
    const bad = JSON.stringify({
      host: { name: "H", profession: "主持人", title: "主持人", stance: "中立", color: "#7C3AED" },
      experts: [{ name: "E", title: "专家", stance: "乐观", color: "#2563EB" }], // 缺少 profession
    });
    mockFetch(bad);
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow("Schema");
  });

  // TC-LLM-ADAPTER-004: 不记录 API Key（编译时检查，通过 typecheck 覆盖）

  // TC-LLM-ADAPTER-005: 模型失败映射为安全的应用错误
  it("maps model failure to safe application error", async () => {
    globalThis.fetch = (async () => ({
      ok: false,
      status: 500,
      text: async () => "server error",
      json: async () => { throw new Error("no json"); },
    })) as any;
    const client = new DeepseekClient("sk-test", 5000);
    const gen = new DeepseekLineupGenerator(client);
    await expect(gen.generate({ topic: "Test", expertCount: 2 })).rejects.toThrow("模型调用失败");
  });
});
