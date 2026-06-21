# PROMPT_LOG.md — AI 辅助开发 Prompt 记录

> 本文档记录 AI Panel Studio 项目中关键 AI Prompt 及审查修正，体现 SDD（Spec-Driven Development）工程过程。

---

## 1. 生成 SPEC 的核心 Prompt

**用途**：生成 `docs/SPEC.md` — 功能规格文档

**核心 Prompt 要点**：
- 定义 AI 圆桌讨论演播厅的功能范围
- 明确 V1 必做与不做边界
- 规定状态流转（preparing → running → ended）
- 定义 API 接口契约
- 规定专家发言规则（不机械轮流、不展示内部推理）
- 要求中文 UI 和响应式布局

**人工修正**：
- 专家人数明确默认 4 人
- 添加 "重新生成阵容" 为 V1 不做功能
- 明确 API Key 安全要求
- 补充多讨论隔离要求

---

## 2. 生成 DOMAIN_MODEL 的核心 Prompt

**用途**：生成 `docs/DOMAIN_MODEL.md` — 领域模型

**核心 Prompt 要点**：
- 基于 SPEC 拆解领域实体和值对象
- 定义 Clean Architecture 分层（domain/application/infrastructure/interfaces）
- 规定 Port/Adapter 模式隔离外部依赖
- 列出所有 Repository 接口和领域服务
- 定义依赖方向规则

**人工修正**：
- 补充 DiscussionPhase 枚举（opening/exploration/debate/synthesis/closing/ended）
- 明确 Orchestrator 不属于 Domain 层，属于 Application 层
- 添加所有值对象的业务约束规则

---

## 3. 生成 TEST_PLAN 的核心 Prompt

**用途**：生成 `docs/TEST_PLAN.md` — 测试计划

**核心 Prompt 要点**：
- 定义测试分层（unit/integration/e2e/contract/security）
- 列出每个测试用例的编号、输入、预期输出
- 规定 Mock/Fake 策略（不访问真实 Deepseek、网络、数据库）
- 定义测试数据隔离要求

**人工修正**：
- 补充安全扫描测试用例
- 添加多讨论隔离测试
- 明确 contract 测试的边界

---

## 4. 生成 AGENTS.md 的核心 Prompt

**用途**：生成 `AGENTS.md` — AI 编码执行规范

**核心 Prompt 要点**：
- 定义 AI 编码工具必须遵守的规则
- 严格禁止事项（不发明需求、不暴露 API Key、不跳过测试）
- 规定每任务标准执行流程
- 定义分层依赖规则和领域规则

**人工修正**：
- 添加 `IMPLEMENTATION_PLAN.md` 优先级
- 补充前端规则（不负责 AI 决策）
- 明确测试 Mock/Fake 要求

---

## 5. 生成 IMPLEMENTATION_PLAN 的核心 Prompt

**用途**：生成 `docs/IMPLEMENTATION_PLAN.md` — 34 个 Task 的可执行计划

**核心 Prompt 要点**：
- 将 SPEC + DOMAIN_MODEL + TEST_PLAN 转换为 34 个顺序 Task
- 每个 Task 包含：测试编号、实现要求、通过标准、建议 Commit
- 分 6 个 Phase 执行

---

## 6. 关键开发任务的 AI Prompt

### 6.1 嘉宾阵容生成 Prompt（Task 15）

```
你是 AI Panel Studio 的嘉宾阵容生成器。
用户讨论话题：{topic}
专家人数：{expertCount}
请生成 1 位主持人和 {expertCount} 位专家嘉宾。
要求：
1. 主持人必须中立
2. 专家之间必须有明显不同立场
3. 每位嘉宾包含：name、profession、title、stance、color
4. color 使用十六进制颜色
5. 输出必须是合法 JSON
```

**审查**：模型偶尔输出 Markdown 包裹的 JSON，需添加 `JSON.parse` 前的清洗逻辑。

### 6.2 专家发言生成 Prompt（Task 18）

