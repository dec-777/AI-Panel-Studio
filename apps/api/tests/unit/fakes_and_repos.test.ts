/**
 * TC-REPO-001~003, TC-FAKE-LLM-001, TC-FAKE-EVENT-001, TC-FAKE-RUNNER-001
 * 验证 InMemory Repositories 和 Fake Ports 可用性
 *
 * 对应 TEST_PLAN: Step 12
 */
import { describe, it, expect } from "vitest";
import { InMemoryDiscussionRepository } from "../fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../fakes/repositories/in_memory_participant_repository.js";
import { InMemoryMessageRepository } from "../fakes/repositories/in_memory_message_repository.js";
import { InMemoryInsightRepository } from "../fakes/repositories/in_memory_insight_repository.js";
import { InMemoryEventRepository } from "../fakes/repositories/in_memory_event_repository.js";
import { FakeLineupGenerator } from "../fakes/fake_lineup_generator.js";
import { FakeEventPublisher } from "../fakes/fake_event_publisher.js";
import { FakeOrchestratorRunner } from "../fakes/fake_orchestrator_runner.js";
import { FixedClock } from "../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../fakes/deterministic_id_generator.js";
import { DiscussionSession } from "../../src/domain/discussion/entities/discussion_session.js";
import { Participant } from "../../src/domain/discussion/entities/participant.js";
import { Message } from "../../src/domain/discussion/entities/message.js";
import { ParticipantRole } from "@ai-panel/shared";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const c = new FixedClock(frozen);
const ig = (p: string) => new DeterministicIdGenerator(p);

// -------- TC-REPO-001: Discussion --------

describe("InMemory Repositories", () => {
  it("saves and finds discussion by id", async () => {
    const repo = new InMemoryDiscussionRepository();
    const ds = DiscussionSession.create({ topic: "T", expertCount: 4, clock: c, idGen: ig("d") });
    await repo.save(ds);
    const found = await repo.findById(ds.id);
    expect(found).not.toBeNull();
    expect(found!.topic).toBe("T");
  });

  // TC-REPO-002: messages by discussionId only
  it("queries messages by discussionId only, not cross-discussion", async () => {
    const repo = new InMemoryMessageRepository();
    const msgA = Message.create({ discussionId: "A", participantId: "p1", speakerRole: ParticipantRole.expert, speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "A msg.", clock: c, idGen: ig("ma") });
    const msgB = Message.create({ discussionId: "B", participantId: "p2", speakerRole: ParticipantRole.expert, speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#222", content: "B msg.", clock: c, idGen: ig("mb") });
    await repo.append(msgA);
    await repo.append(msgB);
    const aMsgs = await repo.findByDiscussionId("A");
    expect(aMsgs).toHaveLength(1);
    expect(aMsgs[0].discussionId).toBe("A");
  });

  // TC-REPO-003: events by discussionId only
  it("queries events by discussionId only", async () => {
    const repo = new InMemoryEventRepository();
    await repo.append({ id: "ev1", discussionId: "A", type: "message_created" as any, payload: {}, createdAt: frozen.toISOString() });
    await repo.append({ id: "ev2", discussionId: "B", type: "message_created" as any, payload: {}, createdAt: frozen.toISOString() });
    const aEvts = await repo.findByDiscussionId("A");
    expect(aEvts).toHaveLength(1);
  });

  it("InMemoryParticipantRepository filters by discussionId", async () => {
    const repo = new InMemoryParticipantRepository();
    const pA = Participant.createExpert({ discussionId: "A", name: "E", profession: "P", title: "T", stance: "S", color: "#111", sortOrder: 0, clock: c, idGen: ig("pa") });
    const pB = Participant.createExpert({ discussionId: "B", name: "E", profession: "P", title: "T", stance: "S", color: "#222", sortOrder: 0, clock: c, idGen: ig("pb") });
    await repo.saveMany([pA, pB]);
    expect(await repo.findByDiscussionId("A")).toHaveLength(1);
  });

  it("InMemoryInsightRepository replaces for discussion", async () => {
    const repo = new InMemoryInsightRepository();
    await repo.replaceForDiscussion("A", [{ id: "c1", content: "共识" }], []);
    await repo.replaceForDiscussion("A", [{ id: "c2", content: "新共识" }], []);
    const found = await repo.findByDiscussionId("A");
    expect(found).not.toBeNull();
    expect(found!.consensus).toHaveLength(1);
    expect(found!.consensus[0].content).toBe("新共识");
  });
});

// -------- TC-FAKE-LLM-001: Fake lineup --------

describe("FakeLineupGenerator", () => {
  it("returns valid host and experts", async () => {
    const gen = new FakeLineupGenerator();
    const result = await gen.generate({ topic: "AI", expertCount: 3 });
    expect(result.host).toBeDefined();
    expect(result.host.name).toBeTruthy();
    expect(result.experts).toHaveLength(3);
    result.experts.forEach(e => {
      expect(e.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });
});

// -------- TC-FAKE-EVENT-001: Fake publisher --------

describe("FakeEventPublisher", () => {
  it("records events by discussionId", async () => {
    const pub = new FakeEventPublisher();
    const event = { id: "ev1", discussionId: "A", type: "message_created" as any, payload: {}, createdAt: frozen.toISOString() };
    await pub.publish("A", event);
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].discussionId).toBe("A");
  });
});

// -------- TC-FAKE-RUNNER-001: Fake runner --------

describe("FakeOrchestratorRunner", () => {
  it("records start and stop by discussionId", () => {
    const runner = new FakeOrchestratorRunner();
    runner.start("A");
    expect(runner.isRunning("A")).toBe(true);
    runner.stop("A");
    expect(runner.isRunning("A")).toBe(false);
  });
});
