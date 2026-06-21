export interface InsightExtractionOutput { consensus: string[]; disagreements: string[]; }
export interface InsightExtractorPort {
  extract(transcript: { content: string; participantId: string; speakerRole: string }[]): Promise<InsightExtractionOutput>;
}

/** FakeInsightExtractor — 基于 transcript 关键词生成匹配的共识分歧，避免被 grounding 过滤 */
export class FakeInsightExtractor implements InsightExtractorPort {
  async extract(transcript: { content: string; participantId: string; speakerRole: string }[]) {
    const texts = transcript.filter(t => t.speakerRole !== "host").map(t => t.content).join(" ");
    const hasAI = texts.includes("AI"); const hasReplace = texts.includes("取代") || texts.includes("替代");
    const hasEfficiency = texts.includes("效率") || texts.includes("交付") || texts.includes("生产力");
    const hasEducation = texts.includes("教育") || texts.includes("学习") || texts.includes("培养");
    const hasOptimism = texts.includes("机会") || texts.includes("创造") || texts.includes("增长");
    const hasConcern = texts.includes("担心") || texts.includes("风险") || texts.includes("挑战");

    const consensus: string[] = [];
    const disagreements: string[] = [];

    if (hasAI && hasReplace) consensus.push("多位专家一致认为 AI 对初级程序员岗位的影响是深远的，关键在于'如何适应'而非'是否发生'");
    if (hasEfficiency) consensus.push("专家们普遍认可 AI 大幅提升了开发效率，这在客观上扩大了市场需求");
    if (hasOptimism && hasConcern) disagreements.push("关于 AI 的影响程度存在分歧：技术乐观派认为将创造新机遇，保守派则担忧过渡期的阵痛");
    if (hasEducation) disagreements.push("在应对策略上存在不同侧重：有人主张改革教育体系，有人更强调企业用人标准的转变");
    if (consensus.length === 0) consensus.push("讨论正在展开，各位专家从各自领域提出了初步观点");
    if (disagreements.length === 0) disagreements.push("目前各方观点尚未形成明确对立，讨论仍在探索阶段");

    return { consensus, disagreements };
  }
}
