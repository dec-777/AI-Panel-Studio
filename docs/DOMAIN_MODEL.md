# DOMAIN_MODEL.md

# AI 圆桌讨论 Web App MVP DDD 领域驱动设计文档

## 文档说明

本文档基于以下两份资料生成：

1. 《项目功能分析实现报告》
2. `docs/SPEC.md`

本文档目标不是解释 DDD 概念，而是把已有需求转化为可落地的领域模型、代码分层、测试边界和后续 AI 编码任务依据。

本文档遵循以下原则：

- 严格依据已有报告与 `SPEC.md`；
- 不脱离需求发明新业务能力；
- 对由需求字段、流程或约束推导出的对象，明确标注“根据需求推断”；
- 优先保证 V1 MVP 简洁、可测、可实现；
- 避免把 AI 调用、数据库、SSE、文件系统等基础设施逻辑塞入领域层；
- 领域层只表达业务规则，应用层负责编排，基础设施层负责外部实现。

---

# 0. 资料一致性与冲突检查

## 0.1 未发现阻断性冲突

对比《项目功能分析实现报告》和 `SPEC.md` 后，未发现会阻断 DDD 设计的核心冲突。两份资料在以下核心闭环上保持一致：

```text
首页
→ 用户输入话题和专家人数
→ 后端调用 Deepseek V4 Pro 生成主持人和专家阵容
→ 前端展示嘉宾卡片
→ 用户确认阵容
→ 进入演播厅
→ 后端 Orchestrator 自动推进讨论
→ 主持人开场
→ 专家基于 transcript 动态发言
→ 每轮更新 transcript、专家状态、共识、分歧
→ 达到结束条件
→ 主持人自然语言总结
```

## 0.2 需要标注为“建议 / 非 V1”的内容

以下内容在 `SPEC.md` 中被标注为建议字段或非 V1 内容，DDD 设计中不会把它们当作强确定业务需求：

| 编号 | 内容 | 处理方式 |
|---|---|---|
| C-001 | `maxMessages` 默认约 12 条左右 | 作为配置项，不写死在领域模型中 |
| C-002 | `allowManualEnd` | 作为 DiscussionSession 的配置型字段，V1 可默认开启 |
| C-003 | Message.action 字段 | 作为内部辅助字段，不展示给用户 |
| C-004 | InsightItem.relatedMessageIds | 作为可追踪增强字段，V1 可为空 |
| C-005 | 重新生成阵容 FR-012 | 非 V1 功能，V1 不进入核心领域设计 |
| C-006 | Insight 历史版本化 | 暂不实现，只保存最新快照 |

---

# 1. 领域分析总览

## 1.1 业务领域

本项目属于 **AI 多角色圆桌讨论编排领域**，具体表现为一个本地运行的 **AI 圆桌讨论演播厅 Web App MVP**。

它不是普通聊天机器人，也不是单个用户与单个 AI 的问答工具。它的核心业务是：用户只提供讨论话题和专家人数，系统自动生成主持人与多位专家，并由后端 Orchestrator 推动一场可观察、可持续、可总结的多角色讨论。

## 1.2 核心业务问题

项目要解决的核心业务问题是：

> 如何把“用户输入一个讨论主题”转化为“一场结构化、多角色、多立场、实时推进、可总结、可持久化、可测试的 AI 圆桌讨论”。

具体问题包括：

1. 如何根据主题生成合法的主持人与专家阵容；
2. 如何让用户确认阵容后再开始讨论；
3. 如何让讨论由后端 Orchestrator 推进，而不是前端决定谁发言；
4. 如何避免专家机械轮流发言；
5. 如何在每次发言后实时更新 transcript、专家状态、共识与分歧；
6. 如何在结束时由主持人输出自然语言总结；
7. 如何保证多个 discussion 之间的数据、事件流和 Orchestrator 上下文隔离；
8. 如何用 Schema 约束 AI 输出，降低模型幻觉和解析失败风险；
9. 如何让上述能力可以被单元测试、集成测试和 E2E 测试验证。

## 1.3 核心领域能力

核心领域能力是直接决定“圆桌讨论是否成立”的能力：

| 能力 | 说明 | 对应需求 |
|---|---|---|
| 讨论会话生命周期管理 | 创建、准备、运行、结束、失败 | FR-001、FR-006、FR-011、FR-023、FR-024 |
| 嘉宾阵容生成与校验 | 生成 1 位主持人和指定数量专家，并校验字段完整性 | FR-006、FR-007、FR-008、FR-009 |
| 阵容确认后启动讨论 | participants 完整后才允许从 preparing 进入 running | FR-010、FR-011 |
| 讨论编排与发言调度 | 基于 transcript、phase、participants 动态选择下一位发言者 | FR-015、FR-016、FR-017 |
| 发言内容管理 | 主持人/专家发言必须是自然语言，专家发言 1 到 2 句 | FR-015、FR-016、FR-019 |
| 专家状态管理 | idle / preparing / speaking 的状态变化 | FR-018 |
| 实时共识与分歧提炼 | 每次新发言后更新 consensus / disagreements | FR-020、FR-021、FR-022 |
| 讨论结束与主持人总结 | 自动或手动进入 closing，并生成自然语言总结 | FR-023、FR-024 |
| 多讨论隔离 | 状态、transcript、insights、events、Orchestrator 上下文隔离 | FR-025、FR-026、FR-027 |

## 1.4 支撑能力

支撑能力不直接构成圆桌讨论的核心规则，但服务于核心闭环：

| 能力 | 说明 | 对应需求 |
|---|---|---|
| 首页讨论列表 | 展示 running 讨论，支持加入观察 | FR-001、FR-002 |
| 演播厅布局展示 | 展示讨论主题、专家状态、transcript、共识分歧、结束按钮 | FR-013 |
| 中文 UI | 页面按钮、提示、标题使用中文 | FR-013 |
| 响应式布局 | 核心区域独立滚动，适配不同屏幕 | FR-013 |
| 查询 transcript / insights | 页面恢复和观察已有讨论 | FR-002、FR-019、FR-020 |
| 测试支撑 | 单元测试、E2E 测试 | 项目目标、验收标准 |

## 1.5 基础设施能力

基础设施能力应放在 infrastructure 层，通过接口与领域层隔离：

| 能力 | 说明 | 对应需求 |
|---|---|---|
| Deepseek V4 Pro 调用 | 生成阵容、发言、决策、共识分歧、总结 | FR-006、FR-015、FR-016、FR-020、FR-023 |
| SQLite 持久化 | 保存 discussion、participants、messages、insights、events | FR-018、FR-025 |
| SSE / WebSocket 推送 | 实时推送 message、status、insights、ended 等事件 | FR-014、FR-026 |
| Schema 校验 | 校验 LLM 输出与 API DTO | FR-009、FR-020 |
| 环境变量配置 | API Key 只在后端读取 | FR-028 |
| 日志与异常处理 | 记录模型失败、Schema 失败、SSE 中断等 | 异常场景、非功能需求 |

---

# 2. 通用语言 Ubiquitous Language

| 术语 | 英文建议命名 | 含义 | 来源依据 | 备注 |
|---|---|---|---|---|
| AI 圆桌讨论演播厅 | AI Panel Studio | 本项目整体产品形态，本地运行的 AI 圆桌讨论 Web App | 报告、SPEC | 可作为产品名，不建议作为领域类名 |
| 讨论会话 | DiscussionSession | 一场独立的 AI 圆桌讨论 | SPEC 核心实体 | 核心聚合根 |
| 讨论话题 | Topic | 用户输入的讨论主题 | FR-003 | 根据需求推断为值对象 |
| 专家人数 | ExpertCount | 用户指定的专家数量，默认 4 | FR-004、FR-005 | V1 正式范围 2-6，范围值应配置化 |
| 讨论状态 | DiscussionStatus | discussion 的生命周期状态 | SPEC 状态流转 | preparing/running/ended/failed |
| 讨论阶段 | DiscussionPhase | running 过程中的讨论阶段 | SPEC 状态流转 | opening/exploration/debate/synthesis/closing/ended |
| 参与者 | Participant | 主持人和专家的统一抽象 | SPEC 核心实体 | 具有业务身份和状态 |
| 主持人 | Host | 负责开场、串联、追问、总结的 AI 角色 | 角色说明、FR-007、FR-015、FR-023 | role = host |
| 专家嘉宾 | Expert | 基于职业、Title、立场参与发言的 AI 角色 | 角色说明、FR-008、FR-016 | role = expert |
| 参与者角色 | ParticipantRole | 区分 host / expert | SPEC Participant | enum |
| 参与者状态 | ParticipantStatus | 参与者当前可公开展示状态 | FR-018 | idle/preparing/speaking |
| 关注点摘要 | FocusSummary | 可展示的公开关注点摘要 | FR-018、报告专家状态小窗 | 不得包含隐藏 chain-of-thought |
| 嘉宾阵容 | Lineup | 1 位主持人和 N 位专家组成的阵容 | FR-006、FR-010 | 根据需求推断的业务概念，可作为 DTO/VO，不一定建实体 |
| 嘉宾阵容生成结果 | LineupGenerationResult | LLM 返回的结构化 host + experts | SPEC 6.6 | LLM 输出契约，不是实体 |
| 生成参与者 | GeneratedParticipant | LLM 生成的尚未入库的嘉宾字段集合 | SPEC 6.6 | 值对象 / DTO |
| Transcript | Transcript | 当前讨论的发言记录序列 | 演播厅、FR-019 | 建议保留英文，中文可称“实时发言记录” |
| 发言消息 | Message | transcript 中一条自然语言发言 | SPEC 核心实体 | 只能表示主持人或专家的自然语言发言 |
| 发言人快照 | SpeakerSnapshot | Message 中冗余保存的 speakerName/title/color | SPEC Message 字段 | 根据需求推断为值对象，保障历史展示稳定 |
| 发言动作 | MessageAction | opening/reply/refute/supplement/synthesis/summary 等 | SPEC 内部辅助字段、OrchestratorDecision.action | 内部字段，不直接展示 |
| 系统编排器 | Orchestrator | 后端负责调度讨论推进的系统内部模块 | 角色说明、FR-017、FR-027 | 不是 transcript 里的发言者 |
| 编排决策 | OrchestratorDecision | 决定 nextSpeakerId、action、shouldEnd 的结构化结果 | SPEC 6.7 | LLM 输出契约 / 值对象 |
| 公开决策原因 | ReasonPublic | 可记录日志或公开状态的简短原因 | SPEC 6.7 | 不得包含隐藏推理 |
| 共识 | Consensus | 从 transcript 中提炼出的共同观点 | FR-020、FR-021 | 必须基于 transcript |
| 分歧 | Disagreement | 从不同立场发言中提炼出的观点冲突 | FR-020、FR-022 | 不得凭空制造冲突 |
| 洞察快照 | DiscussionInsight | 某场讨论当前共识与分歧快照 | SPEC 核心实体 | V1 保存最新快照 |
| 洞察条目 | InsightItem | 一条共识或分歧内容 | SPEC 6.4 | 根据需求推断为值对象 |
| 洞察提炼器 | InsightExtractor | 从 transcript 中提炼共识与分歧的内部 AI 模块 | 角色说明、FR-020 | 应通过 LLM Port 隔离 |
| 洞察提炼结果 | InsightExtractionResult | LLM 输出 consensus / disagreements | SPEC 6.8 | 输出契约，不是实体 |
| 讨论事件 | DiscussionEvent | 推送给前端的讨论事件记录 | SPEC 6.5、FR-014 | 可用于 SSE 与审计 |
| 实时事件流 | EventStream | 按 discussionId 隔离的 SSE/WebSocket 连接 | FR-014、FR-026 | 基础设施能力 |
| 数据隔离 | DiscussionIsolation | 每个 discussion 的数据和事件互不串台 | FR-025、FR-026、FR-027 | 核心业务约束 |
| Schema 校验 | SchemaValidation | 对 AI 输出和 API DTO 进行结构校验 | FR-009、FR-020 | 支撑 AI 工程化 |
| 手动结束 | ManualEnd | 用户点击结束讨论触发 closing 和总结 | FR-024 | V1 必须 |
| 自动结束 | AutoEnd | 达到上限或 Orchestrator 判断信息充分后总结 | FR-023 | maxMessages 建议配置化 |
| API Key | DeepseekApiKey | Deepseek API 密钥 | FR-028 | 只允许后端环境变量读取 |

