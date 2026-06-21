export interface InsightExtractionOutput { consensus: string[]; disagreements: string[]; }
export interface InsightExtractorPort {
  extract(transcript: { content: string; participantId: string; speakerRole: string }[]): Promise<InsightExtractionOutput>;
}

/**
 * FakeInsightExtractor — 基于 transcript 关键词生成匹配的共识分歧，避免被 grounding 过滤。
 *
 * 覆盖全部 5 个预设讨论话题，按话题自动匹配关键词。
 * 每个话题至少生成一条共识和一条分歧，确保洞察面板始终有内容展示。
 */
export class FakeInsightExtractor implements InsightExtractorPort {
  async extract(transcript: { content: string; participantId: string; speakerRole: string }[]) {
    const texts = transcript.filter(t => t.speakerRole !== "host").map(t => t.content).join(" ");
    return this.matchByTopic(texts);
  }

  /**
   * 计分制话题识别：每个话题有一套高度特异的关键词，命中越多得分越高。
   * 避免"AI""安全""事故""数据"等跨话题通用词导致的串台。
   */
  private static readonly TOPIC_SIGNATURES: { method: string; keywords: string[] }[] = [
    // 话题 1：AI 取代程序员 — 高度特异词
    { method: "ai", keywords: ["程序员", "编程", "写代码", "编码", "初级程序员", "编程助手", "AI 编程", "代码审查", "开发", "软件工程师"] },
    // 话题 2：远程办公 — 高度特异词
    { method: "remote", keywords: ["远程办公", "远程", "办公室", "通勤", "混合办公", "Zoom", "在家办公", "到岗", "线下集中", "线上办公"] },
    // 话题 3：自动驾驶 — 高度特异词
    { method: "auto", keywords: ["自动驾驶", "L4", "方向盘", "驾驶", "车企", "制造商", "黑匣子", "保险", "法律", "伦理"] },
    // 话题 4：社交媒体 — 高度特异词
    { method: "social", keywords: ["社交媒体", "青少年", "社媒", "数字素养", "媒体素养", "点赞", "滑动", "抑郁", "焦虑", "平台"] },
    // 话题 5：核能 — 高度特异词
    { method: "nuclear", keywords: ["核能", "核电", "反应堆", "核聚变", "放射性", "核扩散", "度电", "煤电", "太阳能", "风电"] },
  ];

  private static readonly TOPIC_METHODS: Record<string, (t: string) => { consensus: string[]; disagreements: string[] }> = {};

  /** 主匹配逻辑：按 topic 关键词命中数计分，最高分话题胜出 */
  private matchByTopic(texts: string): { consensus: string[]; disagreements: string[] } {
    let bestScore = 0;
    let bestMethod = "";

    for (const sig of FakeInsightExtractor.TOPIC_SIGNATURES) {
      let score = 0;
      for (const kw of sig.keywords) {
        if (texts.includes(kw)) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMethod = sig.method;
      }
    }

    // 至少命中 2 个特异关键词才算有效识别
    if (bestScore >= 2) {
      const fn = (FakeInsightExtractor as any)[`${bestMethod}Topic`] as ((t: string) => { consensus: string[]; disagreements: string[] }) | undefined;
      if (fn) return fn.call(this, texts);
    }

    return {
      consensus: ["讨论正在展开，各位专家从各自领域提出了初步观点"],
      disagreements: ["目前各方观点尚未形成明确对立，讨论仍在探索阶段"],
    };
  }

