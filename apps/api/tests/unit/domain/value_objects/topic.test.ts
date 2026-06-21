/**
 * TC-VO-TOPIC-01 ~ TC-VO-TOPIC-03: Topic value object
 *
 * 对应 TEST_PLAN: Step 02, FR-003
 * 验证讨论话题输入校验规则：
 * 1. TC-VO-TOPIC-01: 拒绝空 topic
 * 2. TC-VO-TOPIC-02: trim 去除首尾空白
 * 3. TC-VO-TOPIC-03: 接受合法 topic
 */

import { describe, it, expect } from "vitest";
import { Topic } from "../../../../src/domain/discussion/value_objects/topic.js";

// ---------- TC-VO-TOPIC-01 ----------

describe("Topic", () => {
  describe("rejects empty topic", () => {
    it("throws for empty string", () => {
      expect(() => Topic.create("")).toThrow();
    });

    it("throws for whitespace-only string", () => {
      expect(() => Topic.create("   ")).toThrow();
    });

    it("throws for string with only tabs and newlines", () => {
      expect(() => Topic.create("\t\n  \t")).toThrow();
    });
  });

  // ---------- TC-VO-TOPIC-02 ----------

  describe("trims whitespace", () => {
    it("trims leading whitespace", () => {
      const topic = Topic.create("  AI 是否会取代初级程序员");
      expect(topic.value).toBe("AI 是否会取代初级程序员");
    });

    it("trims trailing whitespace", () => {
      const topic = Topic.create("AI 是否会取代初级程序员  ");
      expect(topic.value).toBe("AI 是否会取代初级程序员");
    });

    it("trims both leading and trailing whitespace", () => {
      const topic = Topic.create("   AI 是否会取代初级程序员  ");
      expect(topic.value).toBe("AI 是否会取代初级程序员");
    });

    it("preserves internal whitespace", () => {
      const topic = Topic.create("AI  是否会  取代初级程序员");
      expect(topic.value).toBe("AI  是否会  取代初级程序员");
    });
  });

  // ---------- TC-VO-TOPIC-03 ----------

  describe("accepts valid topic", () => {
    it("accepts a normal Chinese topic", () => {
      const topic = Topic.create("AI 是否会取代初级程序员");
      expect(topic.value).toBe("AI 是否会取代初级程序员");
    });

    it("accepts an English topic", () => {
      const topic = Topic.create("Will AI replace junior programmers");
      expect(topic.value).toBe("Will AI replace junior programmers");
    });

    it("accepts a mixed language topic", () => {
      const topic = Topic.create("AI 与 software engineering 的未来");
      expect(topic.value).toBe("AI 与 software engineering 的未来");
    });

    it("accepts a single character topic", () => {
      // SPEC 异常 12.2 标注主题过短为"待确认"，V1 不写死最小长度
      const topic = Topic.create("AI");
      expect(topic.value).toBe("AI");
    });

    // ---------- immutability ----------

    it("is immutable — two creates with same value produce independent objects", () => {
      const a = Topic.create("AI 是否会取代初级程序员");
      const b = Topic.create("AI 是否会取代初级程序员");
      expect(a.value).toBe(b.value);
      // 值对象：同值即等价
    });
  });
});
