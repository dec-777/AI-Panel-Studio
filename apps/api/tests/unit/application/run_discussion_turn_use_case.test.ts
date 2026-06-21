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
    const { discRepo, partRepo } = await setupOpeningDiscussion();
    const msgRepo = new InMemoryMessageRepository();
    const pub = new FakeEventPublisher();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), pub, c, ig("msg"));
    const result = await uc.executeOpening();
    expect(result.message).toBeDefined();
    expect(result.message!.speakerRole).toBe(ParticipantRole.host);
  });

  // TC-UC-RUN-OPENING-02
  it("saves host message to current discussion", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const msgRepo = new InMemoryMessageRepository();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.executeOpening();
    const msgs = await msgRepo.findByDiscussionId(ds.id);
    expect(msgs).toHaveLength(1);
    expect(msgs[0].discussionId).toBe(ds.id);
  });

  // TC-UC-RUN-OPENING-03
  it("publishes message_created event", async () => {
    const { discRepo, partRepo } = await setupOpeningDiscussion();
    const pub = new FakeEventPublisher();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, new InMemoryMessageRepository(), new FakeSpeechGenerator(), pub, c, ig("msg"));
    await uc.executeOpening();
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].type).toBe("message_created");
  });

  // TC-UC-RUN-OPENING-04
  it("increments messageCount", async () => {
    const { discRepo, partRepo, ds } = await setupOpeningDiscussion();
    const uc = new RunDiscussionTurnUseCase(discRepo, partRepo, new InMemoryMessageRepository(), new FakeSpeechGenerator(), new FakeEventPublisher(), c, ig("msg"));
    await uc.executeOpening();
    const updated = await discRepo.findById(ds.id);
    expect(updated!.messageCount).toBe(1);
  });
});
