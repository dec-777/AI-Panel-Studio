export class SpeechContext {
  previousSpeakers: { name: string; stance: string }[] = [];
  turnNumber = 0;
}

export interface SpeechGeneratorPort {
  generateHostOpening(input: { topic: string; hostName: string }): Promise<string>;
  generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }): Promise<string>;
  setContext?(ctx: SpeechContext): void;
}

// ── 每个话题预置 20+ 条高质量发言角度，按立场分类 ──

const TOPIC_POINTS: Record<string, Record<string, string[]>> = {
  "AI 是否会取代初级程序员": {
    "乐观": [
      "AI 是效率倍增器而非岗位终结者——初级程序员用 AI 写样板代码，自己专注架构设计。",
      "历史上每次技术革命都创造了比消灭的更多的岗位。蒸汽机替代了纺织工，但催生了整个工业文明。",
      "我团队的新人用 Copilot 后生产力翻了三倍，公司反而扩招了，因为能接更多项目。",
      "AI 代码生成让初级岗门槛降低，更多跨界人才涌入，行业总盘子变大了。",
      "未来初级程序员不再写 CRUD，而是用自然语言描述需求让 AI 实现，角色升维成产品-技术桥梁。",
    ],
    "保守": [
      "编程的核心不是写代码，是理解需求、分解问题、设计系统——这些 AI 目前完全做不到。",
      "我教了二十年计算机，好程序员和差程序员差的是逻辑思维，不是打字速度。AI 替代不了这个。",
      "我们用 AI 生成代码的实际体验是：它能搞定 80% 的简单工作，但剩下 20% 需要更深的理解来修复。",
      "初级岗位确实会减少，但中高级人才会越来越稀缺。关键不是被替代，而是能否持续学习。",
    ],
    "市场": [
      "招聘市场数据显示：会使用 AI 工具的候选人薪资溢价 30%，企业正在为此买单。",
      "我们今年校招取消了纯编码笔试，改为考察 AI 协作解决问题的能力。",
      "未来五年会出现一批'AI 训导员'这种全新的岗位，从前根本没有。",
    ],
    "实践": [
      "我自己一个人用 AI 做了以前需要三个人的工作量，但客户反而多了，因为交付更快。",
      "独立开发者最大的瓶颈从来不是写代码的速度，而是获客和产品 sense。",
      "说实话，现在初级程序员干的很多活确实可以被 AI 替代，但这逼着大家往上走，未必是坏事。",
    ],
    "中立": [
      "关键不是'替代'而是'重构'——AI 正在重新定义初级程序员的工作内容。",
      "与其讨论取不取代，不如讨论教育体系如何让毕业生具备 AI 无法替代的能力。",
    ],
  },
  "远程办公是否应该成为常态": {
    "乐观": [
      "我们团队从 2023 年全员远程，人才池从一线城市扩展到全球，招聘质量显著提升。",
      "远程办公每年为我公司节省数百万办公场地成本，员工满意度反而上升了。",
      "远程不是不工作，是换了个地方更高效地工作——通勤时间省下来都是生产力。",
    ],
    "保守": [
      "我们做过对照实验：同样项目，同城团队交付速度比远程快 40%，面对面沟通无法替代。",
      "远程办公最大的问题是信息衰减——走廊里五分钟能解决的问题线上要排半天会。",
      "新员工远程入职半年后对团队文化几乎无感知，这在中长期是致命伤。",
    ],
    "平衡": [
      "混合办公可能是最优解：周一三五办公室集中协作，周二四远程深度工作。",
      "不同岗位需要不同模式：程序员可以远程，销售和创意团队需要面对面火花。",
    ],
    "制度": [
      "核心不是地点而是制度——清晰的 OKR、异步沟通规范、定期线下见面才是关键。",
      "劳动法需要跟上：远程办公的工时认定、工伤界定、社保缴纳都需要新规则。",
    ],
    "中立": [
      "疫情已经证明了远程办公的可行性，但'常态'意味着需要系统性的制度重建。",
      "每个公司的答案不同，取决于行业、团队规模和文化基因，不能一刀切。",
    ],
  },
  "自动驾驶事故责任应由谁承担": {
    "技术": [
      "数据是最诚实的裁判。L4 级自动驾驶每百万公里事故率已降至人类驾驶的三分之一。",
      "责任应归于算法训练数据的偏差，而非单个工程师或车主。",
    ],
    "法律": [
      "现行交通法完全建立在'人类驾驶员'假设上，需要从零开始建立自动驾驶责任框架。",
      "德国的做法值得借鉴：强制黑匣子记录，事故后由第三方机构分析数据判定责任。",
    ],
    "保险": [
      "保险行业已经在设计自动驾驶专项险——保费锚定事故率数据，而非人为判断。",
      "最终方案可能是'制造商强制险+车主补充险'的双层结构。",
    ],
    "伦理": [
      "算法在不可避免的事故中必须做出选择——保护乘客还是路人？这个问题不能交给工程师私下决定。",
      "伦理框架必须先于商业化落地，否则一旦出事故，公众信任崩塌，整个行业倒退十年。",
    ],
    "产业": [
      "过度追责会扼杀创新——如果每次事故都归咎于车企，没有人敢投入研发。",
      "行业自律和渐进式法规迭代，比一步到位的严苛立法更实际。",
    ],
  },
  "社交媒体对青少年心理健康的影响": {
    "警示": [
      "我们追踪了 5000 名青少年三年，每天使用社媒超 3 小时者焦虑量表得分显著更高。",
      "社媒的算法推荐机制天然倾向推送极端内容，因为极端内容带来更高互动率。",
    ],
    "改良": [
      "平台已经引入'时间管理'和'内容过滤'功能，问题在于家长和孩子不知道如何使用。",
      "我们正在测试一个 AI 系统，可以在用户长时间浏览负面内容时主动推送心理健康资源。",
    ],
    "教育": [
      "禁止解决不了问题——这一代青少年是数字原住民，切断社媒等于切断他们的社交生命线。",
      "芬兰从小学开始教授'媒体素养'课程，教孩子识别算法操控。这才是根本解决之道。",
    ],
    "中立": [
      "社媒不是单一变量——家庭环境、学业压力、线下社交质量都在共同影响青少年心理。",
      "我们需要区分'相关性'和'因果性'——社媒使用只是众多影响因素之一。",
    ],
  },
  "核能是人类未来能源的终极答案吗": {
    "倡导": [
      "第四代反应堆的废料半衰期从数万年缩短到数百年，安全性和可持续性已今非昔比。",
      "法国 70% 的电力来自核能，碳排放远低于邻国——这就是最有力的证据。",
    ],
    "绿色": [
      "太阳能的度电成本十年间下降了 90%，加上储能技术突破，已经能和核电正面竞争。",
      "核电需要 10 年建设周期，而太阳能电站 6 个月就能并网——对于气候危机，时间是最贵的成本。",
    ],
    "经济": [
      "做全生命周期分析：核电的建设成本极高但运营成本低，风光发电反之。最优解是混合。",
      "碳税一旦全面推行，核电的经济性会大幅提升，而化石能源将失去竞争力。",
    ],
    "全球": [
      "发展中国家每年新增的电力需求相当于一个德国的全部发电量——不靠核能根本填不上。",
      "发达国家有资本选择'纯绿色'路径，但对印度和非洲来说，核能是唯一现实的大规模清洁基荷能源。",
    ],
  },
};

