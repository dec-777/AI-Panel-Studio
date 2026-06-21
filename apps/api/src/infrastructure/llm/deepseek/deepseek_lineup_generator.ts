import type { LineupGeneratorPort, LineupGenerateInput, LineupGenerateResult } from "../../../application/discussion/ports/lineup_generator_port.js";
import { LineupGenerationResultSchema } from "@ai-panel/shared";
import type { DeepseekClient } from "./deepseek_client.js";

export class DeepseekLineupGenerator implements LineupGeneratorPort {
  constructor(private client: DeepseekClient) {}
  async generate(input: LineupGenerateInput): Promise<LineupGenerateResult> {
    const system = "You are a lineup generator. Output ONLY valid JSON.";
    const user = `Generate 1 host and ${input.expertCount} experts for topic: "${input.topic}". Each must have: name, profession, title, stance, color (hex like #2563EB). Output format: { "host": {...}, "experts": [...] }`;
    let text: string;
    try { text = await this.client.chat(system, user); }
    catch (e: any) {
      if (e.message?.includes("超时") || e.message?.includes("timeout") || e.name === "AbortError")
        throw new Error("模型调用超时，请稍后重试");
      throw new Error("模型调用失败，请稍后重试");
    }
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { throw new Error("LLM 返回非 JSON 格式，嘉宾生成失败"); }
    const result = LineupGenerationResultSchema.safeParse(parsed);
    if (!result.success) throw new Error(`Schema 校验失败：${result.error.message}`);
    return result.data as LineupGenerateResult;
  }
}