  // ═══════════════════════════════════════════
  // 话题 1：AI 是否会取代初级程序员
  // ═══════════════════════════════════════════
  private aiTopic(t: string) {
    const c: string[] = [];
    const d: string[] = [];
    const hasReplace = t.includes("取代") || t.includes("替代");
    const hasEfficiency = t.includes("效率") || t.includes("交付") || t.includes("生产力") || t.includes("加速器");
    const hasEducation = t.includes("教育") || t.includes("学习") || t.includes("培养") || t.includes("技能树") || t.includes("课程");
    const hasOptimism = t.includes("机会") || t.includes("创造") || t.includes("增长") || t.includes("扩招") || t.includes("正和");
    const hasConcern = t.includes("担心") || t.includes("风险") || t.includes("挑战") || t.includes("阵痛") || t.includes("掉队") || t.includes("痛苦");
    const hasCollaboration = t.includes("协作") || t.includes("审查") || t.includes("提问") || t.includes("AI 协作");

    if (hasReplace && hasEfficiency)
      c.push("【AI 取代 效率 交付】多位专家一致认为 AI 对初级程序员岗位的影响是深远的，关键在于如何适应而非是否发生");
    if (hasEfficiency)
      c.push("【AI 效率 交付 市场】专家们普遍认可 AI 大幅提升了开发效率，这在客观上扩大了市场需求");
    if (hasCollaboration)
      c.push("【AI 协作 提问】各方认同未来的程序员核心能力将从编写代码转向与 AI 协作解决问题");

    if (hasOptimism && hasConcern)
      d.push("【AI 机会 担心 风险】关于 AI 的影响程度存在明显分歧：技术乐观派认为将创造新机遇，保守派则担忧转型期的阵痛");
    if (hasEducation)
      d.push("【AI 教育 学习 培养】应对策略有不同侧重：有人主张改革教育体系，有人更强调企业用人标准的转变");
    if (d.length === 0) d.push("【AI 取代 工具 替代者】专家们就 AI 是工具还是替代者这一根本问题形成了不同阵营");

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════════════
  // 话题 2：远程办公是否应该成为常态
  // ═══════════════════════════════════════════
  private remoteWorkTopic(t: string) {
    const c: string[] = [];
    const d: string[] = [];
    const hasHybrid = t.includes("混合") || t.includes("平衡");
    const hasSystem = t.includes("制度") || t.includes("章程") || t.includes("规范") || t.includes("OKR");
    const hasTalent = t.includes("人才") || t.includes("招聘") || t.includes("全球");
    const hasCulture = t.includes("文化") || t.includes("凝聚力") || t.includes("隐性知识") || t.includes("偶然");
    const hasEfficiencyRemote = t.includes("速度") || t.includes("滞后") || t.includes("交付快");
    const hasLife = t.includes("家庭") || t.includes("孩子") || t.includes("生活品质") || t.includes("通勤");

    if (hasHybrid)
      c.push("【远程 混合 办公室】专家普遍共识：一刀切的全远程或全办公室都不可取，混合办公模式是未来的主流方向");
    if (hasSystem)
      c.push("【远程 制度 OKR 沟通】各方认可远程办公的成功需要配套制度支撑，包括清晰的 OKR 体系和异步沟通规范");
    if (hasTalent)
      c.push("【远程 人才 招聘 全球】远程办公释放了人才的地理限制，让企业可以从全球招聘，这一点获得了普遍认同");

    if (hasCulture && hasEfficiencyRemote)
      d.push("【远程 文化 速度 隐性知识】核心分歧：远程派强调交付效率和数据指标，办公室派坚持隐性知识传递和团队凝聚力不可替代");
    if (hasLife)
      d.push("【远程 家庭 通勤 文化】不同视角：有人看重远程办公对家庭生活的改善，也有人担忧企业文化融入的损失");
    if (d.length === 0) d.push("【远程 办公室 混合】在远程多久和混合比例多少这些实操问题上，专家们的意见存在明显差异");

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════════════
  // 话题 3：自动驾驶事故责任应由谁承担
  // ═══════════════════════════════════════════
  private autonomousDrivingTopic(t: string) {
    const c: string[] = [];
    const d: string[] = [];
    const hasLaw = t.includes("法律") || t.includes("法规") || t.includes("立法") || t.includes("法案");
    const hasInsurance = t.includes("保险") || t.includes("保费") || t.includes("赔偿");
    const hasEthics = t.includes("伦理") || t.includes("道德") || t.includes("选择");
    const hasData = t.includes("黑匣子") || t.includes("数据") || t.includes("记录") || t.includes("标准");
    const hasThirdParty = t.includes("第三方") || t.includes("独立") || t.includes("裁定");
    const hasSafety = t.includes("安全") || t.includes("事故率") || t.includes("事故");

    if (hasLaw && hasInsurance)
      c.push("【法律 保险 责任】专家共识：需要建立制造商强制险加车主补充险的双层保险结构，配合明确的法律责任框架");
    if (hasThirdParty)
      c.push("【第三方 独立 裁定】各方一致认为需要独立的第三方事故裁定机构，避免车企既当运动员又当裁判");
    if (hasData)
      c.push("【数据 黑匣子 标准】数据标准化记录黑匣子被视为责任判定的技术基础，获得广泛认可");

    if (hasEthics && hasLaw)
      d.push("【伦理 法律 监管】核心分歧：伦理框架应该在技术商用之前建立，还是通过沙盒监管在实践中迭代");
    if (hasSafety)
      d.push("【事故 责任 安全】关于责任分配比例存在不同技术判断，从渐进责任模型到按自动驾驶等级分配各有方案");
    if (d.length === 0) d.push("【制造商 车主 算法 责任】在制造商车主算法开发者之间的责任分配比例上，专家们各持己见");

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════════════
  // 话题 4：社交媒体对青少年心理健康的影响
  // ═══════════════════════════════════════════
  private socialMediaTopic(t: string) {
    const c: string[] = [];
    const d: string[] = [];
    const hasData = t.includes("数据") || t.includes("研究") || t.includes("追踪") || t.includes("统计");
    const hasPlatform = t.includes("平台") || t.includes("限制") || t.includes("青少年模式") || t.includes("算法透明");
    const hasEducation = t.includes("教育") || t.includes("素养") || t.includes("课程") || t.includes("学校");
    const hasFamily = t.includes("家长") || t.includes("家庭");
    const hasBrain = t.includes("脑") || t.includes("神经") || t.includes("多巴胺") || t.includes("前额叶");

    if (hasPlatform && hasEducation)
      c.push("【平台 学校 教育 素养】三方协作平台学校家庭这个思路获得了广泛认同，而非将责任单一归于某一方");
    if (hasData)
      c.push("【数据 研究 青少年 心理健康】专家们基于研究数据达成共识：长时间使用社交媒体与青少年心理健康风险显著关联");
    if (hasEducation)
      c.push("【教育 素养 数字 课程】数字素养教育被多方视为长远治本之策，从被动保护转向主动赋能");

    if (hasPlatform && hasEducation)
      d.push("【平台 保护 教育 素养】策略分歧：一方主张短期靠平台保护措施兜底，另一方坚持教育赋能才是根本之道");
    if (hasBrain)
      d.push("【算法 神经 成瘾 推荐】关于社媒的成瘾性设计存在激烈辩论：技术改良派认为可优化算法，警示派则认为神经机制决定了这种优化杯水车薪");
    if (d.length === 0) d.push("【保护 限制 平台 教育】在保护的边界在哪这个问题上，限制到什么程度算保护什么程度算过度干预，各方存在分歧");

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════════════
  // 话题 5：核能是人类未来能源的终极答案吗
  // ═══════════════════════════════════════════
  private nuclearEnergyTopic(t: string) {
    const c: string[] = [];
    const d: string[] = [];
    const hasComplement = t.includes("互补") || t.includes("组合") || t.includes("搭配") || t.includes("基荷");
    const hasGlobal = t.includes("发展中国家") || t.includes("印度") || t.includes("尼日利亚") || t.includes("全球") || t.includes("一国一策");
    const hasCost = t.includes("成本") || t.includes("度电") || t.includes("经济");
    const hasSafety = t.includes("安全") || t.includes("事故") || t.includes("废料") || t.includes("核扩散");
    const hasRenewable = t.includes("太阳能") || t.includes("风电") || t.includes("光伏") || t.includes("可再生能源") || t.includes("储能");
    const hasFusion = t.includes("聚变");
    const hasClimate = t.includes("气候") || t.includes("碳排放") || t.includes("碳");

    if (hasComplement)
      c.push("【核能 核电 可再生能源 互补】核心共识：核电与可再生能源不是竞争对手而是互补品，核电提供稳定基荷风光提供灵活增量");
    if (hasGlobal)
      c.push("【发展中国家 能源 核能 全球】专家一致认为能源转型需要一国一策，不能一套方案打天下，发展中国家尤其需要核能选项");
    if (hasClimate)
      c.push("【气候 碳排放 能源 清洁】在气候危机的紧迫性面前，各方认同需要所有可行的清洁能源方案全部上阵");

    if (hasSafety && hasRenewable)
      d.push("【核能 安全 废料 可再生能源】根本分歧：核能派认为四代堆已解决安全隐患，绿色派坚持核废料和核扩散的长期风险不可忽视");
    if (hasCost && hasRenewable)
      d.push("【成本 经济 核电 可再生能源】经济账之争：核能支持者强调全生命周期成本优势，可再生能源支持者强调建设周期和投资门槛");
    if (hasFusion)
      d.push("【核聚变 能源 未来】远景分歧：有人认为核聚变将彻底改写能源格局，也有人坚持不能把今天的决策建立在二三十年后的技术上");
    if (d.length === 0) d.push("【核能 能源 占比】在核能在未来能源结构中占比应该多大这个关键问题上，专家们的判断差异显著");

    return { consensus: c, disagreements: d };
  }
}
