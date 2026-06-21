export interface LineupGenerateInput { topic: string; expertCount: number; }
export class FakeLineupGenerator {
  async generate(input: LineupGenerateInput) {
    const experts = Array.from({ length: input.expertCount }, (_, i) => ({
      name: `专家${i + 1}`, profession: `领域专家`, title: `嘉宾`, stance: `立场${i + 1}`, color: ["#2563EB", "#DC2626", "#059669", "#D97706", "#7C3AED", "#DB2777"][i % 6],
    }));
    return { host: { name: "主持人", profession: "主持", title: "圆桌主持", stance: "中立串联", color: "#7C3AED" }, experts };
  }
}
