/**
 * TC-UC-RUN-OPENING-01 ~ 04: RunDiscussionTurnUseCase opening branch
 *
 * 对应 TEST_PLAN: Step 15, FR-015/019
 */

import { describe, it, expect } from "vitest";
import { RunDiscussionTurnUseCase } from "../../../src/application/discussion/use_cases/run_discussion_turn_use_case.js";
import { InMemoryDiscussionRepository } from "../../fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../../fakes/repositories/in_memory_participant_repository.js";
import { InMemoryMessageRepository } from "../../fakes/repositories/in_memory_message_repository.js";
import { FakeSpeechGenerator } from "../../../src/application/discussion/ports/speech_generator_port.js";
import { FakeOrchestratorDecision } from "../../../src/application/discussion/ports/orchestrator_decision_port.js";
import { SpeakerSelectionPolicy } from "../../../src/domain/discussion/services/speaker_selection_policy.js";
import { FakeEventPublisher } from "../../fakes/fake_event_publisher.js";
import { DiscussionSession } from "../../../src/domain/discussion/entities/discussion_session.js";
import { Participant } from "../../../src/domain/discussion/entities/participant.js";
import { FixedClock } from "../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../fakes/deterministic_id_generator.js";
import { DiscussionPhase, ParticipantRole } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const c = new FixedClock(frozen);
const ig = (p: string) => new DeterministicIdGenerator(p);

async function setupOpeningDiscussion() {
  const discRepo = new InMemoryDiscussionRepository();
  const partRepo = new InMemoryParticipantRepository();
  const ds = DiscussionSession.create({ topic: "Test", expertCount: 2, clock: c, idGen: ig("d") });
  ds.status = "running" as any; ds.phase = DiscussionPhase.opening;
  await discRepo.save(ds);
  const host = Participant.createHost({ discussionId: ds.id, name: "主持人", profession: "P", title: "T", stance: "中立", color: "#111", sortOrder: 0, clock: c, idGen: ig("h") });
  await partRepo.save(host);
  return { discRepo, partRepo, ds, host };
}

describe("RunDiscussionTurnUseCase — opening", () => {
  // TC-UC-RUN-OPENING-01
  it("generates host opening message when phase is opening", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const msgRepo = new InMemoryMessageRepository();
    const pub = new FakeEventPublisher();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), pub, c, ig("msg"));
    const result = await uc.executeOpening(ds.id);
    expect(result.message).toBeDefined();
    expect(result.message!.speakerRole).toBe(ParticipantRole.host);
  });

  // TC-UC-RUN-OPENING-02
  it("saves host message to current discussion", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const msgRepo = new InMemoryMessageRepository();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.executeOpening(ds.id);
    const msgs = await msgRepo.findByDiscussionId(ds.id);
    expect(msgs).toHaveLength(1);
    expect(msgs[0].discussionId).toBe(ds.id);
  });

  // TC-UC-RUN-OPENING-03
  it("publishes message_created event", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const pub = new FakeEventPublisher();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, new InMemoryMessageRepository(), new FakeSpeechGenerator(), pub, c, ig("msg"));
    await uc.executeOpening(ds.id);
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].type).toBe("message_created");
  });

  // TC-UC-RUN-OPENING-04
  it("increments messageCount", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, new InMemoryMessageRepository(), new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.executeOpening(ds.id);
    const updated = await discRepo.findById(ds.id);
    expect(updated!.messageCount).toBe(1);
  });
});

// ─── Expert turn tests ────────────────────────

