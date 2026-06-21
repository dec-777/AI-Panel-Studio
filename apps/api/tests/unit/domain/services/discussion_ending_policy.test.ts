/**
 * TC-DS-DEP-01 ~ 04: DiscussionEndingPolicy
 *
 * 对应 TEST_PLAN: Step 18, FR-023/024
 */

import { describe, it, expect } from "vitest";
import { DiscussionEndingPolicy } from "../../../../src/domain/discussion/services/discussion_ending_policy.js";
import { DiscussionSession } from "../../../../src/domain/discussion/entities/discussion_session.js";
import { FixedClock } from "../../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../fakes/deterministic_id_generator.js";
import { DiscussionStatus } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const c = new FixedClock(frozen);
const ig = (p: string) => new DeterministicIdGenerator(p);
const policy = new DiscussionEndingPolicy();

function makeRunning(msgCount = 0) {
  const ds = DiscussionSession.create({ topic: "T", expertCount: 4, clock: c, idGen: ig("d") });
  ds.status = DiscussionStatus.running as any;
  for (let i = 0; i < msgCount; i++) ds.incrementMessageCount();
  return ds;
}

describe("DiscussionEndingPolicy", () => {
  // TC-DS-DEP-01
  it("should end when maxMessages reached (auto)", () => {
    const ds = makeRunning(12);
    const result = policy.check(ds, "auto", 12);
    expect(result.shouldClose).toBe(true);
  });

  it("should not end when below maxMessages (auto)", () => {
    const ds = makeRunning(5);
    const result = policy.check(ds, "auto", 12);
    expect(result.shouldClose).toBe(false);
  });

  // TC-DS-DEP-02
  it("allows manual end only when running", () => {
    const ds = makeRunning();
    expect(policy.check(ds, "manual").shouldClose).toBe(true);
  });

  it("rejects manual end when not running", () => {
    const ds = makeRunning();
    ds.status = DiscussionStatus.preparing as any;
    expect(policy.check(ds, "manual").shouldClose).toBe(false);
  });

  // TC-DS-DEP-03
  it("treats orchestrator shouldEnd as close signal", () => {
    const ds = makeRunning();
    expect(policy.check(ds, "orchestrator").shouldClose).toBe(true);
  });

  // TC-DS-DEP-04
  it("rejects ending policy evaluation after failed", () => {
    const ds = makeRunning();
    ds.markFailed("err", c);
    expect(policy.check(ds, "auto", 12).shouldClose).toBe(false);
    expect(policy.check(ds, "manual").shouldClose).toBe(false);
    expect(policy.check(ds, "orchestrator").shouldClose).toBe(false);
  });

  it("rejects ending policy after ended", () => {
    const ds = makeRunning();
    ds.markEnded(c);
    expect(policy.check(ds, "manual").shouldClose).toBe(false);
  });
});
