import type Database from "better-sqlite3";
import { Participant } from "../../../domain/discussion/entities/participant.js";

export class SqliteParticipantRepository {
  private static readonly COLS = "id, discussion_id AS discussionId, role, name, profession, title, stance, color, status, focus_summary AS focusSummary, sort_order AS sortOrder, created_at AS createdAt, updated_at AS updatedAt";
  constructor(private db: Database.Database) {}

  private toISO(v: any, fallback?: any): string | null {
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "string") return v;
    if (v == null && fallback != null) return this.toISO(fallback);
    return v ?? null;
  }

  async findById(id: string): Promise<any> {
    const row = this.db.prepare(`SELECT ${SqliteParticipantRepository.COLS} FROM participants WHERE id = ?`).get(id) as any;
    return row ? Participant.reconstitute(row) : null;
  }

  async findByDiscussionId(did: string): Promise<any[]> {
    const rows = this.db.prepare(`SELECT ${SqliteParticipantRepository.COLS} FROM participants WHERE discussion_id = ? ORDER BY sort_order`).all(did) as any[];
    return rows.map(r => Participant.reconstitute(r));
  }

  async saveMany(participants: any[]): Promise<void> {
    const stmt = this.db.prepare("INSERT OR REPLACE INTO participants (id,discussion_id,role,name,profession,title,stance,color,status,focus_summary,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)");
    for (const p of participants) stmt.run(p.id, p.discussionId ?? p.discussion_id, p.role, p.name, p.profession, p.title, p.stance, p.color, p.status, p.focusSummary ?? null, p.sortOrder ?? p.sort_order, this.toISO(p.createdAt, p.created_at), this.toISO(p.updatedAt));
  }

  async save(p: any): Promise<void> { await this.saveMany([p]); }

  async updateStatus(pid: string, status: string, focusSummary?: string): Promise<void> {
    this.db.prepare("UPDATE participants SET status=?,focus_summary=?,updated_at=? WHERE id=?").run(status, focusSummary ?? null, new Date().toISOString(), pid);
  }
}