describe("RunDiscussionTurnUseCase — expert", () => {
  async function setupExpertDiscussion() {
    const discRepo = new InMemoryDiscussionRepository();
    const partRepo = new InMemoryParticipantRepository();
    const msgRepo = new InMemoryMessageRepository();
    const ds = DiscussionSession.create({ topic: "Test", expertCount: 2, clock: c, idGen: ig("dx") });
    ds.status = "running" as any; ds.phase = DiscussionPhase.exploration;
    await discRepo.save(ds);
    const e1 = Participant.createExpert({ discussionId: ds.id, name: "E1", profession: "P", title: "T", stance: "乐观", color: "#111", sortOrder: 1, clock: c, idGen: ig("e1") });
    const e2 = Participant.createExpert({ discussionId: ds.id, name: "E2", profession: "P", title: "T", stance: "保守", color: "#222", sortOrder: 2, clock: c, idGen: ig("e2") });
    await partRepo.saveMany([e1, e2]);
    return { discRepo, partRepo, msgRepo, ds, e1, e2 };
  }

  // TC-UC-RUN-EXPERT-01
  it("uses orchestrator decision to select expert", async () => {
    const { discRepo, partRepo, msgRepo, ds, e1 } = await setupExpertDiscussion();
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: e1.id, action: "expert_reply", reasonPublic: "relevant", shouldEnd: false });
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"), decision, new SpeakerSelectionPolicy());
    const result = await uc.executeExpertTurn(ds.id);
    expect(result.message).toBeDefined();
    expect(result.message!.speakerRole).toBe(ParticipantRole.expert);
  });

  // TC-UC-RUN-EXPERT-02
  it("rejects invalid nextSpeakerId and uses fallback", async () => {
    const { discRepo, partRepo, msgRepo, ds, e2 } = await setupExpertDiscussion();
    // Decision picks e2, but FakeOrchestratorDecision can also fail
    // Simulate fallback: use a policy that rejects the decision
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: "unknown_id", action: "expert_reply", reasonPublic: "?", shouldEnd: false });
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"), decision, new SpeakerSelectionPolicy());
    const result = await uc.executeExpertTurn(ds.id);
    // Fallback: should not produce a message when speaker is unknown
    expect(result.message).toBeNull();
  });

  // TC-UC-RUN-EXPERT-03
  it("publishes status events", async () => {
    const { discRepo, partRepo, msgRepo, ds, e1 } = await setupExpertDiscussion();
    const pub = new FakeEventPublisher();
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: e1.id, action: "expert_reply", reasonPublic: "ok", shouldEnd: false });
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), pub, c, ig("msg"), decision, new SpeakerSelectionPolicy());
    await uc.executeExpertTurn(ds.id);
    const statusEvents = pub.publishedEvents.filter((e: any) => e.type === "agent_status_update");
    expect(statusEvents.length).toBeGreaterThanOrEqual(1);
  });

  // TC-UC-RUN-EXPERT-04
  it("saves expert message", async () => {
    const { discRepo, partRepo, msgRepo, ds, e1 } = await setupExpertDiscussion();
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: e1.id, action: "expert_reply", reasonPublic: "ok", shouldEnd: false });
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"), decision, new SpeakerSelectionPolicy());
    const result = await uc.executeExpertTurn(ds.id);
    expect(result.message).toBeDefined();
    const msgs = await msgRepo.findByDiscussionId(ds.id);
    expect(msgs).toHaveLength(1);
  });

  // TC-UC-RUN-EXPERT-06
  it("rejects same expert speaking three times", async () => {
    const { discRepo, partRepo, msgRepo, ds, e1 } = await setupExpertDiscussion();
    // Add 2 recent messages from e1, then try to select e1 again
    await msgRepo.append({ id: "m1", discussionId: e1.discussionId, participantId: e1.id, speakerRole: ParticipantRole.expert, speakerName: e1.name, speakerTitle: e1.title, speakerProfession: e1.profession, color: e1.color, content: "Msg 1.", createdAt: frozen } as any);
    await msgRepo.append({ id: "m2", discussionId: e1.discussionId, participantId: e1.id, speakerRole: ParticipantRole.expert, speakerName: e1.name, speakerTitle: e1.title, speakerProfession: e1.profession, color: e1.color, content: "Msg 2.", createdAt: frozen } as any);
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: e1.id, action: "expert_reply", reasonPublic: "again", shouldEnd: false });
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"), decision, new SpeakerSelectionPolicy());
    const result = await uc.executeExpertTurn(ds.id);
    // Should be rejected by policy → no message
    expect(result.message).toBeNull();
  });
});
