/**
 * TC-UC-CREATE-01 ~ 06: CreateDiscussionAndGenerateLineupUseCase
 *
 * 对应 TEST_PLAN: Step 13, FR-003~009
 */

import { describe, it, expect } from "vitest";
import { CreateDiscussionAndGenerateLineupUseCase } from "../../../src/application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.js";
import { InMemoryDiscussionRepository } from "../../fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../../fakes/repositories/in_memory_participant_repository.js";
import { FakeLineupGenerator } from "../../fakes/fake_lineup_generator.js";
import { FixedClock } from "../../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../fakes/deterministic_id_generator.js";
import { LineupValidationService } from "../../../src/domain/discussion/services/lineup_validation_service.js";
import { DiscussionStatus, ParticipantRole } from "@ai-panel/shared";
import { FakeSchemaValidator } from "../../../src/application/discussion/ports/schema_validator_port.js";

const frozen = new Date("2026-06-21T12:00:00.000Z");
const clock = new FixedClock(frozen);
const idGen = new DeterministicIdGenerator("disc");

function makeUseCase() {
  return new CreateDiscussionAndGenerateLineupUseCase(
    new InMemoryDiscussionRepository(),
    new InMemoryParticipantRepository(),
    new FakeLineupGenerator(),
    new FakeSchemaValidator(),
    new LineupValidationService(),
    clock,
    idGen,
  );
}

describe("CreateDiscussionAndGenerateLineupUseCase", () => {
  // TC-UC-CREATE-01
  it("creates preparing discussion with valid topic and expertCount", async () => {
    const uc = makeUseCase();
    const result = await uc.execute({ topic: "AI 是否会取代初级程序员", expertCount: 4 });
    expect(result.discussion.status).toBe(DiscussionStatus.preparing);
    expect(result.discussion.topic).toBe("AI 是否会取代初级程序员");
    expect(result.discussion.expertCount).toBe(4);
  });

  // TC-UC-CREATE-02
  it("rejects empty topic", async () => {
    const uc = makeUseCase();
    await expect(uc.execute({ topic: "", expertCount: 4 })).rejects.toThrow("话题");
  });

  // TC-UC-CREATE-03
  it("rejects invalid expertCount", async () => {
    const uc = makeUseCase();
    await expect(uc.execute({ topic: "Test", expertCount: 1 })).rejects.toThrow("专家");
  });

  // TC-UC-CREATE-04
  it("saves host and experts when fake llm returns valid lineup", async () => {
    const participantRepo = new InMemoryParticipantRepository();
    const uc = new CreateDiscussionAndGenerateLineupUseCase(
      new InMemoryDiscussionRepository(), participantRepo,
      new FakeLineupGenerator(), new FakeSchemaValidator(),
      new LineupValidationService(), clock, idGen,
    );
    const result = await uc.execute({ topic: "Test", expertCount: 3 });
    expect(result.participants).toHaveLength(4); // 1 host + 3 experts
    const host = result.participants.find(p => p.role === ParticipantRole.host);
    expect(host).toBeDefined();
    const experts = result.participants.filter(p => p.role === ParticipantRole.expert);
    expect(experts).toHaveLength(3);
    // Verify saved to repo
    const saved = await participantRepo.findByDiscussionId(result.discussion.id);
    expect(saved).toHaveLength(4);
  });

  // TC-UC-CREATE-05
  it("marks failed when llm fails after discussion is created", async () => {
    const badGenerator = { generate: async () => { throw new Error("LLM timeout"); } };
    const discRepo = new InMemoryDiscussionRepository();
    const uc = new CreateDiscussionAndGenerateLineupUseCase(
      discRepo, new InMemoryParticipantRepository(),
      badGenerator as any, new FakeSchemaValidator(),
      new LineupValidationService(), clock, idGen,
    );
    await expect(uc.execute({ topic: "Test", expertCount: 4 })).rejects.toThrow("LLM");
    // Discussion should still exist but marked failed
    const allDiscs = await discRepo.list();
    expect(allDiscs.items).toHaveLength(1);
    expect(allDiscs.items[0].status).toBe(DiscussionStatus.failed);
  });

  // TC-UC-CREATE-06
  it("marks failed and does not save participants on schema failure", async () => {
    const badSchema = { validateLineup: () => ({ success: false, error: "Schema error" }) };
    const discRepo = new InMemoryDiscussionRepository();
    const partRepo = new InMemoryParticipantRepository();
    const uc = new CreateDiscussionAndGenerateLineupUseCase(
      discRepo, partRepo, new FakeLineupGenerator(),
      badSchema as any, new LineupValidationService(), clock, idGen,
    );
    await expect(uc.execute({ topic: "Test", expertCount: 4 })).rejects.toThrow("Schema");
    expect((await discRepo.list()).items[0].status).toBe(DiscussionStatus.failed);
    // No participants saved
    const parts = await partRepo.findByDiscussionId((await discRepo.list()).items[0].id);
    expect(parts).toHaveLength(0);
  });

  it("uses default expertCount 4 when not provided", async () => {
    const uc = makeUseCase();
    const result = await uc.execute({ topic: "Test" });
    expect(result.discussion.expertCount).toBe(4);
  });
});
