import { SpeechContext } from "../../../application/discussion/ports/speech_generator_port.js";
import type { SpeechGeneratorPort } from "../../../application/discussion/ports/speech_generator_port.js";
import type { DeepseekClient } from "./deepseek_client.js";

export class DeepseekSpeechGenerator implements SpeechGeneratorPort {
  private ctx: SpeechContext = new SpeechContext();

  constructor(private client: DeepseekClient) {}

  setContext(ctx: SpeechContext): void {
    this.ctx = ctx;
  }

  async generateHostOpening(input: { topic: string; hostName: string }): Promise<string> {
    const sys = "你是一位专业的圆桌讨论主持人。请用中文进行开场，介绍话题并引导讨论。只输出开场白，不要加任何标记。";
    const user = `话题："${input.topic}"。你是主持人${input.hostName}，请做一个简短的开场白（2-4句），欢迎观众并引出话题。`;
    return this.client.chat(sys, user);
  }

  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string> {
    const prevNames = this.ctx.previousSpeakers.map(p => p.name).join("、");
    const contextHint = prevNames
      ? `\n之前的发言者（按顺序）：${prevNames}。你是当前发言者，请结合前面讨论的内容和你的立场发表观点。可以引用或回应前人的观点。`
      : "\n你是第一位发言的专家，请先阐述你的核心观点。";

    const sys = `你是一位参与圆桌讨论的专家。你的立场是"${input.stance}"。请根据你的专业领域，结合讨论的上下文发表有深度的观点。只输出发言内容，不要加名字前缀或任何标记。`;
    const user = `话题："${input.topic}"。你是${input.expertName}，立场是"${input.stance}"。${contextHint}`;
    return this.client.chat(sys, user);
  }
}
