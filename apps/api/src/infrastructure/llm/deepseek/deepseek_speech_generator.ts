import type { SpeechGeneratorPort } from "../../../application/discussion/ports/speech_generator_port.js";
import type { DeepseekClient } from "./deepseek_client.js";

export class DeepseekSpeechGenerator implements SpeechGeneratorPort {
  constructor(private client: DeepseekClient) {}

  setContext(): void { /* Deepseek 不需要预置上下文，每次 prompt 已包含 */ }

  async generateHostOpening(input: { topic: string; hostName: string }): Promise<string> {
    const sys = "你是一位专业的圆桌讨论主持人。请用中文进行开场，介绍话题并引导讨论。只输出开场白，不要加任何标记。";
    const user = `话题："${input.topic}"。你是主持人${input.hostName}，请做一个简短的开场白（2-4句），欢迎观众并引出话题。`;
    return this.client.chat(sys, user);
  }

  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string> {
    const sys = `你是一位参与圆桌讨论的专家。你的立场是"${input.stance}"。请根据你的专业领域发表观点。严格控制发言在1-2句话。只输出发言内容。`;
    const user = `话题："${input.topic}"。你是${input.expertName}，立场是"${input.stance}"。请发表1-2句简短的专家观点。`;
    return this.client.chat(sys, user);
  }
}
