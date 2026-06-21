export class InMemoryParticipantRepository {
  private store = new Map<string, any>();
  async findById(id: string) { return this.store.get(id) ?? null; }
  async findByDiscussionId(did: string) { return [...this.store.values()].filter((p: any) => p.discussionId === did); }
  async saveMany(participants: any[]) { participants.forEach(p => this.store.set(p.id, p)); }
  async save(participant: any) { this.store.set(participant.id, participant); }
  async updateStatus(pid: string, status: any, focusSummary?: any) { const p = this.store.get(pid); if (p) { p.status = status; if (focusSummary !== undefined) p.focusSummary = focusSummary; } }
  async countByRole(did: string, role: string) { return [...this.store.values()].filter((p: any) => p.discussionId === did && p.role === role).length; }
}
