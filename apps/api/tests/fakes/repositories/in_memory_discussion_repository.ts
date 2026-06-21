export class InMemoryDiscussionRepository {
  private store = new Map<string, any>();
  async findById(id: string) { return this.store.get(id) ?? null; }
  async save(session: any) { this.store.set(session.id, session); }
  async list(query?: any) { const all = [...this.store.values()]; return { items: query?.status ? all.filter((d: any) => d.status === query.status) : all, total: all.length }; }
  async updateStatus(id: string, status: any, phase?: any, errorMessage?: any) { const d = this.store.get(id); if (d) { d.status = status; if (phase) d.phase = phase; if (errorMessage !== undefined) d.errorMessage = errorMessage; } }
  async incrementMessageCount(id: string) { const d = this.store.get(id); if (d) d.messageCount++; }
  async delete(id: string) { this.store.delete(id); }
}
