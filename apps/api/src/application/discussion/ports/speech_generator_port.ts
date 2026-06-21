export interface SpeechGeneratorPort {
  generateHostOpening(input: { topic: string; hostName: string }): Promise<string>;
  generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string>;
}

const expertTemplates = [
  "从我的专业角度来看，{topic}这个问题需要从多个维度来思考。我认为关键不在于简单的二元判断，而在于如何平衡技术进步与人文关怀。",
  "我坚持认为在{topic}方面，我们不能忽视长期影响。短期效果可能看起来不错，但从长远来看，我们需要更审慎的态度。",
  "关于{topic}，我想补充一个重要观点：技术本身是中性的，关键在于我们如何使用它。我建议从实际应用场景出发去分析。",
  "我认为之前的讨论忽略了一个关键因素——人的主体性。无论技术如何发展，最终决策权应该掌握在人类手中，这一点在{topic}上尤为重要。",
  "我对之前专家的观点有不同看法。在{topic}这个问题上，我看到了更多积极的可能性。我们需要开放心态，拥抱变化。",
  "从我的立场出发，{topic}不是一个非黑即白的问题。我们需要更精细化的分析框架，而不是简单地站队支持或反对。",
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
