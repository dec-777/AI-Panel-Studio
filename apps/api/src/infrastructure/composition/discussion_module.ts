/** DiscussionModule — 依赖工厂，集中管理所有仓储、服务、用例的创建 */
import { getDb } from "../persistence/sqlite/sqlite_connection.js";
import { SqliteDiscussionRepository } from "../persistence/sqlite/sqlite_discussion_repository.js";
import { SqliteParticipantRepository } from "../persistence/sqlite/sqlite_participant_repository.js";
import { SqliteMessageRepository } from "../persistence/sqlite/sqlite_message_repository.js";
import { SqliteInsightRepository } from "../persistence/sqlite/sqlite_insight_repository.js";
import { FakeLineupGenerator } from "../../../tests/fakes/fake_lineup_generator.js";
import { FakeSchemaValidator } from "../../application/discussion/ports/schema_validator_port.js";
import { FakeEventPublisher } from "../../../tests/fakes/fake_event_publisher.js";
import { FakeOrchestratorRunner } from "../../../tests/fakes/fake_orchestrator_runner.js";
import { FakeSummaryGenerator } from "../../application/discussion/ports/summary_generator_port.js";
import { FakeSpeechGenerator } from "../../application/discussion/ports/speech_generator_port.js";
import { LineupValidationService } from "../../domain/discussion/services/lineup_validation_service.js";
import { DiscussionStartPolicy } from "../../domain/discussion/services/discussion_start_policy.js";
import { DiscussionEndingPolicy } from "../../domain/discussion/services/discussion_ending_policy.js";
import { FixedClock } from "../../../tests/fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../tests/fakes/deterministic_id_generator.js";

const db = getDb();
const clock = new FixedClock(new Date("2026-06-21T12:00:00.000Z"));
const idGen = new DeterministicIdGenerator("api");

// ID 生成器跳过数据库已有记录
for (const table of ["discussions","participants","messages","discussion_events","discussion_insights"]) {
  const maxRow = db.prepare(`SELECT MAX(id) as maxId FROM ${table}`).get() as { maxId: string | null } | undefined;
  if (maxRow?.maxId) idGen.advancePast(maxRow.maxId);
}

export const discRepo = new SqliteDiscussionRepository(db);
export const partRepo = new SqliteParticipantRepository(db);
export const msgRepo = new SqliteMessageRepository(db);
export const insRepo = new SqliteInsightRepository(db);

const schemaVal = new FakeSchemaValidator();
const summaryGen = new FakeSummaryGenerator();
const eventPub = new FakeEventPublisher();
const runner = new FakeOrchestratorRunner();
const lineupVal = new LineupValidationService();
export const startPolicy = new DiscussionStartPolicy();
export const endPolicy = new DiscussionEndingPolicy();

export function getClock() { return clock; }
export function getIdGen() { return idGen; }
export function getSchemaVal() { return schemaVal; }
export function getSummaryGen() { return summaryGen; }
export function getEventPub() { return eventPub; }
export function getRunner() { return runner; }
export function getLineupVal() { return lineupVal; }

export async function getLineupGen() {
  const useFake = process.env.USE_FAKE_LLM !== "false";
  if (useFake) { return new FakeLineupGenerator(); }
  const { DeepseekClient } = await import("../llm/deepseek/deepseek_client.js");
  const { DeepseekLineupGenerator } = await import("../llm/deepseek/deepseek_lineup_generator.js");
  const apiKey = process.env.DEEPSEEK_API_KEY || "";
  if (!apiKey) { console.warn("⚠️  DEEPSEEK_API_KEY not set, falling back to Fake"); return new FakeLineupGenerator(); }
  return new DeepseekLineupGenerator(new DeepseekClient(apiKey, 30000));
}

export async function getSpeechGen() {
  const useFake = process.env.USE_FAKE_LLM !== "false";
  if (useFake) { return new FakeSpeechGenerator(); }
  const { DeepseekClient } = await import("../llm/deepseek/deepseek_client.js");
  const { DeepseekSpeechGenerator } = await import("../llm/deepseek/deepseek_speech_generator.js");
  const apiKey = process.env.DEEPSEEK_API_KEY || "";
  if (!apiKey) { console.warn("⚠️  DEEPSEEK_API_KEY not set, falling back to Fake"); return new FakeSpeechGenerator(); }
  return new DeepseekSpeechGenerator(new DeepseekClient(apiKey, 30000));
}
