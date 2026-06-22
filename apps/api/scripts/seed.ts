/**
 * Seed 脚本：向 InMemory 仓库 + SQLite 插入 5 条预设讨论话题与嘉宾阵容
 */
import { getDb } from "../src/infrastructure/persistence/sqlite/sqlite_connection.js";
import type { InMemoryDiscussionRepository } from "../tests/fakes/repositories/in_memory_discussion_repository.js";
import type { InMemoryParticipantRepository } from "../tests/fakes/repositories/in_memory_participant_repository.js";

const PRESET_DISCUSSIONS = [
  {
    id: "seed-001", topic: "AI 是否会取代初级程序员", expertCount: 4,
    host: { name: "林知远", profession: "科技评论主持人", title: "圆桌主持人", stance: "中立串联，推动观点交锋", color: "#7C3AED" },
    experts: [
      { name: "周启明", profession: "AI 工程负责人", title: "技术乐观派", stance: "AI 将创造更多新岗位，初级程序员应转型为 AI 协作者", color: "#2563EB" },
      { name: "陈思远", profession: "计算机教育教授", title: "教育保守派", stance: "编程思维和系统设计能力是 AI 无法替代的核心竞争力", color: "#DC2626" },
      { name: "赵晓琳", profession: "科技公司 HR 总监", title: "用人市场派", stance: "企业未来需要的是能驾驭 AI 工具的高级复合型人才", color: "#059669" },
      { name: "吴明哲", profession: "独立开发者", title: "实践派", stance: "AI 工具大幅提效，但创业成功更需要产品思维和全栈能力", color: "#D97706" },
    ],
  },
  {
    id: "seed-002", topic: "远程办公是否应该成为常态", expertCount: 4,
    host: { name: "沈若兰", profession: "财经主持人", title: "圆桌主持人", stance: "中立引导多方观点碰撞", color: "#7C3AED" },
    experts: [
      { name: "刘建国", profession: "企业管理顾问", title: "效率优先派", stance: "面对面沟通不可替代，远程办公削弱了团队凝聚力", color: "#2563EB" },
      { name: "王雪婷", profession: "远程协作平台产品总监", title: "远程倡导派", stance: "远程办公释放人才地理限制，是企业全球化必经之路", color: "#DC2626" },
      { name: "张维", profession: "劳动法学者", title: "制度派", stance: "核心不在于办公地点，而在于劳动制度和绩效体系设计", color: "#059669" },
      { name: "李芳菲", profession: "跨国企业 HRVP", title: "平衡派", stance: "混合办公模式兼顾效率与灵活性，是当前最优解", color: "#D97706" },
    ],
  },
  {
    id: "seed-003", topic: "自动驾驶事故责任应由谁承担", expertCount: 5,
    host: { name: "许文斌", profession: "法律评论员", title: "圆桌主持人", stance: "聚焦法律与伦理的核心冲突", color: "#7C3AED" },
    experts: [
      { name: "黄志远", profession: "自动驾驶算法专家", title: "技术派", stance: "数据证明 L4 级自动驾驶事故率已远低于人类驾驶", color: "#2563EB" },
      { name: "何雅文", profession: "交通法教授", title: "立法派", stance: "必须出台专门法规明确制造商、车主、算法三方法律责任", color: "#DC2626" },
      { name: "马国强", profession: "保险精算师", title: "风险定价派", stance: "责任归属应由精算数据和风险评估模型量化决定", color: "#059669" },
      { name: "孙悦然", profession: "科技伦理学者", title: "伦理派", stance: "算法决策的伦理框架必须在技术大规模商用前建立", color: "#D97706" },
      { name: "郑晓东", profession: "新能源汽车 CTO", title: "产业派", stance: "行业自律和渐进式迭代比激进立法更有利于技术创新", color: "#DB2777" },
    ],
  },
  {
    id: "seed-004", topic: "社交媒体对青少年心理健康的影响", expertCount: 3,
    host: { name: "苏婉清", profession: "社会观察主持人", title: "圆桌主持人", stance: "以科学证据为导向", color: "#7C3AED" },
    experts: [
      { name: "陈建华", profession: "发展心理学教授", title: "警示派", stance: "大量研究证实过度使用社交媒体与青少年焦虑抑郁显著相关", color: "#2563EB" },
      { name: "林小曼", profession: "社交媒体产品总监", title: "改良派", stance: "平台正通过算法优化减少负面内容，但需要家长配合", color: "#DC2626" },
      { name: "郭思琪", profession: "青少年数字教育 NGO 创始人", title: "教育派", stance: "堵不如疏，培养青少年数字素养和批判性思维才是根本", color: "#059669" },
    ],
  },
  {
    id: "seed-005", topic: "核能是人类未来能源的终极答案吗", expertCount: 4,
    host: { name: "方浩然", profession: "科学栏目主持人", title: "圆桌主持人", stance: "以数据和科学事实为依据", color: "#7C3AED" },
    experts: [
      { name: "秦天宇", profession: "核工程研究员", title: "核能倡导派", stance: "第四代反应堆和核聚变技术将彻底解决安全与废料问题", color: "#2563EB" },
      { name: "林芳", profession: "可再生能源政策顾问", title: "绿色派", stance: "太阳能和风能的度电成本已低于核电，且零废料风险", color: "#DC2626" },
      { name: "王大明", profession: "环境经济学家", title: "成本分析派", stance: "应建立全生命周期模型对比各种能源的真实环境与经济成本", color: "#059669" },
      { name: "Shelly Chen", profession: "国际能源署高级分析师", title: "全球派", stance: "发展中国家的工业化能源需求决定了核能不可替代", color: "#D97706" },
    ],
  },
];

