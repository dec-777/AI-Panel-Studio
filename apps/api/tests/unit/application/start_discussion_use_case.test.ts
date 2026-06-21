/**
 * TC-UC-START-01 ~ 04: StartDiscussionUseCase
 *
 * 对应 TEST_PLAN: Step 14, FR-011/014/015
 */

import { describe, it, expect } from "vitest";
import { StartDiscussionUseCase } from "../../../src/application/discussion/use_cases/start_discussion_use_case.js";
import { InMemoryDiscussionRepository } from "../../fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../../fakes/repositories/in_memory_participant_repository.js";
import { FakeEventPublisher } from "../../fakes/fake_event_publisher.js";
import { FakeOrchestratorRunner } from "../../fakes/fake_orchestrator_runner.js";
import { DiscussionStartPolicy } from "../../../src/domain/discussion/services/discussion_start_policy.js";
import { DiscussionSession } from "../../../src/domain/discussion/entities/discussion_session.js";
import { Participant } from "../../../src/domain/discussion/entities/participant.js";
import { FixedClock } from "../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../fakes/deterministic_id_generator.js";
import { DiscussionStatus, DiscussionPhase } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const c = new FixedClock(frozen);
const ig = (p: string) => new DeterministicIdGenerator(p);

function makeUseCase() {
  return new StartDiscussionUseCase(
    new InMemoryDiscussionRepository(),
    new InMemoryParticipantRepository(),
    new DiscussionStartPolicy(),
    new FakeEventPublisher(),
    new FakeOrchestratorRunner(),
    c,
  );
}

async function setupComplete() {
  const discRepo = new InMemoryDiscussionRepository();
  const partRepo = new InMemoryParticipantRepository();
  const ds = DiscussionSession.create({ topic: "Test", expertCount: 2, clock: c, idGen: ig("d") });
  await discRepo.save(ds);
  const host = Participant.createHost({ discussionId: ds.id, name: "H", profession: "P", title: "T", stance: "S", color: "#111", sortOrder: 0, clock: c, idGen: ig("h") });
  const e1 = Participant.createExpert({ discussionId: ds.id, name: "E1", profession: "P", title: "T", stance: "S", color: "#222", sortOrder: 1, clock: c, idGen: ig("e1") });
  const e2 = Participant.createExpert({ discussionId: ds.id, name: "E2", profession: "P", title: "T", stance: "S", color: "#333", sortOrder: 2, clock: c, idGen: ig("e2") });
  await partRepo.saveMany([host, e1, e2]);
  return { discRepo, partRepo, ds, host, e1, e2 };
}

describe("StartDiscussionUseCase", () => {
  // TC-UC-START-01
  it("starts discussion with complete participants", async () => {
    const { discRepo, partRepo, ds } = await setupComplete();
    const pub = new FakeEventPublisher();
    const runner = new FakeOrchestratorRunner();
    const uc = new StartDiscussionUseCase(discRepo, partRepo, new DiscussionStartPolicy(), pub, runner, c);
    const result = await uc.execute(ds.id);
    expect(result.status).toBe(DiscussionStatus.running);
    expect(result.phase).toBe(DiscussionPhase.opening);
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].type).toBe("discussion_started");
    expect(runner.isRunning(ds.id)).toBe(true);
  });

  // TC-UC-START-02
  it("rejects start when participants incomplete", async () => {
    const { discRepo, partRepo, ds } = await setupComplete();
    // Use empty participant repo (no participants)
    const emptyPartRepo = new InMemoryParticipantRepository();
    const uc = new StartDiscussionUseCase(discRepo, emptyPartRepo, new DiscussionStartPolicy(), new FakeEventPublisher(), new FakeOrchestratorRunner(), c);
    await expect(uc.execute(ds.id)).rejects.toThrow("主持人");
  });

  // TC-UC-START-03
  it("publishes discussion_started event", async () => {
    const { discRepo, partRepo, ds } = await setupComplete();
    const pub = new FakeEventPublisher();
    const uc = new StartDiscussionUseCase(discRepo, partRepo, new DiscussionStartPolicy(), pub, new FakeOrchestratorRunner(), c);
    await uc.execute(ds.id);
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].discussionId).toBe(ds.id);
  });

  // TC-UC-START-04
  it("sets phase to opening", async () => {
    const { discRepo, partRepo, ds } = await setupComplete();
    const uc = new StartDiscussionUseCase(discRepo, partRepo, new DiscussionStartPolicy(), new FakeEventPublisher(), new FakeOrchestratorRunner(), c);
    const result = await uc.execute(ds.id);
    expect(result.phase).toBe(DiscussionPhase.opening);
  });
});
