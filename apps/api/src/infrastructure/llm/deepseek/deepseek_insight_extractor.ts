import type { InsightExtractorPort, InsightExtractionOutput } from "../../../application/discussion/ports/insight_extractor_port.js";
import type { DeepseekClient } from "./deepseek_client.js";

export class DeepseekInsightExtractor implements InsightExtractorPort {
  constructor(private client: DeepseekClient) {}

  async extract(transcript: { content: string; participantId: string; speakerRole: string; speakerName?: string }[]): Promise<InsightExtractionOutput> {
    const expertMsgs = transcript.filter(t => t.speakerRole !== "host");
    if (expertMsgs.length < 3) return { consensus: [], disagreements: [] };

    const transcriptText = expertMsgs.map(t => `[${t.speakerName || t.participantId}] ${t.content}`).join("\n");

    const sys = `你是一位专业的圆桌讨论分析员。请根据专家发言 transcript，提炼出当前的共识和分歧。
要求：
1. 共识：专家们趋于一致认可的观点（1-2条），每条1句话。引用专家名字，如"张三和李四都认为..."
2. 分歧：专家们存在明显对立或差异的观点（1-2条），每条1句话。引用专家名字，如"张三强调...而李四则坚持..."
3. 只输出 JSON 格式：{"consensus":["共识1"],"disagreements":["分歧1"]}
4. 如果讨论刚开始观点还不够明确，返回空数组`;

    const user = `讨论 transcript：\n${transcriptText}\n\n请提炼共识和分歧：`;

    try {
      const text = await this.client.chat(sys, user);
      const parsed = JSON.parse(text);
      return {
        consensus: Array.isArray(parsed.consensus) ? parsed.consensus.slice(0, 3) : [],
        disagreements: Array.isArray(parsed.disagreements) ? parsed.disagreements.slice(0, 3) : [],
      };
    } catch {
      return { consensus: [], disagreements: [] };
    }
  }
}
