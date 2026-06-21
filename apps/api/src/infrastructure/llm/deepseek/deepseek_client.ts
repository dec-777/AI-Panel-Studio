export class DeepseekClient {
  constructor(
    private readonly apiKey: string,
    private readonly timeoutMs: number = 30000,
    private readonly baseUrl: string = "https://api.deepseek.com/v1",
  ) {}

  async chat(systemPrompt: string, userPrompt: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
          temperature: 0.7,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Deepseek API error ${res.status}: ${text.slice(0, 200)}`);
      }
      const data = await res.json() as any;
      return data.choices?.[0]?.message?.content ?? "";
    } catch (e: any) {
      if (e.name === "AbortError") throw new Error("模型调用超时，请稍后重试");
      throw e;
    } finally { clearTimeout(timer); }
  }
}
