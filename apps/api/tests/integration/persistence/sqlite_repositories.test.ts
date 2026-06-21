/**
 * TC-INT-SQLITE-001 ~ 007: SQLite Repository 集成测试
 *
 * 对应 TEST_PLAN: Step 21, FR-025
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestDb } from "../../helpers/create_test_db.js";
import { runMigrations } from "../../../src/infrastructure/persistence/sqlite/run_migrations.js";
import { SqliteDiscussionRepository } from "../../../src/infrastructure/persistence/sqlite/sqlite_discussion_repository.js";
import { SqliteParticipantRepository } from "../../../src/infrastructure/persistence/sqlite/sqlite_participant_repository.js";
import { SqliteMessageRepository } from "../../../src/infrastructure/persistence/sqlite/sqlite_message_repository.js";
import { SqliteInsightRepository } from "../../../src/infrastructure/persistence/sqlite/sqlite_insight_repository.js";
import { SqliteEventRepository } from "../../../src/infrastructure/persistence/sqlite/sqlite_event_repository.js";
import Database from "better-sqlite3";

let db: Database.Database;

beforeAll(() => { db = createTestDb(); runMigrations(db); });
afterAll(() => { db.close(); });

describe("SQLite Repositories", () => {
  // TC-INT-SQLITE-001
  it("persists discussion", () => {
    const repo = new SqliteDiscussionRepository(db);
    repo.save({ id: "d1", topic: "Test", expertCount: 4, status: "preparing", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    const found = repo.findById("d1") as any;
    expect(found).not.toBeNull();
    expect(found!.topic).toBe("Test");
  });

  // TC-INT-SQLITE-002
  it("persists participants", () => {
    const repo = new SqliteParticipantRepository(db);
    repo.saveMany([
      { id: "p1", discussionId: "d1", role: "host", name: "H", profession: "P", title: "T", stance: "S", color: "#111", status: "idle", focusSummary: null, sortOrder: 0, createdAt: "2026-01-01T00:00:00Z" },
      { id: "p2", discussionId: "d1", role: "expert", name: "E", profession: "P", title: "T", stance: "S", color: "#222", status: "idle", focusSummary: null, sortOrder: 1, createdAt: "2026-01-01T00:00:00Z" },
    ]);
    const found = repo.findByDiscussionId("d1");
    expect(found).toHaveLength(2);
  });

  // TC-INT-SQLITE-003
  it("persists messages ordered by createdAt", () => {
    const repo = new SqliteMessageRepository(db);
    repo.append({ id: "m1", discussionId: "d1", participantId: "p1", speakerRole: "host", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "First", createdAt: "2026-01-01T00:00:01Z" });
    repo.append({ id: "m2", discussionId: "d1", participantId: "p2", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#222", content: "Second", createdAt: "2026-01-01T00:00:02Z" });
    const msgs = repo.findByDiscussionId("d1") as any[];
    expect(msgs).toHaveLength(2);
    expect(msgs[0].content).toBe("First");
  });

  // TC-INT-SQLITE-004
  it("persists latest insight snapshot", () => {
    const repo = new SqliteInsightRepository(db);
    repo.replaceForDiscussion("d1", [{ id: "c1", content: "共识" }], []);
    repo.replaceForDiscussion("d1", [{ id: "c2", content: "新共识" }], []);
    const found = repo.findByDiscussionId("d1") as any;
    expect(found!.consensus).toHaveLength(1);
    expect(found!.consensus[0].content).toBe("新共识");
  });

  // TC-INT-SQLITE-005
  it("persists discussion events", () => {
    const repo = new SqliteEventRepository(db);
    repo.append({ id: "ev1", discussionId: "d1", type: "message_created", payload: {}, createdAt: "2026-01-01T00:00:00Z" });
    const found = repo.findByDiscussionId("d1");
    expect(found).toHaveLength(1);
  });

  // TC-INT-SQLITE-006
  it("queries all data by discussionId", () => {
    const discRepo = new SqliteDiscussionRepository(db);
    discRepo.save({ id: "dA", topic: "A", expertCount: 2, status: "running", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    const msgRepo = new SqliteMessageRepository(db);
    msgRepo.append({ id: "mA", discussionId: "dA", participantId: "p1", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "A msg", createdAt: "2026-01-01T00:00:00Z" });
    expect(msgRepo.findByDiscussionId("dA")).toHaveLength(1);
    expect(msgRepo.countByDiscussionId("dA")).toBe(1);
  });

  // TC-INT-SQLITE-007
  it("does not return B data when querying A", () => {
    const discRepo = new SqliteDiscussionRepository(db);
    discRepo.save({ id: "dB", topic: "B", expertCount: 2, status: "running", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    const repo = new SqliteMessageRepository(db);
    repo.append({ id: "mB", discussionId: "dB", participantId: "p1", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#333", content: "B msg", createdAt: "2026-01-01T00:00:00Z" });
    const aMsgs = repo.findByDiscussionId("dA");
    expect(aMsgs.every((m: any) => (m.discussionId ?? m.discussion_id) === "dA")).toBe(true);
    const bMsgs = repo.findByDiscussionId("dB");
    expect(bMsgs).toHaveLength(1);
  });
});
