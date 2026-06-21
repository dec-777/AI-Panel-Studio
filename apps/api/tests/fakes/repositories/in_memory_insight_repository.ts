export class InMemoryInsightRepository {
  private store = new Map<string, any>();
  async findByDiscussionId(did: string) { return this.store.get(did) ?? null; }
  async save(insight: any) { this.store.set(insight.discussionId, insight); }
  async replaceForDiscussion(did: string, consensus: any[], disagreements: any[]) { this.store.set(did, { discussionId: did, consensus, disagreements, updatedAt: new Date().toISOString() }); }
}
