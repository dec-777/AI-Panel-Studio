export class InMemoryEventRepository {
  private store: any[] = [];
  async append(event: any) { this.store.push(event); }
  async findByDiscussionId(did: string) { return this.store.filter(e => e.discussionId === did); }
  async findAfter(did: string, eventId: string) { const idx = this.store.findIndex(e => e.id === eventId); return this.store.filter((e, i) => e.discussionId === did && i > idx); }
}
