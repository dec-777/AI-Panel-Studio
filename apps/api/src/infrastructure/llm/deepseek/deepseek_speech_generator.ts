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
    const sys = "你是一位专业的圆桌讨论主持人。请用中文进行简短开场（2-3句话），介绍话题并引导讨论。只输出开场白，不要加任何标记。";
    const user = `话题："${input.topic}"。你是主持人${input.hostName}，请做一个简短的开场白（2-3句），欢迎观众并引出话题。`;
    return this.client.chat(sys, user);
  }

  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string> {
    const prevNames = this.ctx.previousSpeakers.map(p => p.name).join("、");
    const contextHint = prevNames
      ? `\n之前的发言者（按顺序）：${prevNames}。你是当前发言者，请结合前面讨论的内容和你的立场发表观点。可以引用或回应前人的观点。`
      : "\n你是第一位发言的专家，请先阐述你的核心观点。";

    const sys = `你是一位参与圆桌讨论的专家。你的立场是"${input.stance}"。请用1到2句话精炼表达你的核心观点，不要长篇大论。只输出发言内容，不要加名字前缀或任何标记。`;
    const user = `话题："${input.topic}"。你是${input.expertName}，立场是"${input.stance}"。${contextHint} 请控制在1到2句话内。`;
    return this.client.chat(sys, user);
  }

  async generateHostProbing(input: { topic: string; transcript: string; recentSpeakers: string }): Promise<string> {
    const sys = `你是一位专业的圆桌讨论主持人。根据当前讨论的 transcript，提出一个有针对性的追问（1句话即可），引导专家们进行更深度的思想碰撞。只输出追问内容，不要加任何前缀或标记。`;
    const user = `话题："${input.topic}"。最近发言者：${input.recentSpeakers}。

当前讨论 transcript：
${input.transcript.slice(-1500)}

请根据以上内容提出一个有深度的追问：`;
    return this.client.chat(sys, user);
  }

  async generateHostSummary(input: { topic: string; transcript: string }): Promise<string> {
    const sys = `你是一位专业的圆桌讨论主持人。请根据完整的讨论 transcript，以自然语言进行总结收尾。
要求：
1. 语气像主持人在节目结尾的收场白
2. 总结讨论中出现的核心共识和主要分歧
3. 提炼对观众的启发
4. 不要输出 JSON，不要列出内部调度过程，不要展示思维链
5. 控制在 3-5 句话`;
    const user = `话题："${input.topic}"。

完整 transcript：
${input.transcript.slice(-3000)}

请进行总结收尾：`;
    return this.client.chat(sys, user);
  }
}