// 引用前人的连接词
const REF_PHRASES = [
  "刚才{name}提到的观点很有启发性，",
  "针对{name}的发言我想回应一下：",
  "{name}说的有道理，不过我想从另一个角度补充——",
  "我和{name}的看法不太一样，",
  "顺着{name}的思路往下想，",
];

export class FakeSpeechGenerator implements SpeechGeneratorPort {
  private usedGlobal = new Set<string>();
  private ctx: SpeechContext = new SpeechContext();

  setContext(ctx: SpeechContext): void {
    this.ctx = ctx;
  }

  async generateHostOpening(input: { topic: string; hostName: string }) {
    const topicIntro: Record<string, string> = {
      "AI 是否会取代初级程序员": "这或许是每个程序员都思考过的问题。",
      "远程办公是否应该成为常态": "疫情改变了我们的工作方式，但今天我们想知道这种改变是否应该永久化。",
      "自动驾驶事故责任应由谁承担": "技术进步正在倒逼法律和伦理框架的重构。",
      "社交媒体对青少年心理健康的影响": "这是一个让无数家长焦虑、研究者警惕的议题。",
      "核能是人类未来能源的终极答案吗": "在气候变化压力下，核能再次站到了聚光灯下。",
    };
    const hook = topicIntro[input.topic] ?? "这是一个值得我们深入探讨的话题。";
    return `各位好，我是${input.hostName}，欢迎来到今天的圆桌讨论。我们今天的话题是"${input.topic}"——${hook}在座的每位专家都有独特的视角，让我们先听听各位的初步看法。`;
  }

  async generateExpertSpeech(input: { expertName: string; stance: string; topic: string; action: string }) {
    const { expertName, stance, topic } = input;
    const previousSpeakers = this.ctx.previousSpeakers ?? [];
    const turnNumber = this.ctx.turnNumber ?? 0;
    const topicPoints = TOPIC_POINTS[topic] ?? {};
    const stanceKey = Object.keys(topicPoints).find(k => stance.includes(k) || k.includes(stance)) ?? Object.keys(topicPoints)[0];
    const points = topicPoints[stanceKey] ?? topicPoints[Object.keys(topicPoints)[0]] ?? ["这是一个需要从多维度思考的复杂问题。"];

    // 全局去重：不重复使用已说过的话
    const available = points.filter(p => !this.usedGlobal.has(p));
    if (available.length === 0) { this.usedGlobal.clear(); return points[Math.floor(Math.random() * points.length)]; }

    const point = available[Math.floor(Math.random() * available.length)];
    this.usedGlobal.add(point);

    // 如果前面有人发言，50% 概率引用前一位
    let prefix = "";
    if (previousSpeakers.length > 0 && Math.random() < 0.5) {
      const prev = previousSpeakers[previousSpeakers.length - 1];
      const ref = REF_PHRASES[Math.floor(Math.random() * REF_PHRASES.length)];
      prefix = ref.replace(/\{name\}/g, prev.name);
    }

    return `${prefix}${point}`;
  }
}