```
你正在扮演以下专家：
姓名：{name}，职业：{profession}，立场：{stance}
当前话题：{topic}
之前发言者（按顺序）：{previousSpeakers}
你是当前发言者，请结合前面讨论的内容和你的立场发表观点。
只输出发言内容，不要加名字前缀或任何标记。
```

**审查**：
- 第一版专家重复自己的名字 → 在 Prompt 中强调"不要加名字前缀"
- 第一版发言不结合上下文 → 添加 `{previousSpeakers}` 上下文
- 改为脚本式模拟后，使用 `{prev}` `{prev2}` `{prev3}` 占位符引用前几位发言者

### 6.3 主持人总结 Prompt（Task 21）

```
你是本场圆桌主持人。请根据完整 transcript 进行自然语言总结。
要求：语气像主持人收尾，总结共识、分歧和启发。
不要输出 JSON，不要展示隐藏思维链。
```

**审查**：第一版总结过于通用 → 改为 4 个不同模板轮换，引用实际发言人姓名。

### 6.4 共识与分歧提炼 Prompt（Task 19）

```
你是圆桌讨论的观察员。请根据当前 transcript 提炼共识与分歧。
要求：只基于 transcript，每条一句话，输出合法 JSON。
```

**审查**：
- Fake 版本返回通用文本被 grounding 过滤 → 改为关键词匹配 transcript
- 需要确保 InsightGroundingPolicy 的匹配逻辑与 transcript 内容一致

### 6.5 模拟讨论脚本设计 Prompt

**用途**：为 5 个预设话题设计 18-20 行专家对话脚本

**核心 Prompt 要点**：
- 每个话题设计立场不同的专家阵容
- 对话要有起承转合（观点陈述 → 交锋 → 深化 → 收敛）
- 每条发言包含 `{prev}` 引用前一位发言者
- 发言自然口语化，1-2 句

**5 个话题**：
1. AI 是否会取代初级程序员
2. 远程办公是未来趋势还是过渡方案
3. 自动驾驶何时能大规模商用
4. 社交媒体对青少年的影响
5. 核能是否是解决能源危机的关键

---

## 7. AI 输出审查与人工修正记录

### 7.1 架构修正

| 问题 | 修正 |
|---|---|
| Controller 包含 234 行业务逻辑 | 提取 dependency module + orchestrator，Controller 减至 64 行 |
| 专家发言出现 `{name}：{content}` 格式 | UI 已显示名称，移除前缀 |
| `setContext()` 在 `previousSpeakerInfos.push()` 之前调用 | 调整顺序，避免首次调用上下文为空 |
| 专家发言重复引用自己 | 添加 `usedGlobal` 全局去重 |

### 7.2 实时性修正

| 问题 | 修正 |
|---|---|
| 专家状态始终显示"待机" | 添加 SSE `agent_status_update` 推送 |
| 状态变化在 React 中不可见 | `preparing`→`idle` 发生在同一帧 → 添加 500ms/2000ms 延迟 |
| 洞察面板始终显示"暂无" | FakeInsightExtractor 返回通用文本被 grounding 过滤 → 关键词匹配 |

### 7.3 前后端对接修正

| 问题 | 修正 |
|---|---|
| StrictMode 双挂载导致重复数据 | 前端 reducer 添加去重逻辑 |
| participants 数组合并导致状态覆盖 | 使用 `participants_loaded` action 不可变替换 |
| 主持人总结显示位置错误 | 移到 TranscriptPanel 下方，仅在 ended 后显示 |

---

## 8. 总结

本项目通过 74 个 Git 提交，从 SPEC → DOMAIN_MODEL → TEST_PLAN → IMPLEMENTATION_PLAN 开始，经过 34 个 Task 的逐步实现，最终完成了一个功能完整的 AI 圆桌讨论演播厅 MVP。

关键是：
1. **先定契约再写代码**：Schema、API 契约、LLM 输出结构在编码前确定
2. **一次只做一个 Task**：避免 AI 编码失控
3. **严格 TDD**：Red → Green → Refactor → Commit
4. **持续审查**：每个阶段都有 code review，发现问题及时修正
