export interface LineupGenerateInput { topic: string; expertCount: number; }
export class FakeLineupGenerator {
  async generate(input: LineupGenerateInput) {
    const experts = Array.from({ length: input.expertCount }, (_, i) => ({
      name: `专家${i + 1}`, profession: `领域专家`, title: `嘉宾`, stance: `立场${i + 1}`, color: ["#2563EB", "#DC2626", "#059669", "#D97706", "#7C3AED", "#DB2777"][i % 6],
    }));
    return { host: { name: "陈知白", profession: "科技传媒", title: "圆桌主持", stance: "保持中立，串联各方观点", color: "#7C3AED" }, experts };
  }
}
