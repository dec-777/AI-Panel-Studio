import type Database from "better-sqlite3";

export class SqliteInsightRepository {
  constructor(private db: Database.Database) {}

  private toISO(v: any, fallback?: any): string | null {
    if (v instanceof Date) return v.toISOString();
    if (typeof v === "string") return v;
    if (v == null && fallback != null) return this.toISO(fallback);
    return v ?? null;
  }

  async findByDiscussionId(did: string): Promise<any> {
    const row = this.db.prepare("SELECT * FROM discussion_insights WHERE discussion_id = ?").get(did) as any;
    if (!row) return null;
    let consensus: any[] = []; let disagreements: any[] = [];
    try { consensus = JSON.parse(row.consensus_json); } catch { consensus = []; }
    try { disagreements = JSON.parse(row.disagreements_json); } catch { disagreements = []; }
    return { id: row.id, discussionId: row.discussion_id, consensus, disagreements, updatedAt: row.updated_at };
  }

  async save(insight: any): Promise<void> {
    this.db.prepare("INSERT OR REPLACE INTO discussion_insights (id,discussion_id,consensus_json,disagreements_json,updated_at) VALUES (?,?,?,?,?)")
      .run(insight.id, insight.discussionId ?? insight.discussion_id, JSON.stringify(insight.consensus), JSON.stringify(insight.disagreements), this.toISO(insight.updatedAt) ?? new Date().toISOString());
  }

  async replaceForDiscussion(did: string, consensus: any[], disagreements: any[]): Promise<void> {
    const id = `insight_${did}`;
    this.db.prepare("INSERT OR REPLACE INTO discussion_insights (id,discussion_id,consensus_json,disagreements_json,updated_at) VALUES (?,?,?,?,?)")
      .run(id, did, JSON.stringify(consensus), JSON.stringify(disagreements), new Date().toISOString());
  }
}
