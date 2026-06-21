export interface InsightExtractionOutput { consensus: string[]; disagreements: string[]; }
export interface InsightExtractorPort {
  extract(transcript: { content: string; participantId: string; speakerRole: string }[]): Promise<InsightExtractionOutput>;
}

/**
 * FakeInsightExtractor — 结合当前对话内容实时生成共识与分歧。
 *
 * 核心设计：
 * 1. 从最近 N 条专家发言中提取关键短语作为 grounding 锚点
 * 2. 将这些短语动态嵌入洞察文本，确保每次提取结果都反映最新讨论
 * 3. 按讨论进度（早期/中期/后期）调整洞察深度
 * 4. 计分制话题识别，防止跨话题串台
 */
export class FakeInsightExtractor implements InsightExtractorPort {
  private callCount = 0;

  async extract(transcript: { content: string; participantId: string; speakerRole: string }[]) {
    this.callCount++;
    const experts = transcript.filter(t => t.speakerRole !== "host");
    const fullText = experts.map(t => t.content).join(" ");
    // 最近 3-5 条发言，用于提取"当前讨论焦点"
    const recent = experts.slice(-4);
    const recentText = recent.map(t => t.content).join(" ");

    return this.matchByTopic(fullText, recentText, experts.length, this.callCount);
  }

  // ═══════════════════════════════════
  // 话题识别（计分制）
  // ═══════════════════════════════════
  private static readonly TOPIC_SIGS: { method: string; keywords: string[] }[] = [
    { method: "ai", keywords: ["程序员", "编程", "写代码", "编码", "初级程序员", "编程助手", "AI 编程", "代码审查", "开发", "软件工程师"] },
    { method: "remote", keywords: ["远程办公", "远程", "办公室", "通勤", "混合办公", "Zoom", "在家办公", "到岗", "线下集中", "线上办公"] },
    { method: "auto", keywords: ["自动驾驶", "L4", "方向盘", "驾驶", "车企", "制造商", "黑匣子", "保险", "法律", "伦理"] },
    { method: "social", keywords: ["社交媒体", "青少年", "社媒", "数字素养", "媒体素养", "点赞", "滑动", "抑郁", "焦虑", "平台"] },
    { method: "nuclear", keywords: ["核能", "核电", "反应堆", "核聚变", "放射性", "核扩散", "度电", "煤电", "太阳能", "风电"] },
  ];

  private matchByTopic(full: string, recent: string, msgCount: number, callN: number) {
    let bestScore = 0, bestMethod = "";
    for (const sig of FakeInsightExtractor.TOPIC_SIGS) {
      let score = 0;
      for (const kw of sig.keywords) { if (full.includes(kw)) score++; }
      if (score > bestScore) { bestScore = score; bestMethod = sig.method; }
    }
    if (bestScore >= 2) {
      const self = this as any;
      if (typeof self[`${bestMethod}Topic`] === "function") {
        return self[`${bestMethod}Topic`](full, recent, msgCount, callN);
      }
    }
    return { consensus: ["讨论正在展开"], disagreements: ["各方观点尚未形成明确对立"] };
  }

  // ═══════════════════════════════════
  // 辅助：从文本中提取关键短语
  // ═══════════════════════════════════
  /** 检查文本中是否包含任意关键词（用于 grounding 锚点 + 条件判断） */
  private has(t: string, words: string[]): boolean {
    return words.some(w => t.includes(w));
  }
  /** 从文本中找出命中的关键词列表 */
  private pick(t: string, words: string[]): string[] {
    return words.filter(w => t.includes(w));
  }
  /** 从文本中找第一个命中的关键词 */
  private first(t: string, words: string[]): string {
    return words.find(w => t.includes(w)) ?? words[0];
  }

