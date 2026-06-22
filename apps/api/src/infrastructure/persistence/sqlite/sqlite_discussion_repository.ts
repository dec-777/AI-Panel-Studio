import type Database from "better-sqlite3";
import { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";

export class SqliteDiscussionRepository {
  private static readonly COLS = "id, topic, expert_count AS expertCount, status, phase, message_count AS messageCount, created_at AS createdAt, updated_at AS updatedAt, error_message AS errorMessage";
  constructor(private db: Database.Database) {}

  private toISO(v: any, fallback?: any): string | null {
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "string") return v;
    if (v == null && fallback != null) return this.toISO(fallback);
    return v ?? null;
  }

  async findById(id: string): Promise<any> {
    const row = this.db.prepare(`SELECT ${SqliteDiscussionRepository.COLS} FROM discussions WHERE id = ?`).get(id) as any;
    return row ? DiscussionSession.reconstitute(row) : null;
  }

  async save(d: any): Promise<void> {
    this.db.prepare("INSERT OR REPLACE INTO discussions (id,topic,expert_count,status,phase,message_count,max_messages,error_message,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(d.id, d.topic, d.expertCount ?? d.expert_count, d.status, d.phase, d.messageCount ?? d.message_count, null, d.errorMessage ?? null, this.toISO(d.createdAt, d.created_at), this.toISO(d.updatedAt, d.updated_at));
  }

  async list(query?: any): Promise<any> {
    const rows = this.db.prepare(query?.status ? `SELECT ${SqliteDiscussionRepository.COLS} FROM discussions WHERE status = ? ORDER BY created_at DESC, id ASC` : `SELECT ${SqliteDiscussionRepository.COLS} FROM discussions ORDER BY created_at DESC, id ASC`)
      .all(...(query?.status ? [query.status] : [])) as any[];
    return { items: rows.map(r => DiscussionSession.reconstitute(r)), total: rows.length };
  }

  async updateStatus(id: string, status: string, phase?: string, errorMessage?: string): Promise<void> {
    this.db.prepare("UPDATE discussions SET status=?,phase=?,error_message=?,updated_at=? WHERE id=?").run(status, phase ?? null, errorMessage ?? null, new Date().toISOString(), id);
  }

  async incrementMessageCount(id: string): Promise<void> {
    this.db.prepare("UPDATE discussions SET message_count=message_count+1, updated_at=? WHERE id=?").run(new Date().toISOString(), id);
  }

  async delete(id: string): Promise<void> {
    this.db.prepare("DELETE FROM messages WHERE discussion_id=?").run(id);
    this.db.prepare("DELETE FROM discussion_events WHERE discussion_id=?").run(id);
    this.db.prepare("DELETE FROM discussion_insights WHERE discussion_id=?").run(id);
    this.db.prepare("DELETE FROM participants WHERE discussion_id=?").run(id);
    this.db.prepare("DELETE FROM discussions WHERE id=?").run(id);
  }
}