/** 向 SQLite 写入预设数据（持久化） */
export function seedSqlite(): void {
  const db = getDb();

  // 清理所有非 seed 数据（集成测试残留 + 用户创建的旧讨论）
  const nonSeedIds = (db.prepare("SELECT id FROM discussions WHERE id NOT LIKE 'seed-%'").all() as { id: string }[]).map(r => r.id);
  if (nonSeedIds.length > 0) {
    for (const id of nonSeedIds) {
      db.prepare("DELETE FROM messages WHERE discussion_id = ?").run(id);
      db.prepare("DELETE FROM discussion_events WHERE discussion_id = ?").run(id);
      db.prepare("DELETE FROM discussion_insights WHERE discussion_id = ?").run(id);
      db.prepare("DELETE FROM participants WHERE discussion_id = ?").run(id);
      db.prepare("DELETE FROM discussions WHERE id = ?").run(id);
    }
    console.log(`🧹 已清理 ${nonSeedIds.length} 条非 DEMO 讨论`);
  }

  // 重置所有 seed 讨论为初始状态
  for (const disc of PRESET_DISCUSSIONS) {
    db.prepare("DELETE FROM messages WHERE discussion_id = ?").run(disc.id);
    db.prepare("DELETE FROM discussion_events WHERE discussion_id = ?").run(disc.id);
    db.prepare("DELETE FROM discussion_insights WHERE discussion_id = ?").run(disc.id);
    db.prepare("DELETE FROM participants WHERE discussion_id = ?").run(disc.id);
  }
  db.prepare("DELETE FROM discussions WHERE id LIKE 'seed-%'").run();
  console.log("🧹 已重置所有 DEMO 讨论");

  console.log("🌱 正在向 SQLite 写入预设数据...");
  const now = new Date().toISOString();
  for (const disc of PRESET_DISCUSSIONS) {
    db.prepare(`INSERT OR IGNORE INTO discussions (id, topic, expert_count, status, phase, message_count, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)`).run(disc.id, disc.topic, disc.expertCount, "preparing", null, 0, now, now);
    db.prepare(`INSERT OR IGNORE INTO participants (id, discussion_id, role, name, profession, title, stance, color, status, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(`${disc.id}-host`, disc.id, "host", disc.host.name, disc.host.profession, disc.host.title, disc.host.stance, disc.host.color, "idle", 0, now);
    disc.experts.forEach((ex, i) => { db.prepare(`INSERT OR IGNORE INTO participants (id, discussion_id, role, name, profession, title, stance, color, status, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(`${disc.id}-exp-${i + 1}`, disc.id, "expert", ex.name, ex.profession, ex.title, ex.stance, ex.color, "idle", i + 1, now); });
  }
  console.log(`✅ SQLite 已写入 ${PRESET_DISCUSSIONS.length} 条预设讨论`);
}

/** 向 InMemory 仓库预加载预设数据（服务器运行时使用） */
export async function preloadIntoMemory(discRepo: InMemoryDiscussionRepository, partRepo: InMemoryParticipantRepository): Promise<void> {
  const { DiscussionSession } = await import("../src/domain/discussion/entities/discussion_session.js");
  const { Participant } = await import("../src/domain/discussion/entities/participant.js");
  const { FixedClock } = await import("../tests/fakes/fixed_clock.js");
  const clock = new FixedClock(new Date());

  for (const disc of PRESET_DISCUSSIONS) {
    // 创建 DiscussionSession 实体（含 .start() / .incrementMessageCount() 等方法）
    const ds = DiscussionSession.create({ topic: disc.topic, expertCount: disc.expertCount, clock, idGen: { next: () => disc.id } });
    await discRepo.save(ds);
    // 创建 Host + Expert Participant 实体（含 .markPreparing() / .markSpeaking() 等方法）
    const host = Participant.createHost({ discussionId: disc.id, name: disc.host.name, profession: disc.host.profession, title: disc.host.title, stance: disc.host.stance, color: disc.host.color, sortOrder: 0, clock, idGen: { next: () => `${disc.id}-host` } });
    await partRepo.save(host);
    for (const [i, ex] of disc.experts.entries()) {
      const expert = Participant.createExpert({ discussionId: disc.id, name: ex.name, profession: ex.profession, title: ex.title, stance: ex.stance, color: ex.color, sortOrder: i + 1, clock, idGen: { next: () => `${disc.id}-exp-${i + 1}` } });
      await partRepo.save(expert);
    }
  }
  console.log(`💾 InMemory 已预加载 ${PRESET_DISCUSSIONS.length} 条预设讨论（含实体方法）`);
}
