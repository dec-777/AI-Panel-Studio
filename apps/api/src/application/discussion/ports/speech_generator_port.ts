export interface SpeechGeneratorPort {
  generateHostOpening(input: { topic: string; hostName: string }): Promise<string>;
  generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string>;
}

const expertTemplates = [
  "从专业角度看，{topic}不能简单用二元论判断，关键在于平衡技术进步与人文关怀。",
  "关于{topic}，我们不能忽视长期影响——短期效果或许不错，但长远需更审慎。",
  "补充一个重要观点：技术本身是中性的，在{topic}上我们应从实际场景出发分析。",
  "之前的讨论忽略了关键因素——人的主体性，最终决策权应在人类手中。",
  "对前一位专家的观点我有异议，{topic}存在更多积极可能，应拥抱变化。",
  "{topic}不是非黑即白的问题，需要更精细化的分析而非简单站队。",
];

export class FakeSpeechGenerator implements SpeechGeneratorPort {
  async generateHostOpening(input: { topic: string; hostName: string }) {
    return `各位观众好，我是本次圆桌讨论的主持人${input.hostName}。今天我们将围绕"${input.topic}"展开深入讨论。我们有幸邀请到多位来自不同领域的专家，让我们听听他们的真知灼见。`;
  }
  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string }) {
    const tmpl = expertTemplates[Math.floor(Math.random() * expertTemplates.length)];
    return `${input.expertName}表示：${tmpl.replace(/\{topic\}/g, input.topic)}`;
  }
}