### 术语歧义处理

| 易混术语 | 歧义 | 推荐处理 |
|---|---|---|
| Host vs Orchestrator | Host 是 AI 角色，会出现在 transcript；Orchestrator 是系统内部调度器，不出现在 transcript | 代码中严格区分 `Participant(role=host)` 和 `DiscussionOrchestrator` |
| DiscussionEvent vs DomainEvent | SPEC 的 DiscussionEvent 偏向前端推送事件；DDD 中 DomainEvent 表示领域事实 | V1 可把 DomainEvent 映射为 DiscussionEvent，但不强制引入复杂事件总线 |
| Transcript vs Message | Transcript 是消息序列，Message 是一条发言 | 不建议为 Transcript 单独建大实体，V1 通过 MessageRepository 查询序列 |
| Insight vs Summary | Insight 是过程中实时更新的共识/分歧；Summary 是结束时主持人自然语言总结 | 分别由 InsightExtractor 和 SummaryGenerator 处理 |
| ReasonPublic vs Chain-of-thought | ReasonPublic 是可公开摘要；chain-of-thought 是隐藏推理 | 严禁保存或展示隐藏推理 |

---

# 3. 限界上下文 Bounded Context

## 3.1 V1 拆分结论

V1 不建议拆成多个独立服务级限界上下文。原因：

1. 项目是本地运行 MVP，业务闭环集中在一场讨论的创建、推进、展示和总结；
2. 核心数据都围绕 `DiscussionSession` 展开；
3. 过早拆分会增加仓储、事件一致性和部署复杂度；
4. 资料明确要求体现工程化，但第一版重点是稳定、可展示、可测试的核心闭环。

因此，V1 推荐采用 **单一核心限界上下文 + 内部分层模块 + 外部依赖隔离端口**。

## 3.2 上下文划分

| 上下文名称 | 职责 | 包含的功能需求编号 | 主要领域对象 | 与其他上下文的关系 | 是否 V1 必须实现 |
|---|---|---|---|---|---|
| Roundtable Discussion Context | 管理 discussion 生命周期、participants、messages、insights、状态流转、讨论结束规则 | FR-001 至 FR-028 中全部核心业务需求 | DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent | 核心上下文，调用 AI Contract Adapter 和 Realtime Event Adapter | 是 |
| AI Contract Adapter Context（支撑上下文） | 封装 Deepseek V4 Pro 调用、Prompt 契约、Schema 校验、LLM 输出转换 | FR-006、FR-007、FR-008、FR-009、FR-015、FR-016、FR-020、FR-023 | LineupGenerationResult、OrchestratorDecision、InsightExtractionResult | 作为外部模型调用的防腐层，不反向依赖领域层实现细节 | 是 |
| Realtime Event Delivery Context（基础设施上下文） | 管理 SSE/WebSocket 连接、按 discussionId 推送事件、断线恢复可选 | FR-014、FR-018、FR-019、FR-020、FR-026 | DiscussionEvent | 接收应用层发布的事件并推送给对应 discussion 客户端 | 是 |
| Persistence Context（基础设施上下文） | SQLite 表结构、Repository 实现、事务管理 | FR-025、数据持久化要求 | discussions、participants、messages、discussion_insights、discussion_events 表 | 实现领域/应用层仓储接口 | 是 |
| Frontend Presentation Context（展示上下文） | 首页、阵容确认页、演播厅、中文 UI、响应式布局 | FR-001、FR-002、FR-010、FR-013、FR-018、FR-019、FR-020、FR-024 | 前端 ViewModel，不定义领域实体 | 通过 API 和 EventStream 读取核心上下文结果 | 是 |

> 说明：上表中的 Adapter / Delivery / Persistence / Presentation 不建议在 V1 作为独立服务拆分，只建议在代码目录和依赖方向上隔离。

---

# 4. 实体 Entity 设计

## Entity：DiscussionSession

* 业务含义：表示一场独立的 AI 圆桌讨论会话，是讨论创建、阵容确认、运行、结束、失败的生命周期主体。
* 唯一标识：`id: string`，全局唯一。
* 核心字段：
  * `id`
  * `topic`
  * `expertCount`
  * `status`
  * `phase`
  * `messageCount`
  * `maxMessages`：建议字段，配置化
  * `allowManualEnd`：建议字段
  * `createdAt`
  * `updatedAt`
  * `errorMessage`
* 生命周期：
  1. 创建后进入 `preparing`；
  2. participants 完整且用户确认后进入 `running`；
  3. running 后按 phase 推进；
  4. 自动或手动结束后进入 `ended`；
  5. 创建、模型调用、编排或总结失败时进入 `failed`。
* 状态变化：
  * `preparing → running`
  * `running → ended`
  * `preparing → failed`
  * `running → failed`
* 关联功能需求：FR-001、FR-002、FR-006、FR-011、FR-023、FR-024、FR-025、FR-027。
* 不变量：
  1. `topic` 必须非空；
  2. `expertCount` 必须为整数，V1 合法范围为 2-6；
  3. `status=running` 时必须已经存在完整 participants；
  4. `status=ended` 后不得继续生成专家发言；
  5. `messageCount` 不得为负数；
  6. running 期间 `phase` 不应为空；
  7. 所有相关 participants、messages、insights、events 必须归属同一个 `discussionId`。
* 不应该承担的职责：
  * 不直接调用 Deepseek API；
  * 不直接读写 SQLite；
  * 不管理 SSE 连接；
  * 不生成自然语言发言；
  * 不保存完整 transcript 内容；
  * 不承担前端展示逻辑。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/entities/discussion_session.ts`

## Entity：Participant

* 业务含义：表示一位参与讨论的 AI 角色，包括主持人和专家。它具有独立身份、展示信息、角色类型和实时状态。
* 唯一标识：`id: string`，全局唯一。
* 核心字段：
  * `id`
  * `discussionId`
  * `role`
  * `name`
  * `profession`
  * `title`
  * `stance`
  * `color`
  * `status`
  * `focusSummary`
  * `sortOrder`
  * `createdAt`
  * `updatedAt`
* 生命周期：
  1. 由嘉宾阵容生成结果创建；
  2. 初始状态为 `idle`；
  3. 被 Orchestrator 选中发言时进入 `preparing`；
  4. 发言展示时进入 `speaking`；
  5. 发言完成后回到 `idle`；
  6. discussion 结束后不再发生状态变化。
* 状态变化：
  * `idle → preparing`
  * `preparing → speaking`
  * `speaking → idle`
* 关联功能需求：FR-006、FR-007、FR-008、FR-010、FR-011、FR-016、FR-018、FR-019。
* 不变量：
  1. `role` 只能是 `host` 或 `expert`；
  2. 每个 discussion 必须有且仅有 1 位 host；
  3. 每个 discussion 必须有 `expertCount` 位 expert；
  4. `name`、`profession`、`title`、`stance`、`color` 必须非空；
  5. `color` 必须是合法十六进制颜色；
  6. `focusSummary` 只能是公开摘要，不得包含隐藏 chain-of-thought；
  7. Participant 不得跨 discussion 复用。
* 不应该承担的职责：
  * 不决定自己什么时候发言；
  * 不直接生成发言内容；
  * 不调用模型；
  * 不直接推送 SSE；
  * 不查询其他专家的历史发言。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/entities/participant.ts`

## Entity：Message

* 业务含义：表示 transcript 中的一条自然语言发言，必须由主持人或专家产生。
* 唯一标识：`id: string`，全局唯一。
* 核心字段：
  * `id`
  * `discussionId`
  * `participantId`
  * `speakerRole`
  * `speakerName`
  * `speakerTitle`
  * `speakerProfession`
  * `color`
  * `content`
  * `action`
  * `createdAt`
* 生命周期：
  1. 由主持人开场、专家发言、主持人串联/总结生成；
  2. 保存后成为 transcript 的不可变记录；
  3. 前端通过 `message_created` 事件追加展示；
  4. 不建议编辑或删除，除非未来增加管理功能。
* 状态变化：无状态流转，创建后不可变。
* 关联功能需求：FR-015、FR-016、FR-019、FR-023、FR-024、FR-025。
* 不变量：
  1. `discussionId` 必须存在；
  2. `participantId` 必须属于同一个 discussion；
  3. `speakerRole` 只能是 `host` 或 `expert`；
  4. `content` 必须为自然语言，不得是 JSON；
  5. 专家发言应控制在 1 到 2 句；
  6. transcript 中不得显示内部调度事件，如“系统选择专家发言”“专家举手”；
  7. Message 中的 speakerName、speakerTitle、color 是历史展示快照，不应随 Participant 后续变化而改变。
* 不应该承担的职责：
  * 不调用 LLM 生成内容；
  * 不判断下一位发言者；
  * 不提炼共识分歧；
  * 不直接发布事件。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/entities/message.ts`

## Entity：DiscussionInsight

* 业务含义：表示某场 discussion 当前最新的实时共识与分歧快照。
* 唯一标识：`id: string`，全局唯一；也可在 V1 中用 `discussionId` 做唯一约束。
* 核心字段：
  * `id`
  * `discussionId`
  * `consensus: InsightItem[]`
  * `disagreements: InsightItem[]`
  * `updatedAt`
* 生命周期：
  1. discussion 创建后可初始化为空快照；
  2. 每次新发言后由 Insight Extractor 生成新的提炼结果；
  3. 校验通过后覆盖当前快照；
  4. discussion 结束后保留最终快照。
* 状态变化：无独立状态枚举，通过 `updatedAt` 和内容变化体现。
* 关联功能需求：FR-020、FR-021、FR-022、FR-025。
* 不变量：
  1. Insight 必须归属一个 discussion；
  2. consensus / disagreements 必须来自当前 discussion 的 transcript；
  3. 不得引入 transcript 之外的新事实；
  4. disagreement 应能对应不同立场的发言；
  5. V1 只保存最新快照，不保存历史版本。
* 不应该承担的职责：
  * 不直接调用 LLM；
  * 不直接查询完整 transcript；
  * 不负责前端展示；
  * 不负责判断讨论是否结束。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/entities/discussion_insight.ts`

## Entity：DiscussionEvent

* 业务含义：表示后端推送给前端的事件记录，可用于 SSE 事件推送、断线恢复和事件审计。
* 唯一标识：`id: string`，全局唯一。
* 核心字段：
  * `id`
  * `discussionId`
  * `type`
  * `payload`
  * `createdAt`
* 生命周期：
  1. 应用服务在 discussion started、participant status changed、message created、insights updated、summary created、discussion ended/error 时创建；
  2. 保存后通过 EventPublisher 推送；
  3. 可选用于断线恢复；
  4. V1 可保存关键事件，避免只依赖内存。
* 状态变化：无状态流转，创建后不可变。
* 关联功能需求：FR-014、FR-018、FR-019、FR-020、FR-023、FR-026。
* 不变量：
  1. 每条事件必须带 `discussionId`；
  2. 事件只能推送给监听同一 discussion 的客户端；
  3. `payload` 必须与事件类型匹配；
  4. error 事件只能推送给对应 discussion 的客户端。
* 不应该承担的职责：
  * 不执行业务判断；
  * 不直接管理 SSE 客户端连接；
  * 不替代 Message 或 Insight 的业务数据。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/entities/discussion_event.ts`

---

# 5. 值对象 Value Object 设计

## Value Object：Topic（根据需求推断）

* 业务含义：用户输入的讨论主题，是生成嘉宾阵容和讨论内容的核心输入。
* 字段组成：
  * `value: string`
* 校验规则：
  * 必须非空；
  * 去除首尾空白后不能为空；
  * 主题过短时可返回校验错误；具体最小长度待确认；
  * 不在领域层做敏感词或内容安全扩展，除非后续需求明确。
* 是否不可变：是。
* 使用场景：创建 discussion、生成 lineup、主持人开场、专家发言、总结。
* 关联功能需求：FR-003、FR-006、FR-015、FR-016、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/topic.ts`

