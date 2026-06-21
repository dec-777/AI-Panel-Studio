/**
 * SQLite 迁移脚本
 *
 * 对应 SPEC §20, TEST_PLAN Step 20
 * 使用 better-sqlite3 同步 API
 */

import type Database from "better-sqlite3";

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS discussions (
      id TEXT PRIMARY KEY,
      topic TEXT NOT NULL,
      expert_count INTEGER NOT NULL,
      status TEXT NOT NULL,
      phase TEXT,
      message_count INTEGER NOT NULL DEFAULT 0,
      max_messages INTEGER,
      error_message TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      discussion_id TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      profession TEXT NOT NULL,
      title TEXT NOT NULL,
      stance TEXT NOT NULL,
      color TEXT NOT NULL,
      status TEXT NOT NULL,
      focus_summary TEXT,
      sort_order INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT,
      FOREIGN KEY (discussion_id) REFERENCES discussions(id)
    );
    CREATE INDEX IF NOT EXISTS idx_participants_discussion_id ON participants(discussion_id);

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      discussion_id TEXT NOT NULL,
      participant_id TEXT NOT NULL,
      speaker_role TEXT NOT NULL,
      speaker_name TEXT NOT NULL,
      speaker_title TEXT NOT NULL,
      speaker_profession TEXT,
      color TEXT NOT NULL,
      content TEXT NOT NULL,
      action TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (discussion_id) REFERENCES discussions(id),
      FOREIGN KEY (participant_id) REFERENCES participants(id)
    );
    CREATE INDEX IF NOT EXISTS idx_messages_discussion_id ON messages(discussion_id);

    CREATE TABLE IF NOT EXISTS discussion_insights (
      id TEXT PRIMARY KEY,
      discussion_id TEXT NOT NULL UNIQUE,
      consensus_json TEXT NOT NULL,
      disagreements_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (discussion_id) REFERENCES discussions(id)
    );

    CREATE TABLE IF NOT EXISTS discussion_events (
      id TEXT PRIMARY KEY,
      discussion_id TEXT NOT NULL,
      type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (discussion_id) REFERENCES discussions(id)
    );
    CREATE INDEX IF NOT EXISTS idx_events_discussion_id ON discussion_events(discussion_id);
  `);
}
