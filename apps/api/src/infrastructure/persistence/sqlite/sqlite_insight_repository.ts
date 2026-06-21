import type Database from "better-sqlite3";
export class SqliteInsightRepository {
  constructor(private db: Database.Database) {}
  findByDiscussionId(did: string) {
    const row = this.db.prepare("SELECT * FROM discussion_insights WHERE discussion_id = ?").get(did) as any;
    if (!row) return null;
    return { id: row.id, discussionId: row.discussion_id, consensus: JSON.parse(row.consensus_json), disagreements: JSON.parse(row.disagreements_json), updatedAt: row.updated_at };
  }
  save(insight: any) { this.db.prepare("INSERT OR REPLACE INTO discussion_insights (id,discussion_id,consensus_json,disagreements_json,updated_at) VALUES (?,?,?,?,?)").run(insight.id, insight.discussionId ?? insight.discussion_id, JSON.stringify(insight.consensus), JSON.stringify(insight.disagreements), insight.updatedAt ?? new Date().toISOString()); }
  replaceForDiscussion(did: string, consensus: any[], disagreements: any[]) { const id = `insight_${did}`; this.db.prepare("INSERT OR REPLACE INTO discussion_insights (id,discussion_id,consensus_json,disagreements_json,updated_at) VALUES (?,?,?,?,?)").run(id, did, JSON.stringify(consensus), JSON.stringify(disagreements), new Date().toISOString()); }
}