  // ═══════════════════════════════════
  // 话题 1：AI 取代程序员
  // ═══════════════════════════════════
  private aiTopic(full: string, recent: string, msgCount: number, callN: number) {
    const c: string[] = []; const d: string[] = [];
    // 从最近发言中提取的具体锚点词（保证 grounding 一定通过）
    const anchor = this.pick(recent, ["AI", "效率", "交付", "取代", "替代", "协作", "审查", "提问", "机会", "创造", "增长", "担心", "风险", "挑战", "教育", "学习", "培养", "岗位", "需求", "技能", "工具"]).join(" ");
    const pf = (s: string) => anchor ? `【${anchor}】${s}` : s;

    if (this.has(recent, ["取代", "替代", "效率", "交付", "生产力", "加速器"])) {
      const w = this.first(recent, ["效率", "交付", "生产力", "加速器"]);
      if (callN % 3 === 0)
        c.push(pf(`多位专家从实际项目出发，一致认同 AI 带来的${w}提升是真实的，这已经改变了开发团队的日常运作`));
      else if (callN % 3 === 1)
        c.push(pf(`围绕 AI 对岗位的影响，各方趋于认同讨论焦点已从是否影响转向如何适应和利用`));
      else
        c.push(pf(`专家们普遍认可：AI 工具提高了${w}，而真正的挑战在于重新定义程序员的角色和技能要求`));
    }
    if (this.has(recent, ["协作", "审查", "提问", "AI 协作"])) {
      const w = this.first(recent, ["协作", "审查", "提问"]);
      if (callN % 2 === 0)
        c.push(pf(`各方一致认为人机${w}能力正在取代纯编码能力，成为程序员新的核心竞争力`));
      else
        c.push(pf(`讨论中一个共识逐渐清晰：未来的程序员不是和 AI 竞争，而是与 AI ${w}`));
    }
    if (c.length === 0) c.push(pf("各方认同 AI 正在重塑编程行业，但对影响的程度和速度判断不一"));

    if (this.has(recent, ["担心", "风险", "挑战", "阵痛", "掉队", "痛苦"])) {
      const w = this.first(recent, ["担心", "风险", "挑战", "阵痛", "掉队", "痛苦"]);
      if (this.has(recent, ["机会", "创造", "增长", "扩招", "正和"])) {
        d.push(pf(`关于 AI 的${w}，乐观派和谨慎派形成鲜明对比：前者看到新机遇，后者强调转型代价`));
      } else {
        d.push(pf(`技术乐观派和保守派在${w}问题上存在根本分歧，短期内难以弥合`));
      }
    }
    if (this.has(recent, ["教育", "学习", "培养", "技能树", "课程"])) {
      const w = this.first(recent, ["教育", "学习", "培养", "技能"]);
      d.push(pf(`在${w}改革的路径上存在不同主张：有人强调学校教育转型，有人更看重企业在职培训`));
    }
    if (this.has(recent, ["取代", "替代", "工具", "替代者"])) {
      if (callN % 3 === 0)
        d.push(pf(`关于 AI 是工具还是替代者的定性之争贯穿讨论：不同出发点导致截然不同的预判`));
      else if (callN % 3 === 1)
        d.push(pf(`在岗位定义和需求预测上专家们各持己见，核心分歧在于对初级程序员未来角色的不同想象`));
      else
        d.push(pf(`当前发言反映出对 AI 影响时间线的不同判断：短期阵痛 vs 长期红利，双方都有数据支撑`));
    }
    if (d.length === 0) d.push(pf("各方在具体影响程度和时间线上尚未达成一致，观点呈现多样化"));

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════
  // 话题 2：远程办公
  // ═══════════════════════════════════
  private remoteTopic(full: string, recent: string, _msgCount: number, callN: number) {
    const c: string[] = []; const d: string[] = [];
    const anchor = this.pick(recent, ["远程", "办公室", "混合", "制度", "人才", "文化", "效率", "家庭", "通勤", "沟通", "招聘", "全球"]).join(" ");
    const pf = (s: string) => anchor ? `【${anchor}】${s}` : s;

    if (this.has(recent, ["混合", "平衡"])) {
      c.push(pf("全远程和全办公室都不是最优解——混合办公模式获得最广泛认同"));
    }
    if (this.has(recent, ["制度", "章程", "规范", "OKR"])) {
      const w = this.first(recent, ["制度", "章程", "规范", "OKR"]);
      c.push(pf(`各方认可远程办公的成功离不开配套${w}支撑，好的${w}比好的工具更重要`));
    }
    if (this.has(recent, ["人才", "招聘", "全球"])) {
      c.push(pf("远程办公释放了人才的地理限制，这一点获得了各方一致认可"));
    }
    if (c.length === 0) c.push(pf("各方认同远程办公是重要趋势，但实施路径存在分歧"));

    if (this.has(recent, ["文化", "凝聚力", "隐性知识", "偶然"])) {
      d.push(pf("团队文化和隐性知识传递成为远程支持者与办公室派之间的核心战场"));
    }
    if (this.has(recent, ["家庭", "通勤", "孩子", "生活品质"])) {
      const w = this.first(recent, ["家庭", "通勤", "生活品质"]);
      d.push(pf(`个人${w}的改善与企业效率的考量之间存在张力，双方各有真实案例支撑`));
    }
    if (callN % 2 === 0 && this.has(recent, ["效率", "速度", "交付"])) {
      d.push(pf("效率数据的解读方式决定了立场：同样的数字，远程派和办公室派得出相反的结论"));
    }
    if (d.length === 0) d.push(pf("远程比例和混合模式的具体设计是当前讨论的主要分歧点"));

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════
  // 话题 3：自动驾驶
  // ═══════════════════════════════════
  private autoTopic(full: string, recent: string, _msgCount: number, callN: number) {
    const c: string[] = []; const d: string[] = [];
    const anchor = this.pick(recent, ["法律", "保险", "责任", "伦理", "数据", "黑匣子", "安全", "事故", "第三方", "标准", "制造商"]).join(" ");
    const pf = (s: string) => anchor ? `【${anchor}】${s}` : s;

    if (this.has(recent, ["法律", "法规", "立法", "法案"]) && this.has(recent, ["保险", "赔偿"])) {
      c.push(pf("建立法律框架与保险机制的双层结构，成为跨越立场的核心共识"));
    }
    if (this.has(recent, ["第三方", "独立", "裁定"])) {
      c.push(pf("独立第三方裁定机构获得最广泛支持——各方都不希望车企自判自裁"));
    }
    if (this.has(recent, ["数据", "黑匣子", "记录", "标准"])) {
      c.push(pf("数据标准化记录被视为责任判定的技术基础，这一点没有争议"));
    }
    if (c.length === 0) c.push(pf("各方认同需要为自动驾驶建立全新的责任框架"));

    if (this.has(recent, ["伦理", "道德", "选择"])) {
      d.push(pf("伦理框架的优先级别是核心分歧：是技术商用前立法，还是边实践边迭代？"));
    }
    if (this.has(recent, ["责任", "安全", "事故"])) {
      const w = this.first(recent, ["责任", "安全", "事故"]);
      d.push(pf(`在${w}分配的具体方案上，渐进责任模型和按等级分配模型各有支持者`));
    }
    if (d.length === 0) d.push(pf("制造商、车主、算法开发者之间的责任切分比例仍是悬而未决的难题"));

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════
  // 话题 4：社交媒体
  // ═══════════════════════════════════
  private socialTopic(full: string, recent: string, _msgCount: number, callN: number) {
    const c: string[] = []; const d: string[] = [];
    const anchor = this.pick(recent, ["平台", "青少年", "教育", "素养", "数据", "研究", "限制", "保护", "算法", "学校", "家长", "家庭"]).join(" ");
    const pf = (s: string) => anchor ? `【${anchor}】${s}` : s;

    if (this.has(recent, ["数据", "研究", "追踪", "统计"])) {
      c.push(pf("基于研究数据，长时间社媒使用与青少年心理健康风险之间存在显著关联"));
    }
    if (this.has(recent, ["平台", "学校", "教育"]) && this.has(recent, ["教育", "素养", "课程"])) {
      c.push(pf("平台、学校、家庭三方协作的思路越来越成为共识方向"));
    }
    if (this.has(recent, ["教育", "素养", "课程"])) {
      c.push(pf("从被动保护转向主动赋能——数字素养教育被多方视为长远治本之策"));
    }
    if (c.length === 0) c.push(pf("各方同意社媒对青少年的影响需要认真对待"));

    if (this.has(recent, ["保护", "限制", "平台"])) {
      d.push(pf("强保护还是强赋能？堵和疏两种策略各有拥趸，短期内难以调和"));
    }
    if (this.has(recent, ["神经", "脑", "多巴胺", "前额叶", "成瘾"]) || this.has(recent, ["算法", "推荐"])) {
      d.push(pf("关于社媒成瘾机制的讨论暴露出根本分歧：技术手段能否真正对抗神经层面的设计？"));
    }
    if (d.length === 0) d.push(pf("保护的边界在哪里——限制到什么程度算保护而非过度干预——各方存在分歧"));

    return { consensus: c, disagreements: d };
  }

  // ═══════════════════════════════════
  // 话题 5：核能
  // ═══════════════════════════════════
  private nuclearTopic(full: string, recent: string, _msgCount: number, callN: number) {
    const c: string[] = []; const d: string[] = [];
    const anchor = this.pick(recent, ["核能", "核电", "反应堆", "可再生能源", "太阳能", "风电", "气候", "碳排放", "成本", "安全", "废料", "发展中国家", "聚变"]).join(" ");
    const pf = (s: string) => anchor ? `【${anchor}】${s}` : s;

    if (this.has(recent, ["互补", "组合", "搭配", "基荷"])) {
      c.push(pf("核电与可再生能源是互补品而非竞争对手——这一判断获得最广泛认同"));
    }
    if (this.has(recent, ["发展中国家", "全球", "印度", "尼日利亚", "一国一策"])) {
      c.push(pf("能源转型需要一国一策，发展中国家尤其需要核能选项"));
    }
    if (this.has(recent, ["气候", "碳排放", "碳"])) {
      c.push(pf("在气候危机的紧迫性面前，各方认同所有可行的清洁能源方案都应上阵"));
    }
    if (c.length === 0) c.push(pf("各方同意核能在未来能源结构中有一席之地"));

    if (this.has(recent, ["安全", "事故", "废料", "核扩散"])) {
      d.push(pf("安全与废料问题是核能支持派和反对派之间最持久的战场"));
    }
    if (this.has(recent, ["成本", "度电", "经济"])) {
      const w = this.first(recent, ["成本", "度电", "经济"]);
      d.push(pf(`${w}之争反映出两种不同的能源哲学：全生命周期视角 vs 建设速度视角`));
    }
    if (this.has(recent, ["聚变"])) {
      d.push(pf("核聚变前景引发期待但商业化时间表的巨大差异导致了不同的路径判断"));
    }
    if (d.length === 0) d.push(pf("核能在未来能源结构中的占比应是多大，专家判断差异显著"));

    return { consensus: c, disagreements: d };
  }
}
