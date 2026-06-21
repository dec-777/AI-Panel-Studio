export interface InsightExtractionOutput { consensus: string[]; disagreements: string[]; }
export interface InsightExtractorPort {
  extract(transcript: { content: string; participantId: string; speakerRole: string }[]): Promise<InsightExtractionOutput>;
}
export class FakeInsightExtractor implements InsightExtractorPort {
  async extract() { return { consensus: ["多位专家达成初步共识"], disagreements: ["存在部分观点分歧"] }; }
}
