export interface OrchestratorDecision {
  nextSpeakerId: string; action: string; reasonPublic: string; shouldEnd: boolean;
}
export interface OrchestratorDecisionPort {
  decide(input: { topic: string; transcript: { participantId: string; speakerRole: string; content: string }[]; participants: { id: string; role: string; stance: string }[]; phase: string }): Promise<OrchestratorDecision>;
}
export class FakeOrchestratorDecision implements OrchestratorDecisionPort {
  constructor(private readonly fixed: OrchestratorDecision = { nextSpeakerId: "expert_001", action: "expert_reply", reasonPublic: "固定决策", shouldEnd: false }) {}
  async decide() { return { ...this.fixed }; }
}
