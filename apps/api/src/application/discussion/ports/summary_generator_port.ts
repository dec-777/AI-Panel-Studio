export interface SummaryGeneratorPort {
  generateSummary(input: { topic: string; transcript: { speakerName: string; speakerRole?: string; content: string }[]; consensus: string[]; disagreements: string[] }): Promise<string>;
}
export class FakeSummaryGenerator implements SummaryGeneratorPort {
  async generateSummary(input: { topic: string; transcript: { speakerName: string; speakerRole?: string }[]; consensus?: string[]; disagreements?: string[] }) {
    const speakerNames = [...new Set(input.transcript.filter(t => t.speakerRole !== "host").map(t => t.speakerName))];
    const nameList = speakerNames.slice(0, 3).join("、");
    return `好的，非常感谢${nameList}等几位专家今天围绕"${input.topic}"展开的精彩讨论。我们从多个角度审视了这个话题：有人持乐观态度，认为技术进步将带来新的机遇；也有人保持审慎，提醒我们关注潜在的风险和伦理边界。\n\n总的来说，今天的讨论让我们看到，${input.topic}不仅是一个技术问题，更是一个涉及社会、经济和人类发展的综合性议题。希望今天的讨论能给各位观众带来启发，也期待未来有更多这样的深度对话。感谢大家的参与！`;
  }
}
