export interface LineupParticipant {
  name: string; profession: string; title: string; stance: string; color: string;
}
export interface LineupGenerateInput { topic: string; expertCount: number; }
export interface LineupGenerateResult { host: LineupParticipant; experts: LineupParticipant[]; }
export interface LineupGeneratorPort {
  generate(input: LineupGenerateInput): Promise<LineupGenerateResult>;
}
