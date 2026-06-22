/**
 * TC-INT-SQLITE-001 ~ 011: SQLite Repository 集成测试
 *
 * 对应 TEST_PLAN: Step 21/23, FR-025
 * 覆盖：CRUD + discussionId 隔离 + Date 绑定 + 去重快照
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
  it("persists discussion with Date handling", async () => {
    const repo = new SqliteDiscussionRepository(db);
    await repo.save({ id: "d1", topic: "Test", expertCount: 4, status: "preparing", phase: null, messageCount: 0, createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-01T00:00:00Z") });
    const found = await repo.findById("d1") as any;
    expect(found).not.toBeNull();
    expect(found.topic).toBe("Test");
    expect(found.createdAt).toBeTruthy();
  });

  // TC-INT-SQLITE-002
  it("persists participants with Date handling", async () => {
    const repo = new SqliteParticipantRepository(db);
    await repo.saveMany([
      { id: "p1", discussionId: "d1", role: "host", name: "H", profession: "P", title: "T", stance: "S", color: "#111", status: "idle", focusSummary: null, sortOrder: 0, createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-01T00:00:00Z") },
      { id: "p2", discussionId: "d1", role: "expert", name: "E", profession: "P", title: "T", stance: "S", color: "#222", status: "idle", focusSummary: null, sortOrder: 1, createdAt: new Date("2026-01-01T00:00:00Z") },
    ]);
    const found = await repo.findByDiscussionId("d1");
    expect(found).toHaveLength(2);
    expect(found[0].name).toBe("H");
  });

  // TC-INT-SQLITE-003
  it("persists messages ordered by createdAt", async () => {
    const repo = new SqliteMessageRepository(db);
    await repo.append({ id: "m1", discussionId: "d1", participantId: "p1", speakerRole: "host", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "First", createdAt: new Date("2026-01-01T00:00:01Z") });
    await repo.append({ id: "m2", discussionId: "d1", participantId: "p2", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#222", content: "Second", createdAt: new Date("2026-01-01T00:00:02Z") });
    const msgs = await repo.findByDiscussionId("d1");
    expect(msgs).toHaveLength(2);
    expect(msgs[0].content).toBe("First");
    expect(msgs[1].content).toBe("Second");
  });

  // TC-INT-SQLITE-004
  it("persists latest insight snapshot (REPLACE)", async () => {
    const repo = new SqliteInsightRepository(db);
    await repo.replaceForDiscussion("d1", [{ id: "c1", content: "共识A" }], []);
    await repo.replaceForDiscussion("d1", [{ id: "c2", content: "共识B" }], []);
    const found = await repo.findByDiscussionId("d1") as any;
    expect(found!.consensus).toHaveLength(1);
    expect(found!.consensus[0].content).toBe("共识B");
  });

  // TC-INT-SQLITE-005
  it("persists discussion events", async () => {
    const repo = new SqliteEventRepository(db);
    await repo.append({ id: "ev1", discussionId: "d1", type: "message_created", payload: {}, createdAt: new Date("2026-01-01T00:00:00Z") });
    const found = await repo.findByDiscussionId("d1");
    expect(found).toHaveLength(1);
    expect(found[0].type).toBe("message_created");
  });

  // TC-INT-SQLITE-006 ─ 隔离
  it("participants of A are not returned for B", async () => {
    const repo = new SqliteParticipantRepository(db);
    const discA = new SqliteDiscussionRepository(db);
    await discA.save({ id: "dA", topic: "A", expertCount: 2, status: "running", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    const discB = new SqliteDiscussionRepository(db);
    await discB.save({ id: "dB", topic: "B", expertCount: 3, status: "running", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    await repo.saveMany([
      { id: "pA", discussionId: "dA", role: "host", name: "HA", profession: "P", title: "T", stance: "S", color: "#111", status: "idle", sortOrder: 0, createdAt: "2026-01-01T00:00:00Z" },
      { id: "pB", discussionId: "dB", role: "host", name: "HB", profession: "P", title: "T", stance: "S", color: "#222", status: "idle", sortOrder: 0, createdAt: "2026-01-01T00:00:00Z" },
    ]);
    expect(await repo.findByDiscussionId("dA")).toHaveLength(1);
    expect(await repo.findByDiscussionId("dB")).toHaveLength(1);
  });

  // TC-INT-SQLITE-007 ─ 隔离
  it("messages of A are not returned for B", async () => {
    const repo = new SqliteMessageRepository(db);
    await repo.append({ id: "mA", discussionId: "dA", participantId: "pA", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "A msg", createdAt: "2026-01-01T00:00:00Z" });
    await repo.append({ id: "mB", discussionId: "dB", participantId: "pB", speakerRole: "expert", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#333", content: "B msg", createdAt: "2026-01-01T00:00:00Z" });
    const aMsgs = await repo.findByDiscussionId("dA");
    expect(aMsgs).toHaveLength(1);
    expect(aMsgs[0].content).toBe("A msg");
    const bMsgs = await repo.findByDiscussionId("dB");
    expect(bMsgs).toHaveLength(1);
    expect(bMsgs[0].content).toBe("B msg");
  });

  // TC-INT-SQLITE-008 ─ 隔离
  it("insights of A are not returned for B", async () => {
    const repo = new SqliteInsightRepository(db);
    await repo.replaceForDiscussion("dA", [{ id: "cA", content: "共识A" }], []);
    await repo.replaceForDiscussion("dB", [{ id: "cB", content: "共识B" }], []);
    const aIns = await repo.findByDiscussionId("dA") as any;
    const bIns = await repo.findByDiscussionId("dB") as any;
    expect(aIns!.consensus[0].content).toBe("共识A");
    expect(bIns!.consensus[0].content).toBe("共识B");
  });

  // TC-INT-SQLITE-009 ─ 隔离
  it("events of A are not returned for B", async () => {
    const repo = new SqliteEventRepository(db);
    await repo.append({ id: "evA", discussionId: "dA", type: "message_created", payload: {}, createdAt: "2026-01-01T00:00:00Z" });
    await repo.append({ id: "evB", discussionId: "dB", type: "insights_updated", payload: {}, createdAt: "2026-01-01T00:00:00Z" });
    expect(await repo.findByDiscussionId("dA")).toHaveLength(1);
    expect(await repo.findByDiscussionId("dB")).toHaveLength(1);
  });

  // TC-INT-SQLITE-010 ─ list
  it("lists all discussions", async () => {
    const repo = new SqliteDiscussionRepository(db);
    const result = await repo.list();
    expect(result.items.length).toBeGreaterThanOrEqual(2);
    expect(result.total).toBeGreaterThanOrEqual(2);
  });

  // TC-INT-SQLITE-011 ─ delete cascade
  it("deletes discussion and cascades to child tables", async () => {
    const discRepo = new SqliteDiscussionRepository(db);
    await discRepo.save({ id: "dDel", topic: "Del", expertCount: 2, status: "preparing", phase: null, messageCount: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" });
    const partRepo = new SqliteParticipantRepository(db);
    await partRepo.saveMany([{ id: "pDel", discussionId: "dDel", role: "host", name: "H", profession: "P", title: "T", stance: "S", color: "#111", status: "idle", sortOrder: 0, createdAt: "2026-01-01T00:00:00Z" }]);
    const msgRepo = new SqliteMessageRepository(db);
    await msgRepo.append({ id: "mDel", discussionId: "dDel", participantId: "pDel", speakerRole: "host", speakerName: "N", speakerTitle: "T", speakerProfession: "P", color: "#111", content: "msg", createdAt: "2026-01-01T00:00:00Z" });
    await discRepo.delete("dDel");
    expect(await discRepo.findById("dDel")).toBeNull();
    expect(await partRepo.findByDiscussionId("dDel")).toHaveLength(0);
    expect(await msgRepo.findByDiscussionId("dDel")).toHaveLength(0);
  });
});