## Value Object：ExpertCount（根据需求推断）

* 业务含义：用户希望参与讨论的专家数量。
* 字段组成：
  * `value: number`
* 校验规则：
  * 必须为整数；
  * 默认值为 4；
  * V1 合法范围为 2 到 6；
  * 最小值、最大值应集中配置，前端和后端共享同一约束；
  * 小于 2 或大于 6 均为领域错误。
* 是否不可变：是。
* 使用场景：创建 discussion、校验 experts.length、展示讨论卡片。
* 关联功能需求：FR-004、FR-005、FR-006、FR-008。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/expert_count.ts`

## Value Object：HexColor（根据需求推断）

* 业务含义：主持人或专家的专属颜色标识，用于前端卡片和 transcript 区分。
* 字段组成：
  * `value: string`
* 校验规则：
  * 必须匹配十六进制颜色格式，如 `#2563EB`；
  * 不负责判断颜色是否美观或是否重复，除非后续需求明确。
* 是否不可变：是。
* 使用场景：Participant、Message speaker snapshot、前端展示。
* 关联功能需求：FR-006、FR-007、FR-008、FR-010、FR-019。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/hex_color.ts`

## Value Object：ParticipantProfile（根据需求推断）

* 业务含义：一位嘉宾的展示身份信息，不含状态和 ID。
* 字段组成：
  * `name`
  * `profession`
  * `title`
  * `stance`
  * `color`
* 校验规则：
  * 所有字段必填；
  * `color` 使用 HexColor 校验；
  * `stance` 必须非空；
  * 不保存模型解释文字。
* 是否不可变：建议不可变；Participant 状态变化不应修改 profile。
* 使用场景：LineupGenerationResult 转 Participant；前端嘉宾卡片；Message speaker snapshot。
* 关联功能需求：FR-006、FR-007、FR-008、FR-010。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/participant_profile.ts`

## Value Object：DiscussionStatus

* 业务含义：讨论会话的生命周期状态。
* 字段组成：
  * `preparing | running | ended | failed`
* 校验规则：
  * 只能取枚举值；
  * 状态迁移必须符合状态模型。
* 是否不可变：单个枚举值不可变；实体可通过行为方法迁移。
* 使用场景：DiscussionSession、列表过滤、状态展示、启动/结束校验。
* 关联功能需求：FR-001、FR-006、FR-011、FR-023、FR-024。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/discussion_status.ts`

## Value Object：DiscussionPhase

* 业务含义：running 讨论内部推进阶段。
* 字段组成：
  * `opening | exploration | debate | synthesis | closing | ended`
* 校验规则：
  * running 后应存在 phase；
  * phase 迁移必须符合状态模型；
  * `ended` phase 应与 `status=ended` 对齐。
* 是否不可变：单个枚举值不可变；实体可通过行为方法迁移。
* 使用场景：Orchestrator 决策、发言生成、结束判断、前端状态展示。
* 关联功能需求：FR-015、FR-016、FR-017、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/discussion_phase.ts`

## Value Object：ParticipantStatus

* 业务含义：参与者当前公开状态。
* 字段组成：
  * `idle | preparing | speaking`
* 校验规则：
  * 只能取枚举值；
  * 只能按 `idle → preparing → speaking → idle` 流转；
  * discussion ended 后不得再进入 preparing/speaking。
* 是否不可变：单个枚举值不可变；Participant 可通过行为迁移。
* 使用场景：专家状态小窗、agent_status_update 事件。
* 关联功能需求：FR-018。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/participant_status.ts`

## Value Object：MessageContent（根据需求推断）

* 业务含义：一条发言的自然语言正文。
* 字段组成：
  * `value: string`
* 校验规则：
  * 必须非空；
  * 不得是 JSON 原文；
  * 不得包含内部调度描述，如“系统选择我发言”；
  * 不得展示隐藏思维链；
  * speakerRole 为 expert 时，建议 1 到 2 句。
* 是否不可变：是。
* 使用场景：Message 创建、主持人开场、专家发言、主持人总结。
* 关联功能需求：FR-015、FR-016、FR-019、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/message_content.ts`

## Value Object：SpeakerSnapshot（根据需求推断）

* 业务含义：Message 创建时对发言人展示信息的快照，保证历史发言展示稳定。
* 字段组成：
  * `speakerRole`
  * `speakerName`
  * `speakerTitle`
  * `speakerProfession`
  * `color`
* 校验规则：
  * 必须来自同一 discussion 的 Participant；
  * role 必须与 Participant.role 一致；
  * color 必须合法。
* 是否不可变：是。
* 使用场景：Message 创建、transcript 展示。
* 关联功能需求：FR-019。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/speaker_snapshot.ts`

## Value Object：FocusSummary（根据需求推断）

* 业务含义：专家状态小窗中展示的公开关注点或公开思考摘要。
* 字段组成：
  * `value: string | null`
* 校验规则：
  * 可以为空；
  * 不得包含隐藏 chain-of-thought；
  * 不得描述内部调度理由为用户可见 transcript 内容；
  * 应控制为简短中文摘要。
* 是否不可变：是；Participant 可替换新的摘要值。
* 使用场景：Participant.status 更新、agent_status_update 事件。
* 关联功能需求：FR-018。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/focus_summary.ts`

## Value Object：InsightItem

* 业务含义：一条共识或分歧内容。
* 字段组成：
  * `id`
  * `content`
  * `relatedMessageIds?: string[]`
* 校验规则：
  * content 必须非空；
  * 内容应控制在一句话；
  * 必须基于 transcript；
  * `relatedMessageIds` 为建议字段，V1 可为空。
* 是否不可变：建议不可变；更新 insight 时整体替换快照。
* 使用场景：DiscussionInsight.consensus、DiscussionInsight.disagreements。
* 关联功能需求：FR-020、FR-021、FR-022。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/insight_item.ts`

## Value Object：GeneratedParticipant

* 业务含义：LLM 生成但尚未持久化为 Participant 的嘉宾信息。
* 字段组成：
  * `name`
  * `profession`
  * `title`
  * `stance`
  * `color`
* 校验规则：
  * 字段完整；
  * color 合法；
  * 不能包含解释文字或 Markdown JSON 包裹。
* 是否不可变：是。
* 使用场景：LineupGenerationResult 校验和转换。
* 关联功能需求：FR-006、FR-007、FR-008、FR-009。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/generated_participant.ts`

## Value Object：LineupGenerationResult

* 业务含义：大模型生成嘉宾阵容时必须返回的结构化结果。
* 字段组成：
  * `host: GeneratedParticipant`
  * `experts: GeneratedParticipant[]`
* 校验规则：
  * host 必须存在；
  * experts 必须存在；
  * experts.length 必须等于 expertCount；
  * 每个 GeneratedParticipant 字段完整；
  * 不允许保存解析失败结果。
* 是否不可变：是。
* 使用场景：创建 discussion 并生成 participants。
* 关联功能需求：FR-006、FR-007、FR-008、FR-009。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/lineup_generation_result.ts`

## Value Object：OrchestratorDecision

* 业务含义：Orchestrator 决定下一位发言者和下一步动作的结构化结果。
* 字段组成：
  * `nextSpeakerId: string | null`
  * `action`
  * `reasonPublic`
  * `shouldEnd`
* 校验规则：
  * `shouldEnd=false` 时 `nextSpeakerId` 必须存在；
  * `action=end_discussion` 或 `host_summary` 时，nextSpeakerId 应为 host；
  * `reasonPublic` 不得包含隐藏 chain-of-thought；
  * 不得直接展示在 transcript。
* 是否不可变：是。
* 使用场景：RunDiscussionTurn 用例、SpeakerSelectionPolicy 校验。
* 关联功能需求：FR-017、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/orchestrator_decision.ts`

## Value Object：InsightExtractionResult

* 业务含义：Insight Extractor 输出的共识与分歧结构。
* 字段组成：
  * `consensus: string[]`
  * `disagreements: string[]`
* 校验规则：
  * 二者都必须是字符串数组；
  * 每条内容应控制在一句话；
  * 必须基于 transcript；
  * 不得输出解释文字。
* 是否不可变：是。
* 使用场景：更新 DiscussionInsight。
* 关联功能需求：FR-020、FR-021、FR-022。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/insight_extraction_result.ts`

## 辅助类型：DiscussionId

* 业务含义：discussion 的唯一标识，用于 Repository 查询、事件路由、Orchestrator 上下文隔离。
* 字段组成：
  * `value: string`
* 校验规则：
  * 必须非空；
  * 只能标识一场 discussion；
  * 不能用 participantId、messageId 等其他 ID 替代。
* 使用场景：所有按 discussionId 隔离的查询、事件发布、SSE 连接、OrchestratorRunner 输入。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/discussion_id.ts`

## 辅助类型：MessageAction

* 业务含义：标识一条 message 对应的公开讨论动作，作为内部辅助字段，不直接展示给用户。
* 建议枚举：
  * `host_opening`
  * `host_bridge`
  * `expert_initial`
  * `expert_supplement`
  * `expert_refute`
  * `host_summary`
* 校验规则：
  * 不得包含隐藏调度原因；
  * 不得直接写入 transcript 正文；
  * 与 speakerRole 必须匹配，例如 `host_summary` 只能由 host 产生。
* 使用场景：Message.action、OrchestratorDecision.action、测试断言。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/message_action.ts`

## 辅助类型：EventPayload

* 业务含义：DiscussionEvent 的类型化 payload，确保 SSE / 审计事件结构稳定。
* 支持事件类型：
  * `discussion_started`
  * `agent_status_update`
  * `message_created`
  * `insights_updated`
  * `discussion_summary`
  * `discussion_ended`
  * `discussion_failed`
  * `error`
* 校验规则：
  * payload 必须与事件 type 匹配；
  * payload 必须包含 discussionId；
  * payload 不得包含 API Key、隐藏推理、内部调度 JSON 或模型原始错误。
* 使用场景：DiscussionEvent、EventPublisherPort、EventStreamServerPort、SSE 契约测试。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/event_payload.ts`

## 辅助类型：EndTrigger

* 业务含义：说明讨论进入 closing / ended 的触发来源。
* 字段组成：
  * `auto | manual | orchestrator`
* 校验规则：
  * `manual` 只能由用户结束接口触发；
  * `auto` 可由 maxMessages 等配置触发；
  * `orchestrator` 只能来自合法 OrchestratorDecision；
  * 不得作为 transcript 内容展示。
* 使用场景：DiscussionEndingPolicy、GenerateSummaryAndEndDiscussionUseCase、EndDiscussionManuallyUseCase。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/value_objects/end_trigger.ts`

## 辅助类型：DiscussionListQuery / DiscussionListResult

* 业务含义：讨论列表查询和返回结果的读模型辅助类型。
* 字段组成：
  * `DiscussionListQuery.status?: DiscussionStatus`
  * `DiscussionListQuery.limit?: number`
  * `DiscussionListQuery.offset?: number`
  * `DiscussionListResult.items`
  * `DiscussionListResult.total`
* 校验规则：
  * 首页主列表不得把 ended 混入 running 主列表；
  * limit / offset 必须有安全默认值；
  * 不承载写入型业务规则。
* 使用场景：ListDiscussionsUseCase、DiscussionSessionRepository.list。
* 推荐代码位置：
  * `apps/api/src/application/discussion/dto/discussion_list_query.ts`

---

# 6. 聚合 Aggregate 设计

## Aggregate：DiscussionSessionAggregate

* 聚合根：`DiscussionSession`
* 包含对象：
  * DiscussionSession
  * Participant 引用集合或必要快照
  * DiscussionInsight 引用
  * Message 计数信息
* 一致性边界：
  * discussion 生命周期状态；
  * status 与 phase 的合法迁移；
  * 启动前 participants 完整性；
  * ended 后不得继续生成专家发言；
  * messageCount 的增量维护；
  * maxMessages / 手动结束规则。
* 聚合内业务规则：
  1. 新建 discussion 初始状态必须是 `preparing`；
  2. 只有 participants 完整时才能 `start()`；
  3. `start()` 后 status 变为 `running`，phase 变为 `opening`；
  4. `requestClosing()` 只能在 running 时触发；
  5. `end()` 后 status 变为 `ended`，phase 变为 `ended`；
  6. `fail(errorMessage)` 可从 preparing/running 进入 failed；
  7. `incrementMessageCount()` 不得让 messageCount 变成负数。
* 外部访问方式：
  * 只能通过 `DiscussionSessionRepository` 读取/保存；
  * 只能通过应用服务调用聚合根方法改变状态。
* 禁止外部直接修改的内容：
  * `status`
  * `phase`
  * `messageCount`
  * `errorMessage`
  * `updatedAt`
* 关联功能需求：FR-001、FR-006、FR-011、FR-023、FR-024、FR-025、FR-027。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/aggregates/discussion_session_aggregate.ts`

