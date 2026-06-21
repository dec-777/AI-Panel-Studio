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
    const experts = transcript.filter(t => t.speakerRole !== "host");
    const texts = experts.map(t => t.content).join(" ");
    // 讨论阶段：0=早期(0-5条), 1=中期(6-11条), 2=后期(12+条)
    const stage = experts.length <= 5 ? 0 : experts.length <= 11 ? 1 : 2;
    // 变体索引：同阶段不同轮次轮换模板，避免每次都输出相同内容
    const variant = experts.length % 3;
    return this.matchByTopic(texts, stage, variant);
  }

  /**
   * 计分制话题识别：每个话题有一套高度特异的关键词，命中越多得分越高。
   * 避免"AI""安全""事故""数据"等跨话题通用词导致的串台。
   */
  private static readonly TOPIC_SIGNATURES: { method: string; keywords: string[] }[] = [
    { method: "ai", keywords: ["程序员", "编程", "写代码", "编码", "初级程序员", "编程助手", "AI 编程", "代码审查", "开发", "软件工程师"] },
    { method: "remote", keywords: ["远程办公", "远程", "办公室", "通勤", "混合办公", "Zoom", "在家办公", "到岗", "线下集中", "线上办公"] },
    { method: "auto", keywords: ["自动驾驶", "L4", "方向盘", "驾驶", "车企", "制造商", "黑匣子", "保险", "法律", "伦理"] },
    { method: "social", keywords: ["社交媒体", "青少年", "社媒", "数字素养", "媒体素养", "点赞", "滑动", "抑郁", "焦虑", "平台"] },
    { method: "nuclear", keywords: ["核能", "核电", "反应堆", "核聚变", "放射性", "核扩散", "度电", "煤电", "太阳能", "风电"] },
  ];

  /** 主匹配逻辑：按 topic 关键词命中数计分，最高分话题胜出 */
  private matchByTopic(texts: string, stage: number, variant: number): { consensus: string[]; disagreements: string[] } {
    let bestScore = 0;
    let bestMethod = "";

    for (const sig of FakeInsightExtractor.TOPIC_SIGNATURES) {
      let score = 0;
      for (const kw of sig.keywords) {
        if (texts.includes(kw)) score++;
      }
      if (score > bestScore) { bestScore = score; bestMethod = sig.method; }
    }

    if (bestScore >= 2) {
      const fn = (FakeInsightExtractor as any)[`${bestMethod}Topic`] as ((t: string, stage: number, variant: number) => { consensus: string[]; disagreements: string[] }) | undefined;
      if (fn) return fn.call(this, texts, stage, variant);
    }

    return {
      consensus: ["讨论正在展开，各位专家从各自领域提出了初步观点"],
      disagreements: ["目前各方观点尚未形成明确对立，讨论仍在探索阶段"],
    };
  }

  // ═══════════════════════════════════
  // 话题 1：AI 取代程序员
  // ═══════════════════════════════════
  private aiTopic(t: string, stage: number, variant: number) {
    const v = variant;
    const hasReplace = t.includes("取代") || t.includes("替代");
    const hasEfficiency = t.includes("效率") || t.includes("交付") || t.includes("生产力") || t.includes("加速器");
    const hasEducation = t.includes("教育") || t.includes("学习") || t.includes("培养") || t.includes("技能树") || t.includes("课程");
    const hasOptimism = t.includes("机会") || t.includes("创造") || t.includes("增长") || t.includes("扩招") || t.includes("正和");
    const hasConcern = t.includes("担心") || t.includes("风险") || t.includes("挑战") || t.includes("阵痛") || t.includes("掉队") || t.includes("痛苦");
    const hasCollaboration = t.includes("协作") || t.includes("审查") || t.includes("提问") || t.includes("AI 协作");

    const c = ([
      // stage 0 早期：各方初步表态，建立基本共识
      [
        hasReplace && hasEfficiency ? "【AI 取代 效率 交付】讨论伊始，各方迅速达成初步共识：AI 对程序员岗位的影响是真实的，讨论焦点已从是否影响转向如何应对" : "",
        hasEfficiency ? "【AI 效率 交付】多位专家从各自的实践出发，一致认为 AI 工具已经显著改变了日常开发流程和交付节奏" : "",
      ],
      // stage 1 中期：深入探讨，出现更具体的共识
      [
        hasCollaboration ? "【AI 协作 提问 审查】随着讨论深入，专家们逐渐聚焦到同一个方向：人机协作能力正在成为程序员的核心竞争力" : "",
        hasReplace && hasEfficiency ? "【AI 取代 效率 市场】经过几轮观点碰撞，各方认可效率提升和岗位转型是同一枚硬币的两面，市场已在自我调节" : "",
        hasEfficiency && hasCollaboration ? "【AI 效率 协作 工具】越来越多的声音支持一个判断：善用 AI 的工程师正在定义这个职业的下一个十年" : "",
      ],
      // stage 2 后期：收敛，形成成熟判断
      [
        hasCollaboration ? "【AI 协作 程序员 未来】讨论接近尾声时一个清晰共识浮现：不会用 AI 的程序员才会被取代，会用 AI 的程序员将获得前所未有的杠杆" : "",
        hasReplace && hasOptimism ? "【AI 取代 机会 创造】纵观全场讨论，技术乐观派和实践派趋于认同：AI 消灭旧岗位的速度远低于创造新机会的速度" : "",
      ],
    ][stage] as string[]) ?? [];

    const d = ([
      // stage 0 早期：初次分歧
      [
        hasOptimism && hasConcern ? "【AI 机会 担心 风险】开场阶段就出现了明显阵营：乐观者看到效率革命，谨慎者则提醒大家关注转型过程中的代价" : "",
        !hasOptimism || !hasConcern ? (v === 0 ? "【AI 取代 工具 替代者】目前发言集中在 AI 是工具还是替代者的根本定性上，各方出发点不同导致判断迥异" : "【AI 岗位 需求 定义】专家们对于初级程序员未来五年的需求量判断差异较大，核心在于对岗位定义的不同理解") : "",
      ],
      // stage 1 中期：分歧深化，展现多维度
      [
        hasEducation ? (v === 0 ? "【AI 教育 学习 培养】应对路径上出现了不同路线：一派力推教育体系改革，另一派则认为企业端用人标准转变更为紧迫" : "【AI 教育 技能 课程】围绕编程教育的未来，有人主张从学校阶段培养 AI 协作思维，有人更看重在职培训和自我迭代") : "",
        hasOptimism && hasConcern ? (v === 0 ? "【AI 机会 风险 阵痛】乐观派和谨慎派的交锋更加具体：焦点从抽象影响转向了不同行业和规模企业的差异性命运" : "【AI 机会 增长 挑战】随着数据和个人案例的引入，正反双方的论据都在变得更扎实，但也让中间立场变得更加困难") : "",
        "【AI 取代 定义 编程】关于编程的本质定义之争成为新的分歧焦点：编写指令还是描述需求？这决定了 AI 是工具还是替代者",
      ],
      // stage 2 后期：残余分歧，趋于综合
      [
        hasConcern ? (v === 0 ? "【AI 风险 掉队 过渡期】在广泛共识之下仍有坚持的声音：技术乐观不能掩盖过渡期阵痛，社会安全网和教育改革的速度才是决定性变量" : "【AI 痛苦 适应 转型】接近尾声时分歧并未完全消弭：关于转型速度和社会成本的预判仍然存在不可调和的观点差异") : "",
        hasEducation ? "【AI 教育 体系 标准】即便是认同大方向的专家们，在实施路径时间表上依然各有主张：激进派呼吁立即行动，渐进派强调摸着石头过河" : "",
        "【AI 工具 替代者 未来】各方立场虽有所靠拢，但在时间维度和波及面上依然存在真实的预判鸿沟",
      ],
    ][stage] as string[]) ?? [];

    return {
      consensus: c.filter(Boolean),
      disagreements: d.filter(Boolean),
    };
  }

  // ═══════════════════════════════════
  // 话题 2：远程办公
  // ═══════════════════════════════════
  private remoteTopic(t: string, stage: number, _variant: number) {
    const hasHybrid = t.includes("混合") || t.includes("平衡");
    const hasSystem = t.includes("制度") || t.includes("章程") || t.includes("规范") || t.includes("OKR");
    const hasTalent = t.includes("人才") || t.includes("招聘") || t.includes("全球");
    const hasCulture = t.includes("文化") || t.includes("凝聚力") || t.includes("隐性知识") || t.includes("偶然");
    const hasEff = t.includes("速度") || t.includes("滞后") || t.includes("交付快");
    const hasLife = t.includes("家庭") || t.includes("孩子") || t.includes("生活品质") || t.includes("通勤");

    const c = ([
      [ hasHybrid ? "【远程 混合 办公室】开场不久各方就快速达成共识：全远程和全办公室都不是最优解，混合模式才是探索方向" : "", hasTalent ? "【远程 人才 招聘 全球】大家一致认可远程办公打破了地理限制，让人才获取从城市级扩展到全球级" : "" ],
      [ hasSystem ? "【远程 制度 OKR 沟通】经过几轮讨论，制度建设的重要性浮出水面：好的远程不是自由放任，而是需要更清晰的目标和规范" : "", hasHybrid ? "【远程 混合 办公室 模式】各方进一步认同混合办公需要分层设计：不同岗位和职能适配不同的远程比例" : "" ],
      [ hasSystem && hasTalent ? "【远程 制度 人才 全球】收尾阶段的共识更加务实：远程办公的未来属于那些建立了系统化远程管理能力的组织" : "", hasHybrid ? "【远程 混合 办公室 趋势】长远来看远程办公已不可逆，但它不会消灭办公室，而是重新定义办公室的功能和意义" : "" ],
    ][stage] as string[]) ?? [];

    const d = ([
      [ hasCulture && hasEff ? "【远程 文化 速度 隐性知识】初次交锋就暴露了核心分歧：效率数据派和团队文化派的论据各有说服力" : "", "【远程 办公室 效率】远程派和办公室派在效率衡量标准上存在根本差异：代码行数和交付速度可以量化，但创新和默契难以测量" ],
      [ hasLife ? "【远程 家庭 通勤 文化】随着讨论深入，生活品质和企业文化这两个维度之间的张力变得更加明显——两者都有真实的数据支持" : "", hasCulture && hasEff ? "【远程 文化 隐性知识 交付】办公室派的隐性知识论和远程派的数据效率论持续交锋，尚未出现明显的共识收敛" : "" ],
      [ hasCulture ? "【远程 文化 凝聚力 创新】即便是认同远程大方向的专家也承认：偶然交流和团队凝聚力的损失是远程模式尚未攻克的最后堡垒" : "", hasLife ? "【远程 家庭 生活 平衡】在个人福祉和企业效益之间如何找到平衡点，各方给出了不同权重，这反映的是价值观差异" : "" ],
    ][stage] as string[]) ?? [];

    return { consensus: c.filter(Boolean), disagreements: d.filter(Boolean) };
  }

  // ═══════════════════════════════════
  // 话题 3：自动驾驶
  // ═══════════════════════════════════
  private autoTopic(t: string, stage: number, _variant: number) {
    const hasLaw = t.includes("法律") || t.includes("法规") || t.includes("立法") || t.includes("法案");
    const hasIns = t.includes("保险") || t.includes("保费") || t.includes("赔偿");
    const hasEthics = t.includes("伦理") || t.includes("道德") || t.includes("选择");
    const hasData = t.includes("黑匣子") || t.includes("数据") || t.includes("记录") || t.includes("标准");
    const has3rd = t.includes("第三方") || t.includes("独立") || t.includes("裁定");
    const hasSafety = t.includes("安全") || t.includes("事故率") || t.includes("事故");

    const c = ([
      [ hasLaw && hasIns ? "【法律 保险 责任】讨论初期各方就确认了一个基础共识：现有交通法律框架无法直接套用于自动驾驶，需要全新的责任分配模型" : "", hasSafety ? "【安全 事故 数据】技术派和法律派在这一点上看法一致：自动驾驶的安全性数据已经构成了讨论的客观基础" : "" ],
      [ has3rd ? "【第三方 独立 裁定】随着讨论推进，建立独立第三方裁定机构的想法获得了跨越立场的支持——大家都不希望车企同时是运动员和裁判员" : "", hasData ? "【数据 黑匣子 标准】数据标准化记录成为广泛接受的技术前提，各方认同黑匣子是定责的基础设施" : "" ],
      [ hasLaw && has3rd ? "【法律 第三方 标准 国际】接近尾声时一个体系化的共识浮现：法律责任框架加第三方裁定加国际统一标准，三管齐下" : "", hasIns ? "【保险 责任 赔偿 数据】精算驱动的双层保险方案得到了最多支持：用数据说话，让风险定价代替主观归责" : "" ],
    ][stage] as string[]) ?? [];

    const d = ([
      [ hasEthics && hasLaw ? "【伦理 法律 监管】开场就出现了原则性分歧：伦理框架应先于技术商用建立，还是通过沙盒监管在实践中迭代" : "", "【责任 制造商 车主 算法】在制造商车主和算法开发者之间的责任如何切分，专家们从各自领域给出了不同的分配方案" ],
      [ hasSafety ? "【事故 责任 安全 等级】随着具体案例被引入，在自动驾驶等级与责任比例的关系上出现了更多微妙的立场差异" : "", hasEthics ? "【伦理 算法 选择 文化】算法伦理决策的跨文化差异成为新的争论焦点：统一的全球标准是否可能？还是必须尊重地区性的伦理偏好" : "" ],
      [ hasEthics ? "【伦理 优先 共识 国际】接近尾声时各方仍然各执一词：伦理框架的优先级别和时间表是全场最难弥合的分歧" : "", hasSafety ? "【事故 归责 渐进 比例】在渐进责任模型和按等级分配这两种方案之间，形成了稳定的两派，短期内难以统一" : "" ],
    ][stage] as string[]) ?? [];

    return { consensus: c.filter(Boolean), disagreements: d.filter(Boolean) };
  }

  // ═══════════════════════════════════
  // 话题 4：社交媒体
  // ═══════════════════════════════════
  private socialTopic(t: string, stage: number, _variant: number) {
    const hasData = t.includes("数据") || t.includes("研究") || t.includes("追踪") || t.includes("统计");
    const hasPlatform = t.includes("平台") || t.includes("限制") || t.includes("青少年模式") || t.includes("算法透明");
    const hasEdu = t.includes("教育") || t.includes("素养") || t.includes("课程") || t.includes("学校");
    const hasFamily = t.includes("家长") || t.includes("家庭");
    const hasBrain = t.includes("脑") || t.includes("神经") || t.includes("多巴胺") || t.includes("前额叶");

    const c = ([
      [ hasData ? "【数据 研究 青少年 心理健康】讨论一开始就有数据支撑的共识：长时间社媒使用与青少年心理健康风险之间的关联不容忽视" : "", hasPlatform ? "【平台 限制 青少年】各方认可平台侧的保护措施是必要的第一道防线，尽管对其力度和方式存在不同看法" : "" ],
      [ hasPlatform && hasEdu ? "【平台 学校 教育 素养】随着讨论深入，平台、学校、家庭三方协作的思路逐渐获得了多数专家的认同" : "", hasEdu ? "【教育 素养 数字 课程】大家越来越倾向于一个判断：培养数字免疫力比建立数字防火墙更重要，也更可持续" : "" ],
      [ hasEdu && hasFamily ? "【教育 家长 家庭 学校】收尾阶段的共识更有建设性：从被动保护到主动赋能，需要学校教育和家庭教育的同步升级" : "", hasPlatform ? "【平台 算法透明 青少年】平台方承诺的算法透明和默认保护被普遍视为立即可行的最小共识，各方呼吁尽快落地" : "" ],
    ][stage] as string[]) ?? [];

    const d = ([
      [ hasPlatform && hasEdu ? "【平台 保护 教育 素养】首轮观点交锋就暴露了策略分歧：堵还是疏？强保护还是强赋能？两种哲学在拉锯" : "", hasBrain ? "【神经 机制 成瘾 算法】神经科学家带来了更深层的担忧：社媒的成瘾机制可能比我们想象的更难通过技术手段消解" : "" ],
      [ hasBrain ? "【算法 神经 推荐 机制】成瘾机制和推荐算法的讨论越来越激烈：技术改良派认为工程手段可以解决问题，科学派则对神经层面的可逆性持怀疑态度" : "", hasPlatform && hasEdu ? "【平台 保护 教育 赋能】保护措施和赋能教育孰先孰后的问题持续发酵：有人担心过度强调后者会拖延保护措施的落地" : "" ],
      [ hasFamily ? "【家长 教育 平台 家庭】即便是认同大方向的专家们在执行层面也有分歧：家长数字素养的提升速度可能跟不上社媒技术的进化速度" : "", hasPlatform ? "【平台 保护 限制 边界】保护的边界问题贯穿全场：过度限制可能剥夺青少年的数字权利，过度放任则在伤害脆弱的大脑" : "" ],
    ][stage] as string[]) ?? [];

    return { consensus: c.filter(Boolean), disagreements: d.filter(Boolean) };
  }

  // ═══════════════════════════════════
  // 话题 5：核能
  // ═══════════════════════════════════
  private nuclearTopic(t: string, stage: number, _variant: number) {
    const hasComplement = t.includes("互补") || t.includes("组合") || t.includes("搭配") || t.includes("基荷");
    const hasGlobal = t.includes("发展中国家") || t.includes("印度") || t.includes("尼日利亚") || t.includes("全球") || t.includes("一国一策");
    const hasCost = t.includes("成本") || t.includes("度电") || t.includes("经济");
    const hasSafety = t.includes("安全") || t.includes("事故") || t.includes("废料") || t.includes("核扩散");
    const hasRenew = t.includes("太阳能") || t.includes("风电") || t.includes("光伏") || t.includes("可再生能源") || t.includes("储能");
    const hasFusion = t.includes("聚变");
    const hasClimate = t.includes("气候") || t.includes("碳排放") || t.includes("碳");

    const c = ([
      [ hasComplement ? "【核能 核电 可再生能源 互补】开场不久就明确了核心共识：核电和可再生能源不是二选一，而是需要协同配合的互补方案" : "", hasClimate ? "【气候 碳排放 能源 清洁】各方在最高目标上高度一致：应对气候危机需要所有可行的清洁能源技术全部到位" : "" ],
      [ hasGlobal ? "【发展中国家 能源 核能 全球】讨论深入后大家更加认同：能源转型没有普适方案，发展中国家的电力需求现实决定了核能是其重要选项" : "", hasCost ? "【成本 经济 度电 全生命周期】越来越多人认可全生命周期成本核算比简单的度电成本对比更能反映真实的经济性" : "" ],
      [ hasGlobal && hasComplement ? "【核能 可再生能源 全球 组合】接近尾声时各方趋于认同一个多元化的全球能源图景：不同国家根据资源禀赋在核能和可再生能源之间找到适合自己的比例" : "", hasClimate ? "【气候 碳排放 清洁 能源 未来】面对气候危机的紧迫性，技术中立、结果导向的能源政策得到了最广泛的支持" : "" ],
    ][stage] as string[]) ?? [];

    const d = ([
      [ hasSafety && hasRenew ? "【核能 安全 废料 可再生能源】首次交锋中安全和废料问题是绕不开的核心分歧：技术乐观派和生态谨慎派的立场差距很大" : "", hasCost && hasRenew ? "【成本 经济 核电 可再生能源】经济性之争也迅速浮出水面：核电的先期投入和可再生能源的间歇性是两种不同的昂贵" : "" ],
      [ hasSafety ? "【核能 安全 核扩散 治理】随着讨论推进，核扩散风险和治理能力的问题变得更加突出：核电不是纯技术问题，更是制度能力问题" : "", hasFusion ? "【核聚变 能源 未来 远景】核聚变前景的讨论开始升温：聚变派认为远景值得今天的投入，现实派坚持解决眼下问题更重要" : "" ],
      [ hasSafety && hasRenew ? "【核能 安全 可再生能源 废料】即使到了尾声，关于核废料长期管理的安全性仍然是整个讨论中最难绕开的石头，双方都没有让步" : "", hasFusion ? "【核聚变 时间线 商业化】在核聚变商业化时间表上各方的预期差了至少二十年，这个时间差决定了他们对今天能源路径的不同判断" : "" ],
    ][stage] as string[]) ?? [];

    return { consensus: c.filter(Boolean), disagreements: d.filter(Boolean) };
  }
}
