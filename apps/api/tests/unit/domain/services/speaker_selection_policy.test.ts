/**
 * TC-DS-SSP-01 ~ 03, TC-FR017-03: SpeakerSelectionPolicy
 *
 * 对应 TEST_PLAN: Step 10, §5.5.1 判定算法, FR-016/017/023
 */

import { describe, it, expect } from "vitest";
import { SpeakerSelectionPolicy } from "../../../../src/domain/discussion/services/speaker_selection_policy.js";

const policy = new SpeakerSelectionPolicy();
const E1 = "expert_001"; const E2 = "expert_002";
const E3 = "expert_003"; const E4 = "expert_004";
const lineup = [E1, E2, E3, E4];

describe("SpeakerSelectionPolicy", () => {
  // TC-DS-SSP-01: rejects missing or unknown nextSpeakerId
  it("rejects unknown speaker not in lineup", () => {
    const result = policy.check(lineup, [E1, E2], "unknown_id");
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("unknown_speaker");
  });

  it("allows known speaker in lineup", () => {
    const result = policy.check(lineup, [E1, E2], E3);
    expect(result.allowed).toBe(true);
  });

  // TC-DS-SSP-02: rejects same expert 3 times consecutively
  it("rejects same expert speaking three times in a row", () => {
    const result = policy.check(lineup, [E1, E1], E1);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("same_expert_three_times");
  });

  it("allows same expert twice but different third", () => {
    const result = policy.check(lineup, [E1, E1], E2);
    expect(result.allowed).toBe(true);
  });

  it("rejects when only expert speaks twice then selected again", () => {
    // 仅 1 位专家时，符合连续 3 次的条件
    const singleLineup = [E1];
    const result = policy.check(singleLineup, [E1, E1], E1);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("same_expert_three_times");
  });

  // TC-DS-SSP-03: detects strict mechanical rotation
  it("detects strict E1→E2→E3→E4→E1 rotation", () => {
    const result = policy.check(lineup, [E1, E2, E3, E4, E1], E2);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("strict_rotation");
  });

  it("allows non-strict order like E1,E3,E2,E4,E1 → E3", () => {
    const result = policy.check(lineup, [E1, E3, E2, E4, E1], E3);
    expect(result.allowed).toBe(true);
  });

  // TC-FR017-03: fallback — empty history is always ok (except unknown speaker)
  it("allows first expert selection (empty history)", () => {
    const result = policy.check(lineup, [], E1);
    expect(result.allowed).toBe(true);
  });

  it("detects rotation with only 2 experts", () => {
    const twoLineup = [E1, E2];
    // E1, E2, E1 → next E2 would complete the rotation pattern
    const result = policy.check(twoLineup, [E1, E2, E1], E2);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("strict_rotation");
  });
});
