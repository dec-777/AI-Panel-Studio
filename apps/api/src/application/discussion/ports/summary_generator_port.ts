export interface SummaryGeneratorPort {
  generateSummary(input: { topic: string; transcript: { speakerName: string; speakerRole?: string; content: string }[]; consensus: string[]; disagreements: string[] }): Promise<string>;
}

const SUMMARIES = [
  (topic: string, names: string) => `今天${names}几位专家围绕"${topic}"展开了非常精彩的讨论。我们看到了乐观与谨慎两种立场的交锋：一方认为技术进步将创造新的机遇，另一方则提醒我们关注转型过程中的阵痛。让我印象深刻的是，大家最终都认同了一个核心观点——关键不在于"取代"与否，而在于我们如何主动适应和重新定义。希望今天的讨论能为各位观众带来启发，谢谢大家。`,
  (topic: string, names: string) => `经过${names}等专家的深入交流，"${topic}"这个议题的多面性被充分地展现了出来。今天的讨论让我意识到，很多我们以为的非黑即白的问题，其实存在巨大的灰色地带。各方的观点都有道理，也都有盲区。这种复杂性恰恰说明了持续对话的重要性。感谢每一位嘉宾的真诚分享，也感谢观众们的耐心聆听。`,
  (topic: string, names: string) => `${names}几位专家今天从技术、市场、实践、教育等多个维度剖析了"${topic}"。虽然视角各异，但我感受到一种共同的关切：我们不仅要问"会发生什么"，更要问"我们想要什么"。技术从来不是命运，它是人类的选择。这场讨论让我更加确信：最好的预测未来的方式，就是参与创造它。谢谢大家。`,
  (topic: string, names: string) => `听完${names}等专家的讨论，我觉得"${topic}"这个话题比我们想象的要复杂得多。没有一个简单的答案能概括所有人的观点。但有一点是清楚的：无论是乐观还是担忧，大家都发自内心地关心这个行业的未来和年轻人的成长。这种关切本身，就是解决问题的第一步。感谢各位的精彩发言，我们下期再见。`,
];

export class FakeSummaryGenerator implements SummaryGeneratorPort {
  private idx = 0;

  async generateSummary(input: { topic: string; transcript: { speakerName: string; speakerRole?: string }[]; consensus?: string[]; disagreements?: string[] }) {
    const speakerNames = [...new Set(input.transcript.filter(t => t.speakerRole !== "host").map(t => t.speakerName))];
    const nameList = speakerNames.slice(0, 3).join("、");
    const fn = SUMMARIES[this.idx % SUMMARIES.length];
    this.idx++;
    return fn(input.topic, nameList);
  }
}
