import type Database from "better-sqlite3";
export class SqliteParticipantRepository {
  constructor(private db: Database.Database) {}
  findById(id: string) { return this.db.prepare("SELECT * FROM participants WHERE id = ?").get(id) ?? null; }
  findByDiscussionId(did: string) { return this.db.prepare("SELECT * FROM participants WHERE discussion_id = ? ORDER BY sort_order").all(did); }
  saveMany(participants: any[]) { const stmt = this.db.prepare("INSERT OR REPLACE INTO participants (id,discussion_id,role,name,profession,title,stance,color,status,focus_summary,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)"); for (const p of participants) stmt.run(p.id, p.discussionId ?? p.discussion_id, p.role, p.name, p.profession, p.title, p.stance, p.color, p.status, p.focusSummary ?? null, p.sortOrder ?? p.sort_order, p.createdAt ?? p.created_at, p.updatedAt ?? null); }
  save(p: any) { this.saveMany([p]); }
  updateStatus(pid: string, status: string, focusSummary?: string) { this.db.prepare("UPDATE participants SET status=?,focus_summary=?,updated_at=? WHERE id=?").run(status, focusSummary??null, new Date().toISOString(), pid); }
}
