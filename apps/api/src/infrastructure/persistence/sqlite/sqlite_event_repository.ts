import type Database from "better-sqlite3";

export class SqliteEventRepository {
  private static readonly COLS = "id, discussion_id AS discussionId, type, payload_json AS payload, created_at AS createdAt";
  constructor(private db: Database.Database) {}

  private toISO(v: any, fallback?: any): string | null {
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "string") return v;
    if (v == null && fallback != null) return this.toISO(fallback);
    return v ?? null;
  }

  async append(e: any): Promise<void> {
    this.db.prepare("INSERT INTO discussion_events (id,discussion_id,type,payload_json,created_at) VALUES (?,?,?,?,?)")
      .run(e.id, e.discussionId ?? e.discussion_id, e.type, JSON.stringify(e.payload), this.toISO(e.createdAt, e.created_at));
  }

  async findByDiscussionId(did: string): Promise<any[]> {
    return this.db.prepare(`SELECT ${SqliteEventRepository.COLS} FROM discussion_events WHERE discussion_id = ? ORDER BY created_at ASC`).all(did);
  }

  async findAfter(did: string, eventId: string): Promise<any[]> {
    return this.db.prepare(`SELECT e1.id, e1.discussion_id AS discussionId, e1.type, e1.payload_json AS payload, e1.created_at AS createdAt FROM discussion_events e1 WHERE e1.discussion_id = ? AND e1.created_at > (SELECT e2.created_at FROM discussion_events e2 WHERE e2.id = ?) ORDER BY e1.created_at ASC`).all(did, eventId);
  }
}
