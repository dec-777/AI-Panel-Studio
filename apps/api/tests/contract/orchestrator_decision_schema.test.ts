/**
 * TC-SCHEMA-DECISION-01: OrchestratorDecision schema
 *
 * 对应 TEST_PLAN: Step 06 (Task 06), SPEC §6.7, §19.2
 */

import { describe, it, expect } from "vitest";
import { OrchestratorDecisionSchema } from "@ai-panel/shared";

describe("OrchestratorDecision schema", () => {
  it("accepts valid decision with nextSpeakerId", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: "expert_002",
        action: "expert_refute",
        reasonPublic: "他与上一位专家存在明显分歧",
        shouldEnd: false,
      })
    ).not.toThrow();
  });

  it("accepts end decision with host summary", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: "host_001",
        action: "host_summary",
        reasonPublic: "讨论已充分",
        shouldEnd: true,
      })
    ).not.toThrow();
  });

  it("accepts opening with host", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: "host_001",
        action: "host_opening",
        reasonPublic: "开始讨论",
        shouldEnd: false,
      })
    ).not.toThrow();
  });

  it("accepts null nextSpeakerId per SPEC type contract", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: null,
        action: "end_discussion",
        reasonPublic: "讨论已充分",
        shouldEnd: true,
      })
    ).not.toThrow();
  });

  it("rejects missing nextSpeakerId", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        action: "expert_reply",
        reasonPublic: "missing speaker",
        shouldEnd: false,
      })
    ).toThrow();
  });

  it("rejects invalid action", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: "expert_001",
        action: "invalid_action",
        reasonPublic: "bad",
        shouldEnd: false,
      })
    ).toThrow();
  });

  it("rejects missing reasonPublic", () => {
    expect(() =>
      OrchestratorDecisionSchema.parse({
        nextSpeakerId: "expert_001",
        action: "expert_reply",
        shouldEnd: false,
      })
    ).toThrow();
  });
});
