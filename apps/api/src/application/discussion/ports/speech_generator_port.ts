export interface SpeechGeneratorPort {
  generateHostOpening(input: { topic: string; hostName: string }): Promise<string>;
  generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string>;
}
export class FakeSpeechGenerator implements SpeechGeneratorPort {
  async generateHostOpening(input: { topic: string }) { return `欢迎来到今天的圆桌讨论，我们本期话题是：${input.topic}。`; }
  async generateExpertSpeech(input: { expertName: string; stance: string }) { return `作为${input.stance}，我认为这是一个需要深入讨论的问题。`; }
}
