export interface SummaryGeneratorPort {
  generateSummary(input: { topic: string; transcript: { speakerName: string; speakerRole: string; content: string }[]; consensus: string[]; disagreements: string[] }): Promise<string>;
}
export class FakeSummaryGenerator implements SummaryGeneratorPort {
  async generateSummary(input: { topic: string }) { return `感谢各位专家参与关于"${input.topic}"的讨论。我们达成了若干共识，也存在一些分歧，这些都是未来值得深入思考的方向。`; }
}
