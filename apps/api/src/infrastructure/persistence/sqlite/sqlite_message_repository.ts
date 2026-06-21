import type Database from "better-sqlite3";
export class SqliteMessageRepository {
  constructor(private db: Database.Database) {}
  findById(id: string) { return this.db.prepare("SELECT * FROM messages WHERE id = ?").get(id) ?? null; }
  append(m: any) { this.db.prepare("INSERT INTO messages (id,discussion_id,participant_id,speaker_role,speaker_name,speaker_title,speaker_profession,color,content,action,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(m.id, m.discussionId ?? m.discussion_id, m.participantId ?? m.participant_id, m.speakerRole ?? m.speaker_role, m.speakerName ?? m.speaker_name, m.speakerTitle ?? m.speaker_title, m.speakerProfession ?? m.speaker_profession, m.color, m.content, null, m.createdAt ?? m.created_at); }
  findByDiscussionId(did: string) { return this.db.prepare("SELECT * FROM messages WHERE discussion_id = ? ORDER BY created_at ASC").all(did); }
  countByDiscussionId(did: string) { return (this.db.prepare("SELECT COUNT(*) as c FROM messages WHERE discussion_id = ?").get(did) as { c: number }).c; }
  findRecent(did: string, limit: number) { return this.db.prepare("SELECT * FROM messages WHERE discussion_id = ? ORDER BY created_at DESC LIMIT ?").all(did, limit); }
}
