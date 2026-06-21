export class FakeOrchestratorRunner {
  private running = new Set<string>();
  start(discussionId: string) { this.running.add(discussionId); }
  stop(discussionId: string) { this.running.delete(discussionId); }
  isRunning(discussionId: string) { return this.running.has(discussionId); }
}
