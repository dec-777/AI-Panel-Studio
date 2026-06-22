import type Database from "better-sqlite3";

export class SqliteMessageRepository {
  private static readonly COLS = "id, discussion_id AS discussionId, participant_id AS participantId, speaker_role AS speakerRole, speaker_name AS speakerName, speaker_title AS speakerTitle, speaker_profession AS speakerProfession, color, content, created_at AS createdAt";
  constructor(private db: Database.Database) {}

  private toISO(v: any, fallback?: any): string | null {
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "string") return v;
    if (v == null && fallback != null) return this.toISO(fallback);
    return v ?? null;
  }

  async findById(id: string): Promise<any> {
    return this.db.prepare(`SELECT ${SqliteMessageRepository.COLS} FROM messages WHERE id = ?`).get(id) ?? null;
  }

  async append(m: any): Promise<void> {
    this.db.prepare("INSERT INTO messages (id,discussion_id,participant_id,speaker_role,speaker_name,speaker_title,speaker_profession,color,content,action,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .run(m.id, m.discussionId ?? m.discussion_id, m.participantId ?? m.participant_id, m.speakerRole ?? m.speaker_role, m.speakerName ?? m.speaker_name, m.speakerTitle ?? m.speaker_title, m.speakerProfession ?? m.speaker_profession, m.color, m.content, null, this.toISO(m.createdAt, m.created_at));
  }

  async findByDiscussionId(did: string): Promise<any[]> {
    return this.db.prepare(`SELECT ${SqliteMessageRepository.COLS} FROM messages WHERE discussion_id = ? ORDER BY created_at ASC`).all(did);
  }

  async countByDiscussionId(did: string): Promise<number> {
    return (this.db.prepare("SELECT COUNT(*) as c FROM messages WHERE discussion_id = ?").get(did) as { c: number }).c;
  }

  async findRecent(did: string, limit: number): Promise<any[]> {
    return this.db.prepare(`SELECT ${SqliteMessageRepository.COLS} FROM messages WHERE discussion_id = ? ORDER BY created_at DESC LIMIT ?`).all(did, limit);
  }
}
