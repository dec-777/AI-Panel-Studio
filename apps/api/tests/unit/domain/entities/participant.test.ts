/**
 * TC-ENT-P-01 ~ TC-ENT-P-05: Participant entity
 *
 * 对应 TEST_PLAN: Step 06, SPEC §6.2, §10.5
 */

import { describe, it, expect } from "vitest";
import { Participant } from "../../../../src/domain/discussion/entities/participant.js";
import { FixedClock } from "../../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../fakes/deterministic_id_generator.js";
import { ParticipantRole, ParticipantStatus } from "@ai-panel/shared";
import { FocusSummary } from "../../../../src/domain/discussion/value_objects/focus_summary.js";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const clock = new FixedClock(frozen);
const idGen = new DeterministicIdGenerator("part");
const discId = "disc_0001";

describe("Participant", () => {
  // TC-ENT-P-01
  describe("createHost", () => {
    it("creates a host with role=host and status=idle", () => {
      const host = Participant.createHost({
        discussionId: discId, name: "林知远", profession: "科技评论主持人",
        title: "圆桌主持人", stance: "中立串联", color: "#7C3AED",
        sortOrder: 0, clock, idGen,
      });
      expect(host.role).toBe(ParticipantRole.host);
      expect(host.status).toBe(ParticipantStatus.idle);
      expect(host.sortOrder).toBe(0);
      expect(host.discussionId).toBe(discId);
    });
  });

  // TC-ENT-P-02
  describe("createExpert", () => {
    it("creates an expert with role=expert and status=idle", () => {
      const expert = Participant.createExpert({
        discussionId: discId, name: "周启明", profession: "AI 工程负责人",
        title: "技术乐观派", stance: "AI 创造新岗位", color: "#2563EB",
        sortOrder: 1, clock, idGen,
      });
      expect(expert.role).toBe(ParticipantRole.expert);
      expect(expert.status).toBe(ParticipantStatus.idle);
      expect(expert.stance).toBe("AI 创造新岗位");
    });
  });

  // TC-ENT-P-03
  describe("markPreparing", () => {
    it("transitions from idle to preparing", () => {
      const p = createExpert();
      p.markPreparing(clock);
      expect(p.status).toBe(ParticipantStatus.preparing);
    });

    it("throws for non-idle status", () => {
      const p = createExpert();
      p.markPreparing(clock);
      expect(() => p.markPreparing(clock)).toThrow();
    });
  });

  // TC-ENT-P-04
  describe("markSpeaking", () => {
    it("transitions from preparing to speaking", () => {
      const p = createExpert();
      p.markPreparing(clock);
      p.markSpeaking(clock);
      expect(p.status).toBe(ParticipantStatus.speaking);
    });

    it("throws from idle (skip preparing)", () => {
      const p = createExpert();
      expect(() => p.markSpeaking(clock)).toThrow();
    });
  });

  // TC-ENT-P-05
  describe("markIdle", () => {
    it("transitions from speaking to idle", () => {
      const p = createExpert();
      p.markPreparing(clock);
      p.markSpeaking(clock);
      p.markIdle(clock);
      expect(p.status).toBe(ParticipantStatus.idle);
    });

    it("transitions from preparing to idle (e.g. cancelled)", () => {
      const p = createExpert();
      p.markPreparing(clock);
      p.markIdle(clock);
      expect(p.status).toBe(ParticipantStatus.idle);
    });
  });

  // focusSummary
  describe("updateFocusSummary", () => {
    it("updates focusSummary when state changes", () => {
      const p = createExpert();
      const fs = FocusSummary.create("准备补充教育角度");
      p.updateFocusSummary(fs, clock);
      expect(p.focusSummary).toBe("准备补充教育角度");
    });

    it("sets focusSummary to null", () => {
      const p = createExpert();
      p.updateFocusSummary(FocusSummary.create(null), clock);
      expect(p.focusSummary).toBeNull();
    });
  });
});

function createExpert() {
  return Participant.createExpert({
    discussionId: discId, name: "周启明", profession: "AI 工程负责人",
    title: "技术乐观派", stance: "AI 创造新岗位", color: "#2563EB",
    sortOrder: 1, clock, idGen,
  });
}
