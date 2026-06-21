export interface SpeechGeneratorPort {
  generateHostOpening(input: { topic: string; hostName: string }): Promise<string>;
  generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string>;
}

// 多样化的专家发言模板 — 含同意/反驳/补充/新角度四种模式，避免机械感
const agreeTemplates = [
  "刚才那位同行的观点我很认同。从我的{stance}立场来看，{topic}确实需要更多元化的思考框架。",
  "我基本同意前面的分析。补充一点：在我的实践经历中，{topic}还涉及到一个常被忽略的维度。",
  "这一点我非常赞同。从我的专业背景出发，{topic}的核心矛盾不在于技术本身，而在于应用方式。",
];

const disagreeTemplates = [
  "恕我不能完全同意刚才的观点。我的{stance}立场让我看到，{topic}的真实情况恰恰相反。",
  "我有不同看法。前面的分析可能过于乐观了——在我的领域里，{topic}带来的挑战远比机遇更紧迫。",
  "请大家思考另一个角度：我们是否把{topic}这个问题本身定义错了？它或许根本不是技术问题。",
];

const supplementTemplates = [
  "我想从{stance}的角度补充一下。刚才的讨论主要集中在宏观层面，但{topic}在具体落地上还有更多细节值得关注。",
  "补充一个数据视角：在{topic}这个问题上，我们可能忽视了不同行业之间的巨大差异。",
  "我有一个实际案例想分享，这或许能帮助大家更直观地理解{topic}的复杂性。",
];

const newAngleTemplates = [
  "我想换一个角度来审视{topic}。我们一直在讨论'是否'和'如何'，但或许更该问的是'为谁'。",
  "大家注意到了一个有趣的现象吗？在{topic}的争论中，很少有人提到代际差异这个维度。",
  "如果把{topic}放在未来十年的尺度上思考，结论可能会完全不同。短期的担忧放在长期往往不值一提。",
];

const allTemplates = [...agreeTemplates, ...disagreeTemplates, ...supplementTemplates, ...newAngleTemplates];

export class FakeSpeechGenerator implements SpeechGeneratorPort {
  private used = new Set<number>();

  async generateHostOpening(input: { topic: string; hostName: string }) {
    return `各位好，我是${input.hostName}。今天我们讨论"${input.topic}"——这个话题最近引发了广泛关注。我们邀请了几位不同领域的专家，希望能碰撞出有价值的观点。首先请各位嘉宾谈谈自己的看法。`;
  }

  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }) {
    // 避免重复模板：用完一轮后重置
    if (this.used.size >= allTemplates.length) this.used.clear();
    let idx: number;
    do { idx = Math.floor(Math.random() * allTemplates.length); } while (this.used.has(idx));
    this.used.add(idx);

    const tmpl = allTemplates[idx];
    return tmpl.replace(/\{stance\}/g, input.stance).replace(/\{topic\}/g, input.topic);
  }
}
