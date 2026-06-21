/**
 * TC-DS-IGP-01 ~ 03: InsightGroundingPolicy
 *
 * 对应 TEST_PLAN: Step 11 + §5.5.2, FR-020/021/022
 */

import { describe, it, expect } from "vitest";
import { InsightGroundingPolicy } from "../../../../src/domain/discussion/services/insight_grounding_policy.js";

const policy = new InsightGroundingPolicy();

function msg(id: string, participantId: string, speakerRole: string, content: string, stance: string) {
  return { id, participantId, speakerRole, content, stance };
}

const transcript = [
  msg("m1", "host_1", "host", "欢迎来到圆桌讨论", "中立"),
  msg("m2", "e1", "expert", "AI 会替代重复性初级工作", "技术乐观"),
  msg("m3", "e2", "expert", "AI 无法替代创造力和系统设计", "教育保守"),
  msg("m4", "e1", "expert", "但初级岗位会大量减少", "技术乐观"),
];

describe("InsightGroundingPolicy", () => {
  // TC-DS-IGP-01: accepts insight grounded by transcript
  it("accepts consensus with related message IDs in transcript", () => {
    const result = policy.check(transcript, {
      consensus: [{ content: "AI 会改变初级岗位", relatedMessageIds: ["m2", "m4"] }],
      disagreements: [],
    });
    expect(result.accepted.length).toBe(1);
    expect(result.rejected.length).toBe(0);
  });

  it("accepts consensus using keyword matching in transcript", () => {
    const result = policy.check(transcript, {
      consensus: [{ content: "AI 会替代重复性初级工作" }],
      disagreements: [],
    });
    expect(result.accepted.length).toBe(1);
  });

  // TC-DS-IGP-02: rejects consensus without transcript basis
  it("rejects consensus with nonexistent message IDs", () => {
    const result = policy.check(transcript, {
      consensus: [{ content: "fake", relatedMessageIds: ["m99"] }],
      disagreements: [],
    });
    expect(result.rejected.length).toBe(1);
  });

  it("rejects consensus with no keyword match in transcript", () => {
    const result = policy.check(transcript, {
      consensus: [{ content: "量子计算将改变世界" }],
      disagreements: [],
    });
    expect(result.rejected.length).toBe(1);
    expect(result.rejected[0].reason).toContain("transcript");
  });

  // TC-DS-IGP-03: rejects disagreement without conflicting messages
  it("accepts disagreement with two different participant messages", () => {
    const result = policy.check(transcript, {
      consensus: [],
      disagreements: [{ content: "对 AI 替代程度有分歧", relatedMessageIds: ["m2", "m3"] }],
    });
    expect(result.accepted.length).toBe(1);
  });

  it("rejects disagreement with only one participant's messages", () => {
    const result = policy.check(transcript, {
      consensus: [],
      disagreements: [{ content: "分歧", relatedMessageIds: ["m2", "m4"] }],
    });
    // m2 and m4 are both from e1 — not a valid disagreement
    expect(result.rejected.length).toBe(1);
    expect(result.rejected[0].reason).toContain("不同参与者");
  });

  it("rejects disagreement without relatedMessageIds when no stance conflict detectable", () => {
    const result = policy.check(transcript, {
      consensus: [],
      disagreements: [{ content: "不知道在说什么" }],
    });
    expect(result.rejected.length).toBe(1);
  });
});
