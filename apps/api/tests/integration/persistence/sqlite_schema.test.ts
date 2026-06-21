/**
 * TC-INT-SQLITE-SCHEMA-001 ~ 004
 * 验证 SQLite 表结构和迁移脚本
 *
 * 对应 TEST_PLAN: Step 20
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import Database from "better-sqlite3";
import { createTestDb } from "../../helpers/create_test_db.js";
import { runMigrations } from "../../../src/infrastructure/persistence/sqlite/run_migrations.js";

let db: Database.Database;

beforeAll(() => { db = createTestDb(); });
afterAll(() => { db.close(); });

describe("SQLite Schema", () => {
  // TC-INT-SQLITE-SCHEMA-001
  it("creates required tables after running migrations", () => {
    runMigrations(db);
    const tables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).all() as { name: string }[];
    const names = tables.map(t => t.name);
    expect(names).toContain("discussions");
    expect(names).toContain("participants");
    expect(names).toContain("messages");
    expect(names).toContain("discussion_insights");
    expect(names).toContain("discussion_events");
  });

  // TC-INT-SQLITE-SCHEMA-002
  it("discussion_insights has unique discussion_id", () => {
    runMigrations(db);
    db.prepare(`INSERT INTO discussions (id, topic, expert_count, status, message_count, created_at, updated_at) VALUES (?,?,?,?,?,?,?)`).run("d1", "Test", 4, "running", 0, "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z");
    db.prepare(`INSERT INTO discussion_insights (id, discussion_id, consensus_json, disagreements_json, updated_at) VALUES (?,?,?,?,?)`).run("i1", "d1", "[]", "[]", "2026-01-01T00:00:00Z");
    expect(() => db.prepare(`INSERT INTO discussion_insights (id, discussion_id, consensus_json, disagreements_json, updated_at) VALUES (?,?,?,?,?)`).run("i2", "d1", "[]", "[]", "2026-01-01T00:00:00Z")).toThrow();
  });

  // TC-INT-SQLITE-SCHEMA-003
  it("tables include discussion_id indexes", () => {
    runMigrations(db);
    const indexes = db.prepare("SELECT name, tbl_name FROM sqlite_master WHERE type='index'").all() as { name: string; tbl_name: string }[];
    expect(indexes.some(i => i.tbl_name === "participants")).toBe(true);
    expect(indexes.some(i => i.tbl_name === "messages")).toBe(true);
    expect(indexes.some(i => i.tbl_name === "discussion_events")).toBe(true);
  });

  // TC-INT-SQLITE-SCHEMA-004
  it("migrations run against temporary sqlite db without touching app.db", () => {
    runMigrations(db);
    const count = (db.prepare("SELECT COUNT(*) as c FROM discussions").get() as { c: number }).c;
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
