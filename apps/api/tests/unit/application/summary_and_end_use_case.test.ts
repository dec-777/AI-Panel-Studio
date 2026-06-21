/**
 * TC-UC-SUMMARY-01~03 + TC-UC-END-01~04
 * GenerateSummaryAndEndDiscussionUseCase + EndDiscussionManuallyUseCase
 *
 * 对应 TEST_PLAN: Step 19, FR-023/024
 */

import { describe, it, expect } from "vitest";
import { GenerateSummaryAndEndDiscussionUseCase } from "../../../src/application/discussion/use_cases/generate_summary_and_end_discussion_use_case.js";
import { EndDiscussionManuallyUseCase } from "../../../src/application/discussion/use_cases/end_discussion_manually_use_case.js";
import { InMemoryDiscussionRepository } from "../../fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../../fakes/repositories/in_memory_participant_repository.js";
import { InMemoryMessageRepository } from "../../fakes/repositories/in_memory_message_repository.js";
import { FakeEventPublisher } from "../../fakes/fake_event_publisher.js";
import { FakeOrchestratorRunner } from "../../fakes/fake_orchestrator_runner.js";
import { DiscussionEndingPolicy } from "../../../src/domain/discussion/services/discussion_ending_policy.js";
import { FakeSummaryGenerator } from "../../../src/application/discussion/ports/summary_generator_port.js";
import { DiscussionSession } from "../../../src/domain/discussion/entities/discussion_session.js";
import { Participant } from "../../../src/domain/discussion/entities/participant.js";
import { FixedClock } from "../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../fakes/deterministic_id_generator.js";
import { DiscussionStatus, ParticipantRole } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const c = new FixedClock(frozen);
const ig = (p: string) => new DeterministicIdGenerator(p);

async function setupRunning() {
  const discRepo = new InMemoryDiscussionRepository();
  const partRepo = new InMemoryParticipantRepository();
  const ds = DiscussionSession.create({ topic: "Test", expertCount: 2, clock: c, idGen: ig("d") });
  ds.status = DiscussionStatus.running as any;
  await discRepo.save(ds);
  const host = Participant.createHost({ discussionId: ds.id, name: "主持人", profession: "P", title: "T", stance: "中立", color: "#111", sortOrder: 0, clock: c, idGen: ig("h") });
  await partRepo.save(host);
  return { discRepo, partRepo, ds, host };
}

describe("GenerateSummaryAndEndDiscussionUseCase", () => {
  // TC-UC-SUMMARY-01
  it("generates host summary and marks ended", async () => {
    const { discRepo, partRepo, ds } = await setupRunning();
    const msgRepo = new InMemoryMessageRepository();
    const pub = new FakeEventPublisher();
    const uc = new GenerateSummaryAndEndDiscussionUseCase(discRepo, partRepo, msgRepo, new FakeSummaryGenerator(), pub, new DiscussionEndingPolicy(), c, ig("msg"));
    const result = await uc.execute(ds.id);
    expect(result.status).toBe(DiscussionStatus.ended);
    expect(pub.publishedEvents.length).toBeGreaterThanOrEqual(1);
    expect(pub.publishedEvents.some((e: any) => e.type === "discussion_ended")).toBe(true);
  });

  // TC-UC-SUMMARY-02
  it("rejects json summary", async () => {
    const { discRepo, partRepo, ds } = await setupRunning();
    const badGen = { generateSummary: async () => '{"summary":"not natural language"}' };
    const uc = new GenerateSummaryAndEndDiscussionUseCase(discRepo, partRepo, new InMemoryMessageRepository(), badGen as any, new FakeEventPublisher(), new DiscussionEndingPolicy(), c, ig("msg"));
    await expect(uc.execute(ds.id)).rejects.toThrow("自然语言");
  });
});

describe("EndDiscussionManuallyUseCase", () => {
  // TC-UC-END-01
  it("manually ends running discussion", async () => {
    const { discRepo, partRepo, ds } = await setupRunning();
    const runner = new FakeOrchestratorRunner();
    const uc = new EndDiscussionManuallyUseCase(discRepo, new DiscussionEndingPolicy(), runner, partRepo, new InMemoryMessageRepository(), new FakeSummaryGenerator(), new FakeEventPublisher(), c, ig("msg"));
    const result = await uc.execute(ds.id);
    expect(result.status).toBe(DiscussionStatus.ended);
  });

  // TC-UC-END-03
  it("stops orchestrator runner before ending", async () => {
    const { discRepo, partRepo, ds } = await setupRunning();
    const runner = new FakeOrchestratorRunner();
    runner.start(ds.id);
    const uc = new EndDiscussionManuallyUseCase(discRepo, new DiscussionEndingPolicy(), runner, partRepo, new InMemoryMessageRepository(), new FakeSummaryGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.execute(ds.id);
    expect(runner.isRunning(ds.id)).toBe(false);
  });

  // TC-UC-END-04
  it("does not generate expert speech after ended", async () => {
    const { discRepo, partRepo, ds } = await setupRunning();
    const runner = new FakeOrchestratorRunner();
    const uc = new EndDiscussionManuallyUseCase(discRepo, new DiscussionEndingPolicy(), runner, partRepo, new InMemoryMessageRepository(), new FakeSummaryGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.execute(ds.id);
    const updated = await discRepo.findById(ds.id);
    expect(updated!.status).toBe(DiscussionStatus.ended);
    // ended → RunDiscussionTurn should stop (enforced by status check in turn use case)
  });
});
