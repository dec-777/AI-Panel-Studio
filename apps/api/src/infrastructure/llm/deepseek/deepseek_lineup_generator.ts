import type { LineupGeneratorPort, LineupGenerateInput, LineupGenerateResult } from "../../../application/discussion/ports/lineup_generator_port.js";
import { LineupGenerationResultSchema } from "@ai-panel/shared";
import type { DeepseekClient } from "./deepseek_client.js";

export class DeepseekLineupGenerator implements LineupGeneratorPort {
  constructor(private client: DeepseekClient) {}
  async generate(input: LineupGenerateInput): Promise<LineupGenerateResult> {
    const system = "You are a lineup generator for a Chinese roundtable discussion show. Output ONLY valid JSON, no markdown, no explanation. All text must be in Chinese.";
    const user = `话题："${input.topic}"。请生成 1 位主持人和 ${input.expertCount} 位专家。

主持人要求：
- name: 中文姓名
- profession: 专业领域（如"科技传媒""财经评论"），不要写职位头衔
- title: 简短标签（3-6字，如"圆桌主持人""财经观察员"）
- stance: 必须为中立——"保持中立，负责串联观点、提出追问、平衡讨论节奏，并在结尾进行总结"
- color: 十六进制颜色（建议使用紫色系如 #7C3AED）
- 主持人职责：保持中立，串联各方观点，适时提出深入追问，平衡讨论节奏，结尾进行总结

专家要求：
- name: 中文姓名
- profession: 专业领域（如"网络安全""教育心理学""核工程"），不要写职位头衔（不要写"教授""所长""主任"之类的职称）
- title: 简短标签（3-6字），概括其在本场讨论中的角色
- stance: 对该话题的明确立场（一句话），专家之间立场必须有明显差异和冲突
- color: 十六进制颜色，每位专家使用不同颜色

输出格式：{ "host": {...}, "experts": [...] }`;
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