### 聚合边界说明

不建议把所有 Message 全部作为 DiscussionSession 聚合内部对象加载，因为一场讨论可能持续产生多条发言，且 transcript 查询是典型读模型需求。V1 中 DiscussionSession 聚合只维护 messageCount 和必要一致性规则，Message 通过 MessageRepository 按 discussionId 查询。

## Aggregate：ParticipantAggregate

* 聚合根：`Participant`
* 包含对象：
  * Participant
  * ParticipantProfile
  * ParticipantStatus
  * FocusSummary
* 一致性边界：
  * 单个参与者的身份信息与状态流转；
  * focusSummary 的公开性约束；
  * status 的合法迁移。
* 聚合内业务规则：
  1. Participant 创建后 status 默认为 `idle`；
  2. 只能从 `idle` 进入 `preparing`；
  3. 只能从 `preparing` 进入 `speaking`；
  4. 只能从 `speaking` 回到 `idle`；
  5. focusSummary 不得包含隐藏推理；
  6. host 与 expert 均可作为 speaker，但专家状态小窗主要展示 expert。
* 外部访问方式：
  * 通过 `ParticipantRepository`；
  * 由 StartDiscussionUseCase 或 RunDiscussionTurnUseCase 修改状态。
* 禁止外部直接修改的内容：
  * `status`
  * `focusSummary`
  * `role`
  * `discussionId`
* 关联功能需求：FR-006、FR-007、FR-008、FR-010、FR-018。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/aggregates/participant_aggregate.ts`

## Aggregate：MessageAggregate

* 聚合根：`Message`
* 包含对象：
  * Message
  * MessageContent
  * SpeakerSnapshot
  * MessageAction
* 一致性边界：
  * 一条发言创建时的合法性；
  * speaker snapshot 与 Participant 的一致性；
  * content 自然语言约束；
  * Message 创建后不可变。
* 聚合内业务规则：
  1. Message 必须属于一个 discussion；
  2. Message 必须属于一个 participant；
  3. Message 只能由 host 或 expert 发出；
  4. 专家发言应控制在 1 到 2 句；
  5. summary 也保存为 host message；
  6. 内部调度事件不得保存为 Message。
* 外部访问方式：
  * 通过 `MessageRepository`；
  * 由应用服务创建后保存；
  * 前端通过 API 或 `message_created` 事件读取。
* 禁止外部直接修改的内容：
  * `content`
  * `speakerSnapshot`
  * `createdAt`
  * `discussionId`
* 关联功能需求：FR-015、FR-016、FR-019、FR-023、FR-024、FR-025。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/aggregates/message_aggregate.ts`

## Aggregate：DiscussionInsightAggregate

* 聚合根：`DiscussionInsight`
* 包含对象：
  * DiscussionInsight
  * InsightItem[]
* 一致性边界：
  * 一个 discussion 当前最新的 consensus / disagreements 快照；
  * 每次更新整体替换当前快照；
  * insight 必须基于 transcript。
* 聚合内业务规则：
  1. 每个 discussion 最多一个当前 insight 快照；
  2. consensus 和 disagreements 均可为空数组；
  3. 每条 insight content 必须非空；
  4. 不允许引入 transcript 之外的新事实；
  5. V1 不保存历史版本。
* 外部访问方式：
  * 通过 `DiscussionInsightRepository`；
  * 由 ExtractInsightsUseCase 更新。
* 禁止外部直接修改的内容：
  * `discussionId`
  * `consensus`
  * `disagreements`
  * `updatedAt`
* 关联功能需求：FR-020、FR-021、FR-022、FR-025。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/aggregates/discussion_insight_aggregate.ts`

## Aggregate：DiscussionEventAggregate

* 聚合根：`DiscussionEvent`
* 包含对象：
  * DiscussionEvent
  * EventPayload
* 一致性边界：
  * 事件归属 discussion；
  * 事件类型与 payload 对齐；
  * 事件创建后不可变。
* 外部访问方式：
  * 通过 `DiscussionEventRepository` 保存；
  * 通过 `EventPublisherPort` 推送。
* 禁止外部直接修改的内容：
  * `discussionId`
  * `type`
  * `payload`
  * `createdAt`
* 关联功能需求：FR-014、FR-018、FR-019、FR-020、FR-023、FR-026。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/aggregates/discussion_event_aggregate.ts`

### 聚合边界说明

DiscussionEvent 更偏向应用事件/集成事件。V1 可以把它作为轻量不可变记录处理，不需要复杂事件溯源架构。

---

# 7. 领域服务 Domain Service 设计

## Domain Service：LineupValidationService

* 职责：校验 LLM 返回的嘉宾阵容是否满足业务规则。
* 输入：
  * `LineupGenerationResult`
  * `ExpertCount`
* 输出：
  * 校验通过的 `GeneratedParticipant[]`
  * 或领域错误 `InvalidLineupError`
* 核心业务规则：
  1. host 必须存在且只能有 1 位；
  2. experts.length 必须等于 expertCount；
  3. 每位嘉宾必须包含 name、profession、title、stance、color；
  4. color 必须是合法十六进制颜色；
  5. 不能接受模型解释文字或 Markdown 包裹 JSON。
* 不应该包含的内容：
  * 不调用 Deepseek API；
  * 不执行 JSON.parse；
  * 不写数据库；
  * 不返回 HTTP 状态码。
* 依赖对象：
  * LineupGenerationResult
  * ExpertCount
  * GeneratedParticipant
  * HexColor
* 关联功能需求：FR-006、FR-007、FR-008、FR-009。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/lineup_validation_service.ts`

## Domain Service：DiscussionStartPolicy

* 职责：判断一个 discussion 是否允许从 preparing 进入 running。
* 输入：
  * `DiscussionSession`
  * `Participant[]`
* 输出：
  * `StartAllowed` 或领域错误
* 核心业务规则：
  1. discussion 必须存在；
  2. status 必须为 `preparing`；
  3. 必须有且仅有 1 位 host；
  4. expert 数量必须等于 discussion.expertCount；
  5. 每个 participant 必须属于同一个 discussion。
* 不应该包含的内容：
  * 不启动后台任务；
  * 不推送事件；
  * 不更新数据库；
  * 不跳转页面。
* 依赖对象：
  * DiscussionSession
  * Participant
  * ExpertCount
* 关联功能需求：FR-011。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/discussion_start_policy.ts`

## Domain Service：SpeakerSelectionPolicy

* 职责：校验和约束 Orchestrator 的下一位发言者决策，避免机械轮流和连续过多发言。
* 输入：
  * `DiscussionSession`
  * `Participant[]`
  * `Message[]`
  * `OrchestratorDecision`
* 输出：
  * 合法决策
  * 或领域错误 / fallback 建议
* 核心业务规则：
  1. running/closing 之外不应继续选择专家发言；
  2. `shouldEnd=false` 时 nextSpeakerId 必须存在；
  3. nextSpeakerId 必须属于当前 discussion；
  4. 同一专家不应连续 3 次发言；
  5. 不应出现严格 Expert1 → Expert2 → Expert3 → Expert4 → Expert1 的固定循环；
  6. action 为 summary/end_discussion 时 nextSpeaker 应为 host。
* 不应该包含的内容：
  * 不调用 LLM；
  * 不保存 Message；
  * 不更新 Participant 状态；
  * 不推送 SSE。
* 依赖对象：
  * OrchestratorDecision
  * DiscussionPhase
  * Message
  * Participant
* 关联功能需求：FR-016、FR-017、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/speaker_selection_policy.ts`

## Domain Service：MessageContentPolicy

* 职责：校验生成的发言内容是否符合 transcript 展示规则。
* 输入：
  * `speakerRole`
  * `action`
  * `content`
* 输出：
  * 合法 MessageContent
  * 或领域错误
* 核心业务规则：
  1. content 必须是自然语言；
  2. content 不得为空；
  3. content 不得是 JSON；
  4. content 不得包含隐藏思维链；
  5. content 不得出现内部调度表达；
  6. expert 发言应为 1 到 2 句；
  7. summary 由 host 产生。
* 不应该包含的内容：
  * 不调用模型；
  * 不处理 Prompt；
  * 不保存数据库；
  * 不做前端富文本渲染。
* 依赖对象：
  * MessageContent
  * ParticipantRole
  * MessageAction
* 关联功能需求：FR-015、FR-016、FR-019、FR-023。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/message_content_policy.ts`

## Domain Service：InsightGroundingPolicy

* 职责：校验共识和分歧是否只基于 transcript，不引入外部信息。
* 输入：
  * `Message[] transcript`
  * `InsightExtractionResult`
* 输出：
  * 合法 InsightItem[]
  * 或领域错误 / 降级为空数组
* 核心业务规则：
  1. consensus 与 disagreements 必须是数组；
  2. 每条 insight 必须非空；
  3. 每条 insight 应控制在一句话；
  4. insight 不得引入 transcript 之外的新事实；
  5. disagreement 应来自观点差异，不得凭空制造冲突。
* 不应该包含的内容：
  * 不调用 LLM；
  * 不查询数据库；
  * 不推送事件；
  * 不做复杂 NLP 事实证明。
* 依赖对象：
  * Message
  * InsightExtractionResult
  * InsightItem
