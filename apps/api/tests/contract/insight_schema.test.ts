/**
 * TC-SCHEMA-INSIGHT-01 ~ 02: InsightExtractionResult schema
 *
 * 对应 TEST_PLAN: Step 06 (Task 06), SPEC §6.8, §19.4
 */

import { describe, it, expect } from "vitest";
import { InsightExtractionResultSchema } from "@ai-panel/shared";

describe("InsightExtractionResult schema", () => {
  // TC-SCHEMA-INSIGHT-01
  it("accepts valid insight output", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({
        consensus: [
          "多位专家都认为 AI 会改变初级岗位的工作内容。",
        ],
        disagreements: [
          "专家们对 AI 是否会大规模替代初级程序员存在分歧。",
        ],
      })
    ).not.toThrow();
  });

  it("accepts empty consensus and disagreements", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({
        consensus: [],
        disagreements: [],
      })
    ).not.toThrow();
  });

  // TC-SCHEMA-INSIGHT-02
  it("rejects non-array consensus", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({
        consensus: "not an array",
        disagreements: [],
      })
    ).toThrow();
  });

  it("rejects non-array disagreements", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({
        consensus: [],
        disagreements: "not an array",
      })
    ).toThrow();
  });

  it("rejects missing fields", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({ consensus: [] })
    ).toThrow();
  });

  it("rejects extra object wrapping (e.g. markdown json block)", () => {
    expect(() =>
      InsightExtractionResultSchema.parse({
        result: {
          consensus: [],
          disagreements: [],
        },
      })
    ).toThrow();
  });
});
