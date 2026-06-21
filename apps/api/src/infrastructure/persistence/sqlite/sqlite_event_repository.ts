import type Database from "better-sqlite3";
export class SqliteEventRepository {
  constructor(private db: Database.Database) {}
  append(e: any) { this.db.prepare("INSERT INTO discussion_events (id,discussion_id,type,payload_json,created_at) VALUES (?,?,?,?,?)").run(e.id, e.discussionId ?? e.discussion_id, e.type, JSON.stringify(e.payload), e.createdAt ?? e.created_at); }
  findByDiscussionId(did: string) { return this.db.prepare("SELECT * FROM discussion_events WHERE discussion_id = ? ORDER BY created_at ASC").all(did); }
  findAfter(did: string, eventId: string) { const rows = this.db.prepare("SELECT * FROM discussion_events WHERE discussion_id = ? AND created_at > (SELECT created_at FROM discussion_events WHERE id = ?) ORDER BY created_at ASC").all(did, eventId); return rows; }
}