* 关联功能需求：FR-020、FR-021、FR-022。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/insight_grounding_policy.ts`

## Domain Service：DiscussionEndingPolicy

* 职责：判断 discussion 是否应进入 closing 或 ended。
* 输入：
  * `DiscussionSession`
  * `Message[]`
  * `DiscussionInsight`
  * `OrchestratorDecision?`
  * `EndTrigger`：auto/manual/orchestrator
* 输出：
  * `shouldClose: boolean`
  * `reason`
* 核心业务规则：
  1. manual end 只能在 running 时触发；
  2. 自动结束可基于 maxMessages；
  3. Orchestrator 判断信息充分时可结束；
  4. ended 后不得继续生成专家发言；
  5. closing 阶段必须由 host 生成总结。
* 不应该包含的内容：
  * 不生成总结文本；
  * 不保存状态；
  * 不推送事件；
  * 不直接读取配置文件。
* 依赖对象：
  * DiscussionSession
  * DiscussionInsight
  * OrchestratorDecision
  * EndTrigger
* 关联功能需求：FR-023、FR-024。
* 推荐代码位置：
  * `apps/api/src/domain/discussion/services/discussion_ending_policy.ts`

---

# 8. 仓储 Repository 设计

## Repository：DiscussionSessionRepository

* 负责的聚合或实体：DiscussionSessionAggregate。
* 需要提供的方法：
  * `findById(id: DiscussionId): Promise<DiscussionSession | null>`
  * `save(session: DiscussionSession): Promise<void>`
  * `list(query: DiscussionListQuery): Promise<DiscussionListResult>`
  * `updateStatus(id, status, phase?, errorMessage?): Promise<void>`
  * `incrementMessageCount(id): Promise<void>`
* 方法输入：
  * discussionId、status、phase、分页与过滤条件。
* 方法输出：
  * DiscussionSession、列表结果或 void。
* 是否需要分页或查询条件：需要。`GET /api/discussions` 建议支持 status、limit、offset。
* 推荐接口位置：
  * `apps/api/src/domain/discussion/repositories/discussion_session_repository.ts`
* 推荐实现位置：
  * `apps/api/src/infrastructure/persistence/sqlite/sqlite_discussion_session_repository.ts`

## Repository：ParticipantRepository

* 负责的聚合或实体：ParticipantAggregate。
* 需要提供的方法：
  * `findById(id: ParticipantId): Promise<Participant | null>`
  * `findByDiscussionId(discussionId): Promise<Participant[]>`
  * `saveMany(participants: Participant[]): Promise<void>`
  * `save(participant: Participant): Promise<void>`
  * `updateStatus(participantId, status, focusSummary): Promise<void>`
  * `countByRole(discussionId, role): Promise<number>`
* 方法输入：
  * participantId、discussionId、role、status、focusSummary。
* 方法输出：
  * Participant、Participant[]、数量或 void。
* 是否需要分页或查询条件：V1 不需要分页；按 discussionId 查询即可。
* 推荐接口位置：
  * `apps/api/src/domain/discussion/repositories/participant_repository.ts`
* 推荐实现位置：
  * `apps/api/src/infrastructure/persistence/sqlite/sqlite_participant_repository.ts`

## Repository：MessageRepository

* 负责的聚合或实体：MessageAggregate。
* 需要提供的方法：
  * `findById(id: MessageId): Promise<Message | null>`
  * `append(message: Message): Promise<void>`
  * `findByDiscussionId(discussionId, query?: TranscriptQuery): Promise<Message[]>`
  * `countByDiscussionId(discussionId): Promise<number>`
  * `findRecent(discussionId, limit): Promise<Message[]>`
* 方法输入：
  * messageId、discussionId、limit、offset。
* 方法输出：
  * Message、Message[]、数量或 void。
* 是否需要分页或查询条件：需要。transcript 查询建议支持 limit/offset 或 after cursor。
* 推荐接口位置：
  * `apps/api/src/domain/discussion/repositories/message_repository.ts`
* 推荐实现位置：
  * `apps/api/src/infrastructure/persistence/sqlite/sqlite_message_repository.ts`

## Repository：DiscussionInsightRepository

* 负责的聚合或实体：DiscussionInsightAggregate。
* 需要提供的方法：
  * `findByDiscussionId(discussionId): Promise<DiscussionInsight | null>`
  * `save(insight: DiscussionInsight): Promise<void>`
  * `replaceForDiscussion(discussionId, consensus, disagreements): Promise<void>`
* 方法输入：
  * discussionId、InsightItem[]。
* 方法输出：
  * DiscussionInsight 或 void。
* 是否需要分页或查询条件：V1 不需要分页，因为只保存最新快照。
* 推荐接口位置：
  * `apps/api/src/domain/discussion/repositories/discussion_insight_repository.ts`
* 推荐实现位置：
  * `apps/api/src/infrastructure/persistence/sqlite/sqlite_discussion_insight_repository.ts`

## Repository：DiscussionEventRepository

* 负责的聚合或实体：DiscussionEventAggregate。
* 需要提供的方法：
  * `append(event: DiscussionEvent): Promise<void>`
  * `findByDiscussionId(discussionId, query?: EventQuery): Promise<DiscussionEvent[]>`
  * `findAfter(discussionId, eventId): Promise<DiscussionEvent[]>`
* 方法输入：
  * discussionId、eventId、limit。
* 方法输出：
  * DiscussionEvent[] 或 void。
* 是否需要分页或查询条件：建议支持分页或 lastEventId，用于 SSE 断线恢复。
* 推荐接口位置：
  * `apps/api/src/domain/discussion/repositories/discussion_event_repository.ts`
* 推荐实现位置：
  * `apps/api/src/infrastructure/persistence/sqlite/sqlite_discussion_event_repository.ts`

> 注意：Repository 不写业务判断，只负责聚合/实体的持久化读取。业务规则放在实体、领域服务或应用服务中。

---

# 9. 应用服务 Application Service / Use Case 设计

## Use Case：ListDiscussionsUseCase

* 对应功能需求编号：FR-001。
* 输入 DTO：
  * `status?: DiscussionStatus`
  * `limit?: number`
  * `offset?: number`
* 输出 DTO：
  * `items: DiscussionListItemDto[]`
  * `total: number`
* 处理步骤：
  1. 接收列表查询条件；
  2. 默认优先查询或排序 running discussion；
  3. 调用 DiscussionSessionRepository.list；
  4. 返回 topic、expertCount、status、phase、messageCount、updatedAt。
* 调用的领域对象：DiscussionSession。
* 调用的领域服务：无。
* 调用的仓储接口：DiscussionSessionRepository。
* 调用的外部接口：无。
* 事务边界：只读事务。
* 异常处理：数据库查询失败返回服务端错误。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/list_discussions_use_case.ts`

## Use Case：GetDiscussionDetailUseCase

* 对应功能需求编号：FR-002、FR-010、FR-013、FR-019、FR-020。
* 输入 DTO：
  * `discussionId`
* 输出 DTO：
  * `discussion`
  * `participants`
  * `messages`
  * `insights`
* 处理步骤：
  1. 根据 discussionId 查询 DiscussionSession；
  2. 查询 participants；
  3. 查询 messages；
  4. 查询 DiscussionInsight；
  5. 组装详情 DTO；
  6. 确保只返回该 discussion 的数据。
* 调用的领域对象：DiscussionSession、Participant、Message、DiscussionInsight。
* 调用的领域服务：无。
* 调用的仓储接口：DiscussionSessionRepository、ParticipantRepository、MessageRepository、DiscussionInsightRepository。
* 调用的外部接口：无。
* 事务边界：只读事务。
* 异常处理：discussion 不存在返回 404。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/get_discussion_detail_use_case.ts`

## Use Case：CreateDiscussionAndGenerateLineupUseCase

* 对应功能需求编号：FR-003、FR-004、FR-005、FR-006、FR-007、FR-008、FR-009。
* 输入 DTO：
  * `topic: string`
  * `expertCount?: number`
* 输出 DTO：
  * `discussion`
  * `participants`
* 处理步骤：
  1. 校验 Topic 非空；
  2. 构造 ExpertCount，未传时使用默认值 4；
  3. 创建 DiscussionSession，status=`preparing`；
  4. 保存 discussion；
  5. 调用 LineupGeneratorPort 生成 LineupGenerationResult；
  6. 对模型返回进行 Schema 校验；
  7. 调用 LineupValidationService 校验 host 与 experts；
  8. 转换为 Participant 实体，host sortOrder=0，experts 后续排序；
  9. 保存 participants；
  10. 初始化空 DiscussionInsight；
  11. 返回 discussion 与 participants。
* 调用的领域对象：DiscussionSession、Participant、DiscussionInsight。
* 调用的领域服务：LineupValidationService。
* 调用的仓储接口：DiscussionSessionRepository、ParticipantRepository、DiscussionInsightRepository。
* 调用的外部接口：LineupGeneratorPort、SchemaValidatorPort、IdGeneratorPort、ClockPort。
* 事务边界：
  * 建议 discussion 创建和 participants 保存处于同一业务事务；
  * 若 LLM 调用前输入校验失败，不创建 discussion；
  * 若 discussion 已创建后 LLM / Schema / 领域校验失败，统一标记为 `failed`，不保存 participants。
* 异常处理：
  * topic 为空：400；
  * expertCount 不合法：400；
  * LLM 超时：502，discussion 标记 failed；
  * LLM 非 JSON：422，discussion 标记 failed；
  * Schema 校验失败：422，discussion 标记 failed，不保存 participants。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.ts`

## Use Case：StartDiscussionUseCase

* 对应功能需求编号：FR-011、FR-014、FR-015。
* 输入 DTO：
  * `discussionId`
* 输出 DTO：
  * `discussionId`
  * `status: running`
  * `phase: opening`
* 处理步骤：
  1. 查询 DiscussionSession；
  2. 查询 participants；
  3. 调用 DiscussionStartPolicy 校验完整性；
  4. 调用 DiscussionSession.start()；
  5. 保存 discussion；
  6. 创建并保存 `discussion_started` 事件；
  7. 通过 EventPublisherPort 推送事件；
  8. 触发 OrchestratorRunner 启动该 discussion 的运行任务。
* 调用的领域对象：DiscussionSession、Participant、DiscussionEvent。
* 调用的领域服务：DiscussionStartPolicy。
* 调用的仓储接口：DiscussionSessionRepository、ParticipantRepository、DiscussionEventRepository。
* 调用的外部接口：EventPublisherPort、OrchestratorRunnerPort。
* 事务边界：状态更新与 event 持久化建议在同一事务内；启动异步任务在事务提交后触发。
* 异常处理：
  * discussion 不存在：404；
  * 当前状态不允许启动：400；
  * participants 不完整：409；
  * 启动任务失败：discussion 标记 failed，保存 `discussion_failed` 事件并返回 500。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/start_discussion_use_case.ts`

## Use Case：RunDiscussionTurnUseCase

* 对应功能需求编号：FR-015、FR-016、FR-017、FR-018、FR-019、FR-020、FR-023、FR-027。
* 输入 DTO：
  * `discussionId`
* 输出 DTO：
  * `turnResult`
  * 可能包含 `messageCreated`、`insightsUpdated`、`shouldContinue`、`ended`
* 处理步骤：
  1. 查询 DiscussionSession；
  2. 若 status 不是 running，则停止；
  3. 查询 participants、recent messages、current insight；
  4. 如果 phase=opening，选择 host 生成开场；
  5. 如果非 opening，调用 OrchestratorDecisionPort 获取下一步决策；
  6. 调用 SpeakerSelectionPolicy 校验决策；
  7. 若 shouldEnd=true，进入 closing 并调用 GenerateSummaryUseCase；
  8. 若需要专家/主持人发言，更新 participant status 为 preparing 并推送 agent_status_update；
  9. 调用 SpeechGeneratorPort 生成发言；
  10. 调用 MessageContentPolicy 校验内容；
  11. 更新 participant status 为 speaking；
  12. 创建 Message 并保存；
  13. discussion.messageCount +1；
  14. 推送 message_created；
  15. participant status 回到 idle；
  16. 调用 ExtractInsightsUseCase；
  17. 调用 DiscussionEndingPolicy 判断是否继续或进入 closing。
* 调用的领域对象：DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent。
* 调用的领域服务：SpeakerSelectionPolicy、MessageContentPolicy、DiscussionEndingPolicy。
* 调用的仓储接口：DiscussionSessionRepository、ParticipantRepository、MessageRepository、DiscussionInsightRepository、DiscussionEventRepository。
* 调用的外部接口：OrchestratorDecisionPort、SpeechGeneratorPort、EventPublisherPort、ClockPort、IdGeneratorPort。
* 事务边界：
  * 单轮发言保存 message、更新 messageCount、写 event 建议一个事务；
  * LLM 调用不放在数据库事务中，避免长事务。
* 异常处理：
  * Orchestrator 决策失败：优先使用 SpeakerSelectionPolicy fallback；连续失败则标记 failed；
  * 发言生成超时：当前 speaker 恢复 idle，推送 error；连续失败则标记 failed；
  * 发言内容不合法：重试一次或跳过该轮；
  * 同一专家连续过多：拒绝决策并要求重新决策或 fallback。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/run_discussion_turn_use_case.ts`

## Use Case：ExtractInsightsUseCase

* 对应功能需求编号：FR-020、FR-021、FR-022。
* 输入 DTO：
  * `discussionId`
* 输出 DTO：
  * `consensus`
  * `disagreements`
