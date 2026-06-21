export class InMemoryMessageRepository {
  private store: any[] = [];
  async findById(id: string) { return this.store.find(m => m.id === id) ?? null; }
  async append(message: any) { this.store.push(message); }
  async findByDiscussionId(did: string) { return this.store.filter(m => m.discussionId === did).sort((a: any, b: any) => a.createdAt?.getTime() - b.createdAt?.getTime()); }
  async countByDiscussionId(did: string) { return this.store.filter(m => m.discussionId === did).length; }
  async findRecent(did: string, limit: number) { return this.findByDiscussionId(did).then(msgs => msgs.slice(-limit)); }
}
