/**
 * TC-DS-DSP-01 ~ 02, TC-AGG-DS-01: DiscussionStartPolicy
 *
 * 对应 TEST_PLAN: Step 09, FR-010/011
 */

import { describe, it, expect } from "vitest";
import { DiscussionStartPolicy } from "../../../../src/domain/discussion/services/discussion_start_policy.js";
import { DiscussionSession } from "../../../../src/domain/discussion/entities/discussion_session.js";
import { Participant } from "../../../../src/domain/discussion/entities/participant.js";
import { FixedClock } from "../../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../fakes/deterministic_id_generator.js";
import { DiscussionStatus } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const policy = new DiscussionStartPolicy();

function makeDiscussion(expertCount = 4) {
  return DiscussionSession.create({
    topic: "Test", expertCount,
    clock: new FixedClock(frozen), idGen: new DeterministicIdGenerator("disc"),
  });
}

function makeHost(discId: string, idPrefix = "host") {
  return Participant.createHost({
    discussionId: discId, name: "主持人", profession: "P", title: "T",
    stance: "中立", color: "#7C3AED", sortOrder: 0,
    clock: new FixedClock(frozen), idGen: new DeterministicIdGenerator(idPrefix),
  });
}

function makeExpert(discId: string, idPrefix = "expert") {
  return Participant.createExpert({
    discussionId: discId, name: "专家", profession: "P", title: "T",
    stance: "立场", color: "#2563EB", sortOrder: 1,
    clock: new FixedClock(frozen), idGen: new DeterministicIdGenerator(idPrefix),
  });
}

describe("DiscussionStartPolicy", () => {
  // TC-DS-DSP-01
  it("allows start with complete participants", () => {
    const ds = makeDiscussion(3);
    const host = makeHost(ds.id);
    const experts = [makeExpert(ds.id, "e1"), makeExpert(ds.id, "e2"), makeExpert(ds.id, "e3")];
    const result = policy.check(ds, [host, ...experts]);
    expect(result.allowed).toBe(true);
  });

  // TC-DS-DSP-02
  it("rejects start when status is not preparing", () => {
    const ds = makeDiscussion();
    ds.markFailed("err", new FixedClock(frozen));
    const host = makeHost(ds.id);
    const result = policy.check(ds, [host]);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("preparing");
  });

  it("rejects start with no host", () => {
    const ds = makeDiscussion(2);
    const experts = [makeExpert(ds.id, "e1"), makeExpert(ds.id, "e2")];
    const result = policy.check(ds, experts);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("主持人");
  });

  it("rejects start with wrong number of experts", () => {
    const ds = makeDiscussion(4);
    const host = makeHost(ds.id);
    const experts = [makeExpert(ds.id, "e1"), makeExpert(ds.id, "e2")];
    const result = policy.check(ds, [host, ...experts]);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("专家");
  });

  // TC-AGG-DS-01
  it("rejects participants from another discussion", () => {
    const ds = makeDiscussion(2);
    const host = makeHost("other-disc-id");
    const experts = [makeExpert("other-disc-id", "e1"), makeExpert("other-disc-id", "e2")];
    const result = policy.check(ds, [host, ...experts]);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("讨论");
  });
});
