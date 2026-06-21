/**
 * API DTO Schema 契约测试
 *
 * 对应 TEST_PLAN: 契约测试范围, SPEC §8.2~§8.8
 */

import { describe, it, expect } from "vitest";
import {
  CreateDiscussionSchema,
  StartDiscussionSchema,
  EndDiscussionSchema,
} from "@ai-panel/shared";

describe("CreateDiscussionSchema", () => {
  it("accepts valid request with topic and expertCount", () => {
    expect(() =>
      CreateDiscussionSchema.parse({
        topic: "AI 是否会取代初级程序员",
        expertCount: 4,
      })
    ).not.toThrow();
  });

  it("accepts request without expertCount (defaults in domain)", () => {
    expect(() =>
      CreateDiscussionSchema.parse({ topic: "AI 是否会取代初级程序员" })
    ).not.toThrow();
  });

  it("rejects empty topic", () => {
    expect(() => CreateDiscussionSchema.parse({ topic: "" })).toThrow();
  });

  it("rejects missing topic", () => {
    expect(() => CreateDiscussionSchema.parse({ expertCount: 4 })).toThrow();
  });

  it("rejects non-integer expertCount", () => {
    expect(() =>
      CreateDiscussionSchema.parse({ topic: "Test", expertCount: 3.5 })
    ).toThrow();
  });
});

describe("StartDiscussionSchema", () => {
  it("accepts empty body", () => {
    expect(() => StartDiscussionSchema.parse({})).not.toThrow();
  });
});

describe("EndDiscussionSchema", () => {
  it("accepts with reason", () => {
    expect(() =>
      EndDiscussionSchema.parse({ reason: "user_requested" })
    ).not.toThrow();
  });

  it("accepts empty body (reason is optional)", () => {
    expect(() => EndDiscussionSchema.parse({})).not.toThrow();
  });
});
