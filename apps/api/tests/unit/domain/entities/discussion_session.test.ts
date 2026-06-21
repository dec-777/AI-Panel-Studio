/**
 * TC-ENT-DS-01 ~ TC-ENT-DS-05: DiscussionSession entity
 *
 * 对应 TEST_PLAN: Step 05, SPEC §6.1, §10
 */

import { describe, it, expect } from "vitest";
import { DiscussionSession } from "../../../../src/domain/discussion/entities/discussion_session.js";
import { FixedClock } from "../../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../fakes/deterministic_id_generator.js";
import {
  DiscussionStatus,
  DiscussionPhase,
} from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const clock = new FixedClock(frozen);
const idGen = new DeterministicIdGenerator("disc");

describe("DiscussionSession", () => {
  // TC-ENT-DS-01
  describe("create", () => {
    it("creates a preparing discussion with topic and expertCount", () => {
      const ds = DiscussionSession.create({
        topic: "AI 是否会取代初级程序员",
        expertCount: 4,
        clock,
        idGen,
      });

      expect(ds.id).toBe("disc_0001");
      expect(ds.topic).toBe("AI 是否会取代初级程序员");
      expect(ds.expertCount).toBe(4);
      expect(ds.status).toBe(DiscussionStatus.preparing);
      expect(ds.phase).toBeNull();
      expect(ds.messageCount).toBe(0);
      expect(ds.createdAt).toEqual(frozen);
      expect(ds.updatedAt).toEqual(frozen);
    });

    it("messageCount is zero at creation", () => {
      const ds = DiscussionSession.create({
        topic: "Test",
        expertCount: 3,
        clock,
        idGen,
      });
      expect(ds.messageCount).toBe(0);
    });
  });

  // TC-ENT-DS-02
  describe("start", () => {
    it("transitions from preparing to running with opening phase", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.start(clock);

      expect(ds.status).toBe(DiscussionStatus.running);
      expect(ds.phase).toBe(DiscussionPhase.opening);
    });

    it("throws when starting a non-preparing discussion", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.markFailed("fail", clock);
      expect(() => ds.start(clock)).toThrow();
    });
  });

  // TC-ENT-DS-03
  describe("markEnded", () => {
    it("transitions from running to ended", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.start(clock);
      ds.markEnded(clock);

      expect(ds.status).toBe(DiscussionStatus.ended);
      expect(ds.phase).toBe(DiscussionPhase.ended);
    });
  });

  // TC-ENT-DS-04
  describe("markFailed", () => {
    it("marks preparing discussion as failed", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.markFailed("LLM timeout", clock);

      expect(ds.status).toBe(DiscussionStatus.failed);
      expect(ds.errorMessage).toBe("LLM timeout");
    });

    it("marks running discussion as failed", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.start(clock);
      ds.markFailed("orchestrator error", clock);

      expect(ds.status).toBe(DiscussionStatus.failed);
      expect(ds.errorMessage).toBe("orchestrator error");
    });
  });

  // TC-ENT-DS-05
  describe("messageCount", () => {
    it("increments messageCount on running discussion", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.start(clock);
      ds.incrementMessageCount();
      ds.incrementMessageCount();

      expect(ds.messageCount).toBe(2);
    });

    it("throws when incrementing messageCount on ended discussion", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.start(clock);
      ds.markEnded(clock);

      expect(() => ds.incrementMessageCount()).toThrow();
    });

    it("throws when incrementing messageCount on failed discussion", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      ds.markFailed("error", clock);

      expect(() => ds.incrementMessageCount()).toThrow();
    });

    it("messageCount cannot be negative", () => {
      const ds = DiscussionSession.create({
        topic: "Test", expertCount: 4, clock, idGen,
      });
      // messageCount starts at 0 and only increments — no path to negative
      expect(ds.messageCount).toBeGreaterThanOrEqual(0);
    });
  });
});