* 处理步骤：
  1. 查询当前 discussion 的 transcript；
  2. 调用 InsightExtractorPort 提炼共识与分歧；
  3. 对输出进行 Schema 校验；
  4. 调用 InsightGroundingPolicy 做领域规则校验；
  5. 更新 DiscussionInsight 快照；
  6. 保存 insights_updated 事件；
  7. 推送 insights_updated。
* 调用的领域对象：Message、DiscussionInsight、DiscussionEvent。
* 调用的领域服务：InsightGroundingPolicy。
* 调用的仓储接口：MessageRepository、DiscussionInsightRepository、DiscussionEventRepository。
* 调用的外部接口：InsightExtractorPort、SchemaValidatorPort、EventPublisherPort。
* 事务边界：更新 insight 与保存 event 建议同一事务。
* 异常处理：
  * Insight 提炼失败不应中断整场讨论；
  * 可保留上一版 insight 并推送 error 或记录日志；
  * Schema 失败可重试一次。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/extract_insights_use_case.ts`

## Use Case：GenerateSummaryAndEndDiscussionUseCase

* 对应功能需求编号：FR-023、FR-024。
* 输入 DTO：
  * `discussionId`
  * `trigger: auto | manual | orchestrator`
* 输出 DTO：
  * `summaryMessage`
  * `status: ended`
* 处理步骤：
  1. 查询 DiscussionSession；
  2. 校验 discussion 处于 running 或 closing；
  3. 将 phase 设置为 closing；
  4. 查询 host、完整 transcript、current insights；
  5. 调用 SummaryGeneratorPort 生成自然语言总结；
  6. 调用 MessageContentPolicy 校验总结内容；
  7. 创建 host summary Message；
  8. 保存 summary message；
  9. 更新 discussion status=ended、phase=ended；
  10. 保存并推送 discussion_summary 和 discussion_ended 事件。
* 调用的领域对象：DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent。
* 调用的领域服务：DiscussionEndingPolicy、MessageContentPolicy。
* 调用的仓储接口：DiscussionSessionRepository、ParticipantRepository、MessageRepository、DiscussionInsightRepository、DiscussionEventRepository。
* 调用的外部接口：SummaryGeneratorPort、EventPublisherPort。
* 事务边界：summary message、discussion ended 状态、events 建议同一事务。
* 异常处理：
  * summary 生成失败：后端有限内部重试；仍失败则 discussion 标记 failed，不生成降级总结；
  * ended 后重复调用应幂等返回当前状态。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/generate_summary_and_end_discussion_use_case.ts`

## Use Case：EndDiscussionManuallyUseCase

* 对应功能需求编号：FR-024。
* 输入 DTO：
  * `discussionId`
* 输出 DTO：
  * `status`
  * `summary`
* 处理步骤：
  1. 查询 DiscussionSession；
  2. 校验 status=running；
  3. 调用 DiscussionEndingPolicy 判断允许手动结束；
  4. 停止继续生成专家发言；
  5. 调用 GenerateSummaryAndEndDiscussionUseCase；
  6. 返回最终状态。
