import type Database from "better-sqlite3";
export class SqliteDiscussionRepository {
  constructor(private db: Database.Database) {}
  findById(id: string) { return this.db.prepare("SELECT * FROM discussions WHERE id = ?").get(id) ?? null; }
  save(d: any) { this.db.prepare("INSERT OR REPLACE INTO discussions (id,topic,expert_count,status,phase,message_count,max_messages,error_message,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)").run(d.id, d.topic, d.expertCount ?? d.expert_count, d.status, d.phase, d.messageCount ?? d.message_count, null, d.errorMessage ?? null, d.createdAt ?? d.created_at, d.updatedAt ?? d.updated_at); }
  list(query?: any) { const rows = this.db.prepare(query?.status ? "SELECT * FROM discussions WHERE status = ?" : "SELECT * FROM discussions").all(...(query?.status ? [query.status] : [])); return { items: rows, total: (rows as any[]).length }; }
  updateStatus(id: string, status: string, phase?: string, errorMessage?: string) { this.db.prepare("UPDATE discussions SET status=?,phase=?,error_message=?,updated_at=? WHERE id=?").run(status, phase??null, errorMessage??null, new Date().toISOString(), id); }
  incrementMessageCount(id: string) { this.db.prepare("UPDATE discussions SET message_count=message_count+1, updated_at=? WHERE id=?").run(new Date().toISOString(), id); }
  delete(id: string) { this.db.prepare("DELETE FROM discussions WHERE id=?").run(id); this.db.prepare("DELETE FROM participants WHERE discussion_id=?").run(id); this.db.prepare("DELETE FROM messages WHERE discussion_id=?").run(id); this.db.prepare("DELETE FROM discussion_insights WHERE discussion_id=?").run(id); this.db.prepare("DELETE FROM discussion_events WHERE discussion_id=?").run(id); }
}
