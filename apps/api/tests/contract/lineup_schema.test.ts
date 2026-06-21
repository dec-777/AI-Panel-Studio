/**
 * TC-SCHEMA-LINEUP-01 ~ 03: LineupGenerationResult schema
 *
 * 对应 TEST_PLAN: Step 06 (Task 06), SPEC §6.6, §19.1
 */

import { describe, it, expect } from "vitest";
import {
  GeneratedParticipantSchema,
  LineupGenerationResultSchema,
} from "@ai-panel/shared";

describe("LineupGenerationResult schema", () => {
  // TC-SCHEMA-LINEUP-01
  it("accepts valid lineup output", () => {
    const valid = {
      host: {
        name: "林知远",
        profession: "科技评论主持人",
        title: "圆桌主持人",
        stance: "中立串联",
        color: "#7C3AED",
      },
      experts: [
        {
          name: "周启明",
          profession: "AI 工程负责人",
          title: "技术乐观派",
          stance: "AI 创造新岗位",
          color: "#2563EB",
        },
        {
          name: "陈思远",
          profession: "计算机教育教授",
          title: "教育保守派",
          stance: "AI 无法替代创造力",
          color: "#DC2626",
        },
      ],
    };
    expect(() => LineupGenerationResultSchema.parse(valid)).not.toThrow();
  });

  // TC-SCHEMA-LINEUP-02
  it("rejects missing host fields", () => {
    const invalid = {
      host: { name: "只有名字" },
      experts: [],
    };
    expect(() => LineupGenerationResultSchema.parse(invalid)).toThrow();
  });

  it("rejects missing expert fields", () => {
    const invalid = {
      host: {
        name: "林知远",
        profession: "科技评论主持人",
        title: "圆桌主持人",
        stance: "中立串联",
        color: "#7C3AED",
      },
      experts: [{ name: "缺字段" }],
    };
    expect(() => LineupGenerationResultSchema.parse(invalid)).toThrow();
  });

  it("rejects non-hex color in lineup", () => {
    const invalid = {
      host: {
        name: "林知远",
        profession: "科技评论主持人",
        title: "圆桌主持人",
        stance: "中立串联",
        color: "purple",
      },
      experts: [],
    };
    expect(() => LineupGenerationResultSchema.parse(invalid)).toThrow();
  });

  it("rejects empty experts array with empty host stub", () => {
    const invalid = {
      host: {
        name: "", profession: "", title: "", stance: "", color: "",
      },
      experts: [],
    };
    expect(() => LineupGenerationResultSchema.parse(invalid)).toThrow();
  });
});

describe("GeneratedParticipant schema", () => {
  it("accepts valid participant", () => {
    expect(() =>
      GeneratedParticipantSchema.parse({
        name: "周启明",
        profession: "AI 工程负责人",
        title: "技术乐观派",
        stance: "AI 创造新岗位",
        color: "#2563EB",
      })
    ).not.toThrow();
  });

  it("rejects missing fields", () => {
    expect(() =>
      GeneratedParticipantSchema.parse({ name: "周启明" })
    ).toThrow();
  });
});