* 调用的领域对象：DiscussionSession。
* 调用的领域服务：DiscussionEndingPolicy。
* 调用的仓储接口：DiscussionSessionRepository。
* 调用的外部接口：OrchestratorRunnerPort、SummaryGeneratorPort。
* 事务边界：停止任务与结束状态需要保证幂等。
* 异常处理：
  * discussion 不存在：404；
  * 非 running 状态：400 或幂等返回 ended；
  * 总结失败：后端有限内部重试；仍失败则 discussion 标记 failed，返回结构化错误并记录。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/end_discussion_manually_use_case.ts`

## Use Case：ConnectDiscussionEventStreamUseCase

* 对应功能需求编号：FR-014、FR-026。
* 输入 DTO：
  * `discussionId`
  * `lastEventId?: string`
* 输出 DTO：
  * SSE/WebSocket stream。
* 处理步骤：
  1. 校验 discussion 是否存在；
  2. 按 discussionId 注册连接；
  3. 如提供 lastEventId，读取之后的 DiscussionEvent 做恢复；
  4. 只向该连接推送对应 discussion 的事件；
  5. 连接关闭时清理。
* 调用的领域对象：DiscussionEvent。
* 调用的领域服务：无。
* 调用的仓储接口：DiscussionSessionRepository、DiscussionEventRepository。
* 调用的外部接口：EventStreamServerPort。
* 事务边界：无长事务。
* 异常处理：
  * discussion 不存在：404；
  * SSE 中断：前端重连；
  * 推送失败：清理连接并记录日志。
* 推荐代码位置：
  * `apps/api/src/application/discussion/use_cases/connect_discussion_event_stream_use_case.ts`

---

# 10. 领域事件 Domain Event

## 10.1 是否需要领域事件

V1 需要 **轻量领域事件 / 应用事件**，但不建议引入复杂事件溯源或消息队列。

原因：

1. 资料明确要求 SSE / WebSocket 实时更新；
2. 前端需要接收 `discussion_started`、`agent_status_update`、`message_created`、`insights_updated`、`discussion_summary`、`discussion_ended`、`error`；
3. 多 discussion 事件流必须隔离；
4. DiscussionEvent 已在 SPEC 中定义，可作为领域事件到前端事件的统一载体；
5. 但项目是本地 MVP，不需要 Kafka、RabbitMQ、Event Sourcing 等复杂设施。

## 10.2 领域事件设计

| 事件名称 | 触发时机 | 携带数据 | 订阅方 | 使用场景 | 是否 V1 必须实现 |
|---|---|---|---|---|---|
| DiscussionCreated | 创建 discussion 成功 | discussionId、topic、expertCount、status | 日志、测试，可选前端 | 记录新讨论创建 | 否，内部可选 |
| LineupGenerated | 嘉宾阵容生成并保存成功 | discussionId、participants | 前端确认页、日志 | 展示阵容 | 否，可直接由创建接口返回 |
| DiscussionStarted | 用户确认阵容并启动讨论 | discussionId、status、phase | EventStream、前端演播厅 | 标记讨论开始 | 是 |
| ParticipantStatusChanged | Participant 状态变化 | discussionId、participantId、status、focusSummary | EventStream、前端专家状态小窗 | 实时更新专家小窗 | 是 |
| MessageCreated | 新发言保存成功 | discussionId、message | EventStream、前端 transcript、Insight Extractor | 追加 transcript、触发 insight | 是 |
| InsightsUpdated | 共识分歧快照更新 | discussionId、consensus、disagreements | EventStream、前端共识分歧区域 | 实时更新 insight 面板 | 是 |
| DiscussionSummaryCreated | 主持人总结生成 | discussionId、summaryMessage | EventStream、前端总结展示 | 展示最终总结 | 是 |
| DiscussionEnded | discussion 状态变为 ended | discussionId、status、phase | EventStream、前端状态区 | 停止讨论并展示结束状态 | 是 |
| DiscussionFailed | 讨论创建或运行失败 | discussionId、errorMessage | EventStream、前端错误提示、日志 | 错误展示与排查 | 是 |

## 10.3 事件实现建议

V1 推荐实现方式：

```text
领域行为完成
→ 应用服务创建 DiscussionEvent
→ DiscussionEventRepository.append(event)
→ EventPublisherPort.publish(discussionId, event)
→ SSE/WebSocket Adapter 推送给对应 discussion 的连接
```

不建议 V1 做：

- 复杂事件总线；
- 分布式消息队列；
- 全量事件溯源重放；
- 用事件替代数据库真实状态。

---

# 11. 状态模型设计

## 11.1 DiscussionStatus 状态枚举

| 状态 | 含义 |
|---|---|
| preparing | discussion 已创建，阵容生成或已生成，但尚未确认启动 |
| running | 用户已确认阵容，讨论正在运行 |
| ended | 讨论已正常结束，主持人已总结 |
| failed | 讨论创建、模型调用、编排或总结过程中失败 |

## 11.2 DiscussionStatus 状态迁移

| 当前状态 | 触发动作 | 下一个状态 | 是否允许 | 规则说明 |
|---|---|---|---|---|
| null | 创建 discussion | preparing | 允许 | 用户提交合法 topic 和 expertCount 后创建 |
| preparing | 嘉宾阵容生成成功 | preparing | 允许 | 状态仍为 preparing，等待用户确认 |
| preparing | 用户确认阵容 | running | 允许 | 必须 participants 完整 |
| preparing | LLM 生成失败 | failed | 允许 | 记录 errorMessage |
| running | 自动结束 | ended | 允许 | 达到 maxMessages 或 Orchestrator 判断充分 |
| running | 用户手动结束 | ended | 允许 | 进入 closing，生成主持人总结 |
| running | 运行失败 | failed | 允许 | 如连续 LLM 失败、严重持久化错误 |
| ended | 继续生成专家发言 | running | 禁止 | ended 后不得继续讨论 |
| ended | 再次结束 | ended | 允许/幂等 | 可返回当前 ended 状态 |
| failed | 继续讨论 | running | 禁止 | V1 不设计失败恢复 |
| failed | 重新生成阵容 | preparing | 禁止/暂不实现 | FR-012 非 V1 必需 |

## 11.3 Failed 状态策略

V1 统一采用以下失败策略：

1. `failed` 是终态，不允许从同一个 discussion 恢复到 `preparing` 或 `running`。
2. 输入类错误（如 topic 为空、expertCount 越界）在创建 discussion 前返回 400，不产生 failed discussion。
3. discussion 已创建后，LLM 超时、非 JSON、Schema 失败、连续编排失败、总结失败等不可完成的流程应标记为 `failed`。
4. 进入 `failed` 时必须保存可展示的 `errorMessage`，但不得保存 API Key、模型原始敏感错误或隐藏推理。
5. 进入 `failed` 时应发布 `discussion_failed` 或 `error` 事件，事件 payload 必须按 discussionId 隔离。
6. 用户侧重试应通过“返回首页或重新创建讨论”完成，V1 不提供 failed discussion 原地恢复。

## 11.4 DiscussionPhase 状态枚举

| 阶段 | 含义 |
|---|---|
| opening | 主持人开场 |
| exploration | 专家提出初始观点 |
| debate | 专家补充、反驳、回应 |
| synthesis | 主持人串联共识与分歧 |
| closing | 主持人总结收束 |
| ended | 讨论阶段结束 |

## 11.5 DiscussionPhase 状态迁移

| 当前状态 | 触发动作 | 下一个状态 | 是否允许 | 规则说明 |
|---|---|---|---|---|
| null | StartDiscussion | opening | 允许 | discussion status 进入 running |
| opening | 主持人开场完成 | exploration | 允许 | 保存开场 Message |
| exploration | 初始观点足够 | debate | 允许 | 可由 Orchestrator 或规则推进 |
| exploration | 需要提前收束 | closing | 允许 | 信息充分或手动结束 |
| debate | 观点交锋充分 | synthesis | 允许 | 可选阶段，V1 可简化 |
| debate | 达到结束条件 | closing | 允许 | maxMessages 或 shouldEnd |
| synthesis | 主持人串联完成 | closing | 允许 | 可选阶段 |
| closing | 主持人总结完成 | ended | 允许 | status 同步为 ended |
| ended | 任意继续发言 | opening/debate | 禁止 | 不允许恢复讨论 |

## 11.6 ParticipantStatus 状态迁移

| 当前状态 | 触发动作 | 下一个状态 | 是否允许 | 规则说明 |
|---|---|---|---|---|
| idle | Orchestrator 选择该参与者 | preparing | 允许 | 推送 agent_status_update |
| preparing | LLM 开始或完成发言生成并准备展示 | speaking | 允许 | 可在保存 message 前后切换，需统一实现 |
| speaking | 发言已保存并推送 | idle | 允许 | 发言完成恢复待机 |
| idle | 直接 speaking | speaking | 禁止 | 必须先 preparing，便于前端显示状态变化 |
| preparing | 回到 idle | idle | 允许 | 发言生成失败或取消时可恢复 |
| speaking | preparing | preparing | 禁止 | 不应倒退 |
| 任意 | discussion ended | idle | 允许 | 结束后统一恢复或停止更新 |

---

# 12. 分层架构设计

## 12.1 推荐项目结构

结合 `SPEC.md` 中前后端分离、本地运行、SQLite、Schema 统一管理的要求，DDD + Clean Architecture 推荐结构如下：

```text
ai-panel-studio/
├── docs/
│   ├── SPEC.md
│   ├── DOMAIN_MODEL.md
│   ├── API.md
│   ├── TEST_PLAN.md
│   └── PROMPT_LOG.md
│
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── api/
│   │   │   ├── hooks/
│   │   │   ├── state/
│   │   │   └── styles/
│   │   └── package.json
│   │
│   └── api/
│       ├── src/
│       │   ├── domain/
│       │   │   └── discussion/
│       │   │       ├── entities/
│       │   │       ├── value_objects/
│       │   │       ├── aggregates/
│       │   │       ├── services/
│       │   │       ├── repositories/
│       │   │       ├── events/
│       │   │       └── errors/
│       │   │
│       │   ├── application/
│       │   │   └── discussion/
│       │   │       ├── dto/
│       │   │       ├── ports/
│       │   │       ├── use_cases/
│       │   │       └── orchestrator/
│       │   │
│       │   ├── infrastructure/
│       │   │   ├── persistence/
│       │   │   │   └── sqlite/
│       │   │   ├── llm/
│       │   │   │   └── deepseek/
│       │   │   ├── events/
│       │   │   │   └── sse/
│       │   │   ├── schema/
│       │   │   ├── config/
│       │   │   ├── logging/
│       │   │   └── clock/
│       │   │
│       │   ├── interfaces/
│       │   │   ├── http/
│       │   │   │   ├── routes/
│       │   │   │   ├── controllers/
│       │   │   │   └── presenters/
│       │   │   └── sse/
│       │   │
│       │   └── main.ts
│       │
│       └── tests/
│           ├── unit/
│           │   ├── domain/
│           │   └── application/
│           ├── integration/
│           └── e2e/
│
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── schemas.ts
│       │   ├── types.ts
│       │   └── constants.ts
│       └── package.json
│
├── data/
│   └── app.db
├── .env.example
├── README.md
└── package.json
```

## 12.2 domain 层职责

domain 层放：

- 实体：DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent；
- 值对象：Topic、ExpertCount、HexColor、MessageContent、OrchestratorDecision 等；
- 聚合：DiscussionSessionAggregate、ParticipantAggregate、MessageAggregate、DiscussionInsightAggregate；
- 领域服务：LineupValidationService、SpeakerSelectionPolicy、InsightGroundingPolicy 等；
- 仓储接口；
- 领域错误；
- 领域事件定义。

禁止放：

- HTTP Request/Response；
- SQLite SQL；
- Deepseek SDK 调用；
- `.env` 读取；
- SSE 客户端连接管理；
- 前端展示字段拼装。

## 12.3 application 层职责

application 层放：

- 用例服务；
- DTO；
- Port 接口；
- OrchestratorRunner 编排流程；
- 事务边界；
- 调用仓储接口；
- 调用外部端口；
- 将领域错误映射成应用错误。

application 层可以依赖 domain 层，但不能依赖具体 infrastructure 实现。

## 12.4 infrastructure 层职责

infrastructure 层放：

- SQLite Repository 实现；
- Deepseek LLM Adapter；
- SSE EventPublisher 实现；
- Schema 校验实现；
- 配置读取；
- 日志实现；
- Clock/IdGenerator 真实实现；
- 重试、超时、网络异常转换。

infrastructure 层可以依赖 domain/application 的接口，但业务规则不能写在 infrastructure。

## 12.5 interfaces 层职责

interfaces 层放：

- HTTP routes；
- controllers；
- request DTO validation；
- response presenter；
- SSE endpoint；
- API 状态码映射。

interfaces 层只做输入输出适配，不写核心业务判断。

## 12.6 tests 层对应关系

| 测试类型 | 覆盖对象 | 示例 |
|---|---|---|
| domain unit tests | 实体、值对象、领域服务 | ExpertCount 校验、LineupValidation、SpeakerSelectionPolicy、状态迁移 |
| application unit tests | Use Case + Mock Port/Repository | CreateDiscussionAndGenerateLineup、RunDiscussionTurn、ExtractInsights |
| integration tests | SQLite Repository、API + Fake LLM | 创建讨论、保存 participants、查询 transcript |
| e2e tests | 前端 + 后端完整流程 | 首页 → 创建 → 确认 → 演播厅 → 总结 |
| isolation tests | 多 discussion 数据和事件隔离 | A 的 message 不出现在 B，A 的事件不推给 B |

## 12.7 依赖方向

允许依赖：

```text
interfaces → application → domain
infrastructure → application ports / domain repository interfaces
web frontend → backend API / SSE
shared schemas → web + api
```

禁止依赖：

```text
domain → application
domain → infrastructure
domain → interfaces
application → infrastructure concrete classes
domain → Deepseek SDK
domain → SQLite
domain → SSE implementation
```

外部 API、数据库、文件系统、模型调用必须放在 infrastructure。业务规则必须放在 domain 或 application 的明确边界中。

---

# 13. 外部依赖隔离设计

## 13.1 Deepseek / LLM 调用隔离

| 抽象接口名称 | 职责 | 真实实现位置 | Mock / Fake 实现位置 | 测试替换方式 |
|---|---|---|---|---|
| LineupGeneratorPort | 根据 topic/expertCount 生成 LineupGenerationResult | `infrastructure/llm/deepseek/deepseek_lineup_generator.ts` | `tests/fakes/fake_lineup_generator.ts` | 注入固定 host/experts |
| OrchestratorDecisionPort | 根据 transcript/participants/phase 生成 OrchestratorDecision | `infrastructure/llm/deepseek/deepseek_orchestrator_decision.ts` | `tests/fakes/fake_orchestrator_decision.ts` | 注入 nextSpeaker/action/shouldEnd |
| SpeechGeneratorPort | 生成主持人或专家自然语言发言 | `infrastructure/llm/deepseek/deepseek_speech_generator.ts` | `tests/fakes/fake_speech_generator.ts` | 返回固定 1-2 句文本 |
| InsightExtractorPort | 从 transcript 提炼共识和分歧 | `infrastructure/llm/deepseek/deepseek_insight_extractor.ts` | `tests/fakes/fake_insight_extractor.ts` | 返回固定 consensus/disagreements |
| SummaryGeneratorPort | 根据 transcript 与 insights 生成主持人总结 | `infrastructure/llm/deepseek/deepseek_summary_generator.ts` | `tests/fakes/fake_summary_generator.ts` | 返回固定总结 |

## 13.2 Orchestrator Runner 隔离

| 抽象接口名称 | 职责 | 真实实现位置 | Mock / Fake 实现位置 | 测试替换方式 |
|---|---|---|---|---|
| OrchestratorRunnerPort | 启动、停止或查询某个 discussion 的后台推进任务 | `application/discussion/orchestrator` 或 `infrastructure/orchestrator` | `tests/fakes/fake_orchestrator_runner.ts` | 记录 start/stop 调用，不启动真实循环 |

规则：

1. OrchestratorRunnerPort 的输入必须包含 discussionId。
2. Runner 只能推进对应 discussion，不得读取全局 transcript 或全局 participants。
3. StartDiscussionUseCase 只负责触发 runner，不在 Controller 中启动循环。
4. EndDiscussionManuallyUseCase 必须通过 runner 停止后续专家发言。
5. FakeOrchestratorRunner 不得请求真实 Deepseek、真实网络或真实 SSE。

### API Key 配置

- 真实 API Key 只能放在后端环境变量中；
- `.env` 使用 `DEEPSEEK_API_KEY=...`；
- 仓库只提交 `.env.example`；
- 前端源码和构建产物不得出现真实 API Key；
- infrastructure/config 负责读取并注入 Adapter。

### 失败重试与异常处理

| 异常 | 处理建议 |
|---|---|
| LLM 超时 | Adapter 层设置 timeout，应用层可重试一次 |
| 非 JSON | SchemaValidator 返回错误，创建阵容/insight/decision 不进入数据库 |
| Schema 失败 | 422 或内部重试，禁止把原始输出展示给用户 |
| 发言内容不合法 | 重试一次或跳过该轮，记录日志 |
| 连续失败 | discussion 标记 failed，保存 errorMessage，推送 discussion_failed 或 error 事件 |

## 13.3 SQLite 隔离

| 抽象接口名称 | 真实实现位置 | Mock / Fake 实现位置 | 测试替换方式 |
|---|---|---|---|
| DiscussionSessionRepository | `infrastructure/persistence/sqlite` | `tests/fakes/in_memory_discussion_repository.ts` | 应用服务单测注入 in-memory |
| ParticipantRepository | `infrastructure/persistence/sqlite` | `tests/fakes/in_memory_participant_repository.ts` | 应用服务单测注入 in-memory |
| MessageRepository | `infrastructure/persistence/sqlite` | `tests/fakes/in_memory_message_repository.ts` | 应用服务单测注入 in-memory |
| DiscussionInsightRepository | `infrastructure/persistence/sqlite` | `tests/fakes/in_memory_insight_repository.ts` | 应用服务单测注入 in-memory |
| DiscussionEventRepository | `infrastructure/persistence/sqlite` | `tests/fakes/in_memory_event_repository.ts` | 应用服务单测注入 in-memory |

### 数据隔离规则

所有查询必须带 `discussionId`：

```sql
SELECT * FROM messages WHERE discussion_id = ? ORDER BY created_at ASC;
```

禁止：

```sql
SELECT * FROM messages;
```

除非是后台管理或测试辅助场景。

## 13.4 SSE / WebSocket 隔离

| 抽象接口名称 | 职责 | 真实实现位置 | Mock / Fake 实现位置 | 测试替换方式 |
|---|---|---|---|---|
| EventPublisherPort | 按 discussionId 发布事件 | `infrastructure/events/sse/sse_event_publisher.ts` | `tests/fakes/fake_event_publisher.ts` | 记录已发布事件数组 |
| EventStreamServerPort | 管理 SSE 连接 | `interfaces/sse` 或 `infrastructure/events/sse` | E2E 测试环境 | 通过测试客户端监听 |

规则：

1. eventClients 必须按 discussionId 分组；
2. A discussion 的事件只推送给 A 的连接；
3. 连接断开后清理；
4. 可用 DiscussionEventRepository 支持 lastEventId 恢复。

## 13.5 Schema 校验隔离

| 抽象接口名称 | 职责 | 真实实现位置 | Mock / Fake 实现位置 | 测试替换方式 |
|---|---|---|---|---|
| SchemaValidatorPort | 校验 LLM 输出、API DTO | `infrastructure/schema` 或 `packages/shared/schemas.ts` | `tests/fakes/fake_schema_validator.ts` | 单测中模拟成功/失败 |

Schema 校验不等同领域规则：

- Schema 校验字段结构；
- 领域服务校验业务语义，如 host 数量、experts.length、状态迁移、基于 transcript。

## 13.6 Clock / IdGenerator 隔离

| 抽象接口名称 | 职责 | 真实实现位置 | Mock / Fake 实现位置 |
|---|---|---|---|
| ClockPort | 获取当前时间 | `infrastructure/clock/system_clock.ts` | `tests/fakes/fixed_clock.ts` |
| IdGeneratorPort | 生成 ID | `infrastructure/id/uuid_id_generator.ts` | `tests/fakes/deterministic_id_generator.ts` |

用于保证测试可重复。

---

# 14. 需求到领域模型映射表

| 功能需求编号 | 功能名称 | 相关实体 | 相关值对象 | 相关聚合 | 相关领域服务 | 相关用例服务 |
|---|---|---|---|---|---|---|
| FR-001 | 展示正在进行的讨论列表 | DiscussionSession | DiscussionStatus | DiscussionSessionAggregate | 无 | ListDiscussionsUseCase |
| FR-002 | 加入观察已有讨论 | DiscussionSession、Participant、Message、DiscussionInsight | DiscussionStatus | DiscussionSessionAggregate、MessageAggregate、DiscussionInsightAggregate | 无 | GetDiscussionDetailUseCase、ConnectDiscussionEventStreamUseCase |
| FR-003 | 输入讨论话题 | DiscussionSession | Topic | DiscussionSessionAggregate | 无 | CreateDiscussionAndGenerateLineupUseCase |
| FR-004 | 设置专家人数 | DiscussionSession | ExpertCount | DiscussionSessionAggregate | 无 | CreateDiscussionAndGenerateLineupUseCase |
| FR-005 | 限制专家人数范围 | DiscussionSession | ExpertCount | DiscussionSessionAggregate | 无 | CreateDiscussionAndGenerateLineupUseCase |
| FR-006 | 创建 discussion 并生成嘉宾阵容 | DiscussionSession、Participant | Topic、ExpertCount、LineupGenerationResult、GeneratedParticipant | DiscussionSessionAggregate、ParticipantAggregate | LineupValidationService | CreateDiscussionAndGenerateLineupUseCase |
| FR-007 | 生成主持人 | Participant | GeneratedParticipant、ParticipantProfile、HexColor | ParticipantAggregate | LineupValidationService | CreateDiscussionAndGenerateLineupUseCase |
| FR-008 | 生成专家嘉宾 | Participant | GeneratedParticipant、ParticipantProfile、HexColor、ExpertCount | ParticipantAggregate | LineupValidationService | CreateDiscussionAndGenerateLineupUseCase |
| FR-009 | Schema 校验模型输出 | Participant | LineupGenerationResult、GeneratedParticipant | ParticipantAggregate | LineupValidationService | CreateDiscussionAndGenerateLineupUseCase |
| FR-010 | 展示阵容确认页 | DiscussionSession、Participant | ParticipantProfile、HexColor | DiscussionSessionAggregate、ParticipantAggregate | 无 | GetDiscussionDetailUseCase |
| FR-011 | 用户确认阵容并开始讨论 | DiscussionSession、Participant、DiscussionEvent | DiscussionStatus、DiscussionPhase | DiscussionSessionAggregate | DiscussionStartPolicy | StartDiscussionUseCase |
| FR-012 | 重新生成阵容 | Participant | LineupGenerationResult | ParticipantAggregate | LineupValidationService | 暂不实现；未来 RegenerateLineupUseCase |
| FR-013 | 展示演播厅布局 | DiscussionSession、Participant、Message、DiscussionInsight | DiscussionStatus、DiscussionPhase | 无；由 DiscussionDetail DTO 组合 | 无 | GetDiscussionDetailUseCase |
| FR-014 | 建立实时事件连接 | DiscussionEvent | EventPayload | DiscussionEventAggregate | 无 | ConnectDiscussionEventStreamUseCase |
| FR-015 | 主持人开场 | DiscussionSession、Participant、Message、DiscussionEvent | MessageContent、SpeakerSnapshot、MessageAction | MessageAggregate | MessageContentPolicy | RunDiscussionTurnUseCase |
| FR-016 | 专家动态发言 | Participant、Message、DiscussionEvent | MessageContent、SpeakerSnapshot、OrchestratorDecision | ParticipantAggregate、MessageAggregate | SpeakerSelectionPolicy、MessageContentPolicy | RunDiscussionTurnUseCase |
| FR-017 | 避免机械轮流发言 | Participant、Message | OrchestratorDecision、MessageAction | MessageAggregate | SpeakerSelectionPolicy | RunDiscussionTurnUseCase |
| FR-018 | 专家状态小窗实时更新 | Participant、DiscussionEvent | ParticipantStatus、FocusSummary | ParticipantAggregate、DiscussionEventAggregate | 无 / Participant 状态方法 | RunDiscussionTurnUseCase |
| FR-019 | transcript 实时追加 | Message、DiscussionEvent | MessageContent、SpeakerSnapshot | MessageAggregate、DiscussionEventAggregate | MessageContentPolicy | RunDiscussionTurnUseCase、GetDiscussionDetailUseCase |
| FR-020 | 新发言后提炼共识与分歧 | DiscussionInsight、Message、DiscussionEvent | InsightExtractionResult、InsightItem | DiscussionInsightAggregate | InsightGroundingPolicy | ExtractInsightsUseCase |
| FR-021 | 共识必须基于 transcript | DiscussionInsight、Message | InsightItem | DiscussionInsightAggregate | InsightGroundingPolicy | ExtractInsightsUseCase |
| FR-022 | 分歧必须基于观点冲突 | DiscussionInsight、Message | InsightItem | DiscussionInsightAggregate | InsightGroundingPolicy | ExtractInsightsUseCase |
| FR-023 | 自动结束讨论 | DiscussionSession、Message、DiscussionEvent | DiscussionStatus、DiscussionPhase、MessageContent | DiscussionSessionAggregate、MessageAggregate | DiscussionEndingPolicy、MessageContentPolicy | GenerateSummaryAndEndDiscussionUseCase、RunDiscussionTurnUseCase |
| FR-024 | 手动结束讨论 | DiscussionSession、Message、DiscussionEvent | DiscussionStatus、DiscussionPhase | DiscussionSessionAggregate、MessageAggregate | DiscussionEndingPolicy | EndDiscussionManuallyUseCase |
| FR-025 | 数据隔离 | DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent | DiscussionId | 所有聚合 | 无 | 所有按 discussionId 查询的用例 |
| FR-026 | 事件流隔离 | DiscussionEvent | EventPayload | DiscussionEventAggregate | 无 | ConnectDiscussionEventStreamUseCase |
| FR-027 | Orchestrator 隔离 | DiscussionSession、Participant、Message、DiscussionInsight | DiscussionPhase、OrchestratorDecision | DiscussionSessionAggregate | SpeakerSelectionPolicy、DiscussionEndingPolicy | RunDiscussionTurnUseCase |
| FR-028 | API Key 仅后端保存 | 无领域实体 | 无 | 无 | 无 | 由 infrastructure/config 和 LLM Adapter 实现 |

### 无法映射说明

FR-028 属于安全与基础设施配置要求，不应该为了填表创建领域实体。它通过 infrastructure/config、LLM Adapter 和构建检查实现，而不是领域模型。

---

# 15. 架构风险与反过度设计检查

| 风险编号 | 风险描述 | 影响 | 建议 |
|---|---|---|---|
| R-001 | 把所有对象都塞进 DiscussionSession 大聚合 | 聚合过大，加载 transcript 成本高，代码难测 | DiscussionSession 只管生命周期和计数；Message、Insight 独立仓储 |
| R-002 | 把 LLM 调用写进领域服务 | 领域层依赖外部 API，无法单元测试 | LLM 通过 Port 隔离，领域服务只校验规则 |
| R-003 | 把 Orchestrator 写成纯规则轮询 | 变成机械轮流，不符合需求 | 使用 LLM 决策 + SpeakerSelectionPolicy 硬规则约束 |
| R-004 | 完全相信 LLM 决策 | 可能连续同一专家、提前总结或输出非法内容 | 所有 LLM 输出必须 Schema + 领域规则双校验 |
| R-005 | 共识分歧只在最终总结生成 | 不符合实时更新要求 | 每条 MessageCreated 后触发 ExtractInsightsUseCase |
| R-006 | 把 DiscussionEvent 当事件溯源系统 | V1 复杂度过高 | 只作为 SSE 推送与审计记录，不做全量事件溯源 |
| R-007 | 多 discussion 使用全局 transcript 数组 | 数据串台，严重违反需求 | 所有 Repository 查询必须带 discussionId |
| R-008 | SSE 连接不按 discussionId 分组 | A 讨论事件推送到 B 页面 | EventPublisherPort 必须以 discussionId 为路由键 |
| R-009 | focusSummary 保存隐藏思维链 | 违反需求和安全边界 | 只允许保存公开摘要，Prompt 和校验中明确禁止 chain-of-thought |
| R-010 | API Key 暴露到前端 | 严重安全问题 | 只在后端 `.env` 读取；前端只请求本地后端 API |
| R-011 | 重新生成阵容在 V1 强行实现 | 增加版本化、覆盖、幂等复杂度 | FR-012 暂不实现，固定提示用户重新创建讨论 |
| R-012 | Insight 历史版本化过早设计 | 数据表和 UI 复杂度上升 | V1 只保存最新 DiscussionInsight 快照 |
| R-013 | 引入消息队列/微服务 | 本地 MVP 过度设计 | 单进程内应用事件 + SSE 即可 |
| R-014 | 事务包住 LLM 调用 | 长事务、锁等待、失败难恢复 | LLM 调用放在事务外，保存结果时开启短事务 |
| R-015 | 状态流转散落在 Controller | 规则难复用、难测试 | 状态迁移放到实体方法和领域服务，用例只编排 |
| R-016 | 测试只测接口不测领域规则 | 规则回归难发现 | domain unit tests 覆盖 Lineup、状态、调度、Insight 规则 |
| R-017 | 把前端 ViewModel 当领域模型 | 后端领域对象被 UI 布局污染 | 前端 presenter/view model 单独定义 |
| R-018 | 自动结束条件写死在代码里 | 后续调整成本高 | maxMessages 配置化，默认 12 左右仅作为建议 |

## 15.1 V1 阶段建议简化

V1 建议先简化：

1. 单一核心限界上下文，不拆微服务；
2. DiscussionInsight 只保存最新快照；
3. DiscussionEvent 只做 SSE 事件记录，不做事件溯源；
4. 不实现重新生成阵容；
5. 不实现账号系统和权限系统；
6. 不实现真实音视频直播；
7. 不实现多模型路由；
8. Orchestrator 使用“LLM 决策 + 规则校验 + fallback”的方式，不做复杂多 Agent 框架；
9. API Key、SQLite、SSE 全部通过 Port/Adapter 隔离，方便测试替换。

---

# 16. 输出要求检查

本文档满足以下要求：

- 已严格基于《项目功能分析实现报告》和 `SPEC.md`；
- 未发现阻断性冲突；
- 对建议字段、待确认规则和根据需求推断的对象已做标注；
- 未为了填表强行制造无意义业务对象；
- 区分了实体、值对象、聚合、领域服务、仓储、应用服务和基础设施；
- 明确了外部依赖隔离方案；
- 明确了状态流转和禁止迁移；
- 提供了 FR-001 到 FR-028 的需求映射；
- 能指导后续目录结构、代码分层、TDD 测试设计和 AI 编码任务拆分。

---

# 17. 后续 TDD 建议入口

虽然本文档目标是 DDD，但为了衔接 TDD，后续建议优先编写以下测试：

| 测试优先级 | 测试对象 | 关键断言 |
|---|---|---|
| P0 | Topic / ExpertCount | topic 非空、expertCount 默认 4、范围 2-6 校验 |
| P0 | LineupValidationService | host=1、experts.length=expertCount、字段完整、color 合法 |
| P0 | DiscussionStartPolicy | participants 不完整时不能 start |
| P0 | DiscussionSession 状态迁移 | preparing→running→ended 合法，ended 后不能继续发言 |
| P0 | SpeakerSelectionPolicy | 禁止同一专家连续 3 次、禁止机械轮流 |
| P0 | MessageContentPolicy | 专家发言 1-2 句、不得 JSON、不得内部调度信息 |
| P0 | InsightGroundingPolicy | insight 必须基于 transcript，不允许外部事实 |
| P0 | 多 discussion 隔离 | A 的 message/insight/event 不会出现在 B |
| P1 | CreateDiscussionAndGenerateLineupUseCase | Fake LLM 返回阵容后正确保存 discussion 和 participants |
| P1 | RunDiscussionTurnUseCase | 一轮发言后保存 Message、更新状态、推送事件、触发 insight |
| P1 | EndDiscussionManuallyUseCase | running 可结束，ended 后不再生成专家发言 |
| P1 | SSE EventPublisher | 只向对应 discussionId 的连接推送事件 |
| P2 | E2E 完整流程 | 首页 → 创建 → 阵容确认 → 演播厅 → 总结闭环 |
