# AGENTS.md

# AI 圆桌讨论 Web App MVP — AI 编码执行规范

## 0. 文件定位

本文件是给 AI 编码工具使用的项目执行规则，适用于 Codex、Claude Code、Cursor、DeepSeek、Trae 等具备代码编辑能力的 Agent。

本文件必须放在项目根目录：

```text
ai-panel-studio/
├── AGENTS.md
├── docs/
│   ├── SPEC.md
│   ├── DOMAIN_MODEL.md
│   ├── TEST_PLAN.md
│   └── IMPLEMENTATION_PLAN.md
```

如果在 `docs/` 下发现旧的 `AGENTS.md` 副本，应视为位置错误，不应继续维护 docs 副本；以项目根目录 `AGENTS.md` 为准。

AI 编码工具每次开始任务前，必须先阅读并遵守：

1. `docs/SPEC.md`
2. `docs/DOMAIN_MODEL.md`
3. `docs/TEST_PLAN.md`
4. `docs/IMPLEMENTATION_PLAN.md`
5. `AGENTS.md`

---

## 1. 项目一句话目标

实现一个本地运行的 **AI 圆桌讨论 Web App MVP**：

```text
用户输入讨论话题和专家人数
→ 后端调用 Deepseek V4 Pro 生成 1 位主持人和 N 位专家
→ 前端展示嘉宾卡片
→ 用户确认阵容
→ 进入演播厅
→ 后端 Orchestrator 自动推进讨论
→ 主持人开场
→ 专家基于 transcript 动态发言
→ 每轮更新 transcript、专家状态、共识、分歧
→ 自动或手动结束
→ 主持人输出自然语言总结
```

这个项目不是普通聊天机器人，也不是用户和单个 AI 的问答页面。任何实现都必须服务于“多角色圆桌讨论编排”这个核心闭环。

---

## 2. 资料优先级

当多个文档出现差异时，按以下顺序判断：

| 优先级 | 文档 | 用途 |
|---:|---|---|
| 1 | `docs/SPEC.md` | 判断功能是否应该实现、API 是否正确、状态流转是否正确 |
| 2 | `docs/DOMAIN_MODEL.md` | 判断代码分层、领域对象、仓储、用例和外部依赖边界 |
| 3 | `docs/TEST_PLAN.md` | 判断测试顺序、测试范围、Mock/Fake 策略和验收标准 |
| 4 | `docs/IMPLEMENTATION_PLAN.md` | 判断当前应该执行哪个任务、任务边界是什么 |
| 5 | `AGENTS.md` | 判断 AI 编码行为规则、禁止事项和提交要求 |

如果发现文档之间存在真实冲突，不允许自行猜测。必须停止实现，并输出：

```md
## 发现文档冲突，暂停实现

- 冲突位置：
- 冲突内容：
- 影响范围：
- 建议确认问题：
```

---

## 3. 严格禁止事项

AI 编码工具不得做以下事情：

1. 不得脱离 `SPEC.md` 自行增加业务功能。
2. 不得实现账号系统、权限系统、真实音视频直播、多模型路由、复杂插件市场等非 V1 功能。
3. 不得把 FR-012“重新生成阵容”作为 V1 必做功能；除非任务明确要求，否则不实现。若用户触达旧入口或异常路径，固定提示：“当前版本暂不支持重新生成阵容，请返回重新创建讨论。”
4. 不得把 Insight 历史版本化作为 V1 必做功能；V1 只保存最新共识/分歧快照。
5. 不得让前端决定下一位专家发言；发言调度必须由后端 Orchestrator 负责。
6. 不得把 Orchestrator 的内部决策过程展示到 transcript。
7. 不得展示隐藏 chain-of-thought、内部推理过程或“我举手”等内部调度表达。
8. 不得把 Deepseek API Key 写入前端源码、前端环境变量、构建产物、日志或测试快照。
9. 不得让单元测试请求真实 Deepseek、真实外网或真实生产数据库。
10. 不得在 domain 层直接调用 SQLite、SSE、Deepseek SDK、HTTP Request、`.env`。
11. 不得为了让测试通过而修改测试意图。
12. 不得一次性实现多个阶段的大量功能。
13. 不得在 Controller / Route 中堆业务规则。
14. 不得用全局 transcript、全局 participants 或全局 eventClients 造成 discussion 串台。
15. 不得在没有测试保护的情况下大规模重构。

---

## 4. 每次任务的标准执行流程

每次只执行 `docs/IMPLEMENTATION_PLAN.md` 中的一个 Task。

标准流程如下：

```text
1. 阅读当前 Task
2. 列出本次会修改的文件
3. 先写测试 Red
4. 运行测试并确认失败原因符合预期
5. 写最小实现 Green
6. 运行相关测试
7. 小范围重构 Refactor
8. 运行回归测试
9. 输出任务总结
10. 建议 Git Commit 信息
```

如果当前任务不需要写业务代码，例如“仓库基线检查”，也必须说明为什么不写测试。

---

## 5. AI 每次输出必须包含的内容

每次完成任务后，必须输出：

```md
## 本次任务完成情况

### 1. 执行的 Task
- Task ID：
- Task 名称：

### 2. 修改文件
- `path/to/file`：修改原因

### 3. 测试情况
- 已新增测试：
- 已运行命令：
- 测试结果：

### 4. 是否偏离文档
- 是 / 否
- 如有偏离，说明原因：

### 5. 风险与待确认
- 无 / 具体问题

### 6. 建议 Commit
```bash
git add ...
git commit -m "..."
```
```

不得只回复“完成了”。

---

## 6. 技术栈处理规则

三份核心文档给出了推荐目录结构和测试工具方向，但没有把具体前后端框架强绑定为唯一方案。因此：

1. 如果项目仓库已经存在技术栈，优先沿用现有技术栈。
2. 如果项目仓库尚未初始化，先执行 `IMPLEMENTATION_PLAN.md` 的 Task 00，检查并确认技术栈。
3. 若用户允许按推荐结构初始化，则采用以下结构方向：

```text
apps/web
apps/api
packages/shared
docs
data
```

4. 不得擅自引入大型框架、消息队列、微服务、复杂多 Agent 框架。
5. 测试工具可按实际技术栈选择，但必须满足 TEST_PLAN 的测试边界：
   - 单元测试；
   - 应用服务测试；
   - 集成测试；
   - E2E 测试；
   - 契约测试；
   - 安全扫描。

---

## 7. 推荐项目结构边界

必须保持如下 Clean Architecture / DDD 分层方向：

```text
apps/api/src/
├── domain/
│   └── discussion/
│       ├── entities/
│       ├── value_objects/
│       ├── aggregates/
│       ├── services/
│       ├── repositories/
│       ├── events/
│       └── errors/
│
├── application/
│   └── discussion/
│       ├── dto/
│       ├── ports/
│       ├── use_cases/
│       └── orchestrator/
│
├── infrastructure/
│   ├── persistence/sqlite/
│   ├── llm/deepseek/
│   ├── events/sse/
│   ├── schema/
│   ├── config/
│   ├── logging/
│   ├── clock/
│   └── id/
│
├── interfaces/
│   ├── http/
│   │   ├── routes/
│   │   ├── controllers/
│   │   └── presenters/
│   └── sse/
│
└── main.ts
```

前端推荐结构：

```text
apps/web/src/
├── pages/
├── components/
├── api/
├── hooks/
├── state/
└── styles/
```

共享包推荐结构：

```text
packages/shared/src/
├── schemas.ts
├── types.ts
└── constants.ts
```

---

## 8. 分层依赖规则

允许：

```text
interfaces → application → domain
infrastructure → application ports / domain repository interfaces
web frontend → backend API / SSE
shared schemas → web + api
```

禁止：

```text
domain → application
domain → infrastructure
domain → interfaces
application → infrastructure concrete classes
domain → Deepseek SDK
domain → SQLite
domain → SSE implementation
```

---

## 9. Domain 层规则

Domain 层只表达业务规则，必须可脱离框架、数据库、网络独立测试。

### 9.1 必须实现或预留的核心实体

- `DiscussionSession`
- `Participant`
- `Message`
- `DiscussionInsight`
- `DiscussionEvent`

### 9.2 必须实现或预留的值对象

- `Topic`
- `ExpertCount`
- `HexColor`
- `ParticipantProfile`
- `DiscussionStatus`
- `DiscussionPhase`
- `ParticipantStatus`
- `MessageContent`
- `SpeakerSnapshot`
- `FocusSummary`
- `InsightItem`
- `GeneratedParticipant`
- `LineupGenerationResult`
- `OrchestratorDecision`
- `InsightExtractionResult`

### 9.3 必须实现或预留的领域服务

- `LineupValidationService`
- `DiscussionStartPolicy`
- `SpeakerSelectionPolicy`
- `MessageContentPolicy`
- `InsightGroundingPolicy`
- `DiscussionEndingPolicy`

### 9.4 必须遵守的领域规则

| 规则 | 要求 |
|---|---|
| Topic | 必须非空；空白字符串非法 |
| ExpertCount | 默认 4；V1 合法范围 2-6；范围应配置化，前后端一致 |
| Discussion 初始状态 | 创建后为 `preparing` |
| Start 条件 | participants 完整后才允许 `preparing → running` |
| Host 数量 | 每场 discussion 必须且只能有 1 位 host |
| Expert 数量 | expert 数量必须等于 expertCount |
| Participant 字段 | name、profession、title、stance、color 必须完整 |
| Color | 必须是合法十六进制颜色 |
| Message | 必须是自然语言，不得是 JSON |
| Expert Message | 专家发言控制在 1 到 2 句 |
| 内部表达 | 不得出现隐藏推理、内部调度表达、“我举手”等 |
| SpeakerSelection | 不允许同一专家连续 3 次发言 |
| SpeakerSelection | 不应形成严格机械轮流模式 |
| Insight | 共识与分歧必须基于 transcript |
| Ended | discussion ended 后不得继续生成专家发言 |
| Failed | discussion failed 后 V1 不做原 discussion 恢复；提示用户返回首页或重新创建讨论 |
| Isolation | 所有数据、事件、Orchestrator 上下文必须按 discussionId 隔离 |

---

## 10. Application 层规则

Application 层负责用例编排，不写具体基础设施实现。

必须围绕以下 Use Case 实现：

- `ListDiscussionsUseCase`
- `GetDiscussionDetailUseCase`
- `CreateDiscussionAndGenerateLineupUseCase`
- `StartDiscussionUseCase`
- `RunDiscussionTurnUseCase`
- `ExtractInsightsUseCase`
- `GenerateSummaryAndEndDiscussionUseCase`
- `EndDiscussionManuallyUseCase`
- `ConnectDiscussionEventStreamUseCase`

Use Case 可以：

- 调用 Repository 接口；
- 调用 LLM Port；
- 调用 EventPublisherPort；
- 调用 SchemaValidatorPort；
- 控制事务边界；
- 映射领域错误为应用错误。

Use Case 不可以：

- 直接写 SQL；
- 直接调用 Deepseek SDK；
- 直接操作 SSE 连接对象；
- 直接访问浏览器；
- 直接读取真实 `.env`。

---

## 11. Infrastructure 层规则

Infrastructure 层只能实现外部依赖适配。

必须通过 Port 隔离：

| Port | 真实实现 | Fake / Mock |
|---|---|---|
| `LineupGeneratorPort` | Deepseek lineup adapter | `FakeLineupGenerator` |
| `OrchestratorDecisionPort` | Deepseek decision adapter | `FakeOrchestratorDecision` |
| `SpeechGeneratorPort` | Deepseek speech adapter | `FakeSpeechGenerator` |
| `InsightExtractorPort` | Deepseek insight adapter | `FakeInsightExtractor` |
| `SummaryGeneratorPort` | Deepseek summary adapter | `FakeSummaryGenerator` |
| `OrchestratorRunnerPort` | 后台 discussion runner | `FakeOrchestratorRunner` |
| `EventPublisherPort` | SSE publisher | `FakeEventPublisher` |
| `EventStreamServerPort` | SSE connection server | `FakeEventStreamServer` / test client |
| `SchemaValidatorPort` | shared schema validator | `FakeSchemaValidator` |
| `ClockPort` | System clock | `FixedClock` |
| `IdGeneratorPort` | UUID generator | `DeterministicIdGenerator` |
| `ConfigProviderPort` | backend env config | `FakeConfigProvider` |
| `DiscussionSessionRepository` | SQLite repository | `InMemoryDiscussionRepository` |
| `ParticipantRepository` | SQLite repository | `InMemoryParticipantRepository` |
| `MessageRepository` | SQLite repository | `InMemoryMessageRepository` |
| `DiscussionInsightRepository` | SQLite repository | `InMemoryInsightRepository` |
| `DiscussionEventRepository` | SQLite repository | `InMemoryEventRepository` |

真实 LLM Adapter 必须：

1. 在后端读取 `DEEPSEEK_API_KEY`；
2. 设置超时；
3. 对 JSON 型输出执行 parse + schema 校验；
4. 将 LLM 失败转换为应用错误；
5. 禁止把原始失败内容展示给用户；
6. 禁止记录 API Key。

---

## 12. API 契约规则

必须实现或预留以下接口契约：

| 接口 | 用途 |
|---|---|
| `GET /api/discussions` | 获取讨论列表 |
| `POST /api/discussions` | 创建讨论并生成嘉宾阵容 |
| `GET /api/discussions/:id` | 获取讨论详情 |
| `POST /api/discussions/:id/start` | 确认阵容并开始讨论 |
| `GET /api/discussions/:id/events` | 监听讨论实时事件 |
| `GET /api/discussions/:id/messages` | 获取 transcript |
| `GET /api/discussions/:id/insights` | 获取实时共识与分歧 |
| `POST /api/discussions/:id/end` | 手动结束讨论 |

Controller 只负责：

- request 解析；
- DTO 校验；
- 调用 Use Case；
- 状态码映射；
- response presenter。

Controller 不得写核心业务规则。

---

## 13. SSE / Event 规则

必须按 `discussionId` 隔离事件流。

### 13.1 支持的事件类型

- `discussion_started`
- `agent_status_update`
- `message_created`
- `insights_updated`
- `discussion_summary`
- `discussion_ended`
- `discussion_failed`
- `error`

### 13.2 必须满足

1. A discussion 的事件只推给 A 的 SSE 连接。
2. B discussion 的 message、insight、status 不得出现在 A 页面。
3. 连接断开后必须清理 client。
4. 事件 payload 不得包含 API Key、隐藏推理、内部调度 JSON。
5. 事件可持久化到 `discussion_events`，用于审计或恢复。

---

## 14. Frontend 规则

前端只负责展示和用户交互，不负责 AI 决策。

必须实现或预留页面 / 组件：

```text
DiscussionList
DiscussionCard
CreateDiscussionForm
LineupPreview
ParticipantCard
StudioLayout
ParticipantStatusPanel
ParticipantStatusCard
TranscriptPanel
MessageBubble
InsightPanel
ConsensusList
DisagreementList
SummaryCard
ErrorBanner
```

前端必须满足：

1. 中文 UI；
2. 首页展示 running discussion；
3. 新建讨论表单 topic 为空时提示“请输入讨论话题”；
4. expertCount 默认 4；
5. 阵容确认页展示卡片，不展示模型 JSON 原文；
6. 演播厅展示主题、状态、专家状态、transcript、共识、分歧、结束按钮；
7. SSE 驱动实时更新；
8. 核心区域独立滚动；
9. 窄屏响应式；
10. 不包含 `DEEPSEEK_API_KEY` 或任何真实密钥。

---

## 15. Prompt / LLM 输出契约规则

### 15.1 嘉宾阵容生成

必须输出 JSON：

```json
{
  "host": {
    "name": "string",
    "profession": "string",
    "title": "string",
    "stance": "string",
    "color": "#000000"
  },
  "experts": [
    {
      "name": "string",
      "profession": "string",
      "title": "string",
      "stance": "string",
      "color": "#000000"
    }
  ]
}
```

禁止输出解释文字、Markdown、JSON 外文本、缺失字段、错误数量专家。

### 15.2 Orchestrator 决策

必须输出 JSON：

```json
{
  "nextSpeakerId": "expert_002",
  "action": "expert_refute",
  "reasonPublic": "可公开的简短原因",
  "shouldEnd": false
}
```

禁止输出隐藏推理链、自然语言段落、不存在的 speakerId。

### 15.3 专家 / 主持人发言

必须输出自然语言正文：

- 只输出发言内容；
- 专家控制在 1 到 2 句；
- 不输出 JSON；
- 不展示隐藏推理；
- 不描述内部调度。

### 15.4 Insight 提炼

必须输出 JSON：

```json
{
  "consensus": ["string"],
  "disagreements": ["string"]
}
```

必须只基于 transcript，不得引入外部事实。

### 15.5 主持人总结

必须输出自然语言总结：

- 总结共识；
- 总结分歧；
- 给出启发；
- 基于完整 transcript；
- 不输出 JSON；
- 不展示隐藏推理。

---

## 16. 数据库规则

V1 使用 SQLite 持久化核心数据。

必须包含或等价实现以下表：

- `discussions`
- `participants`
- `messages`
- `discussion_insights`
- `discussion_events`

所有查询必须按 `discussion_id` 隔离。禁止在业务查询中无条件读取全表 messages / events / insights 后再由前端过滤。

---

## 17. 测试规则

测试必须遵循：

```text
Red → Green → Refactor → Commit
```

### 17.1 必须 Mock / Fake 的内容

- Deepseek / LLM；
- SQLite 真实文件；
- SSE / WebSocket 网络连接；
- Clock；
- IdGenerator；
- Config / `.env`；
- 用户输入；
- Schema 校验器在应用服务测试中的成功/失败分支。

### 17.2 单元测试不得依赖

- 真实 API Key；
- 真实网络；
- 真实当前时间；
- 随机 ID；
- 真实生产数据库；
- 测试执行顺序。

### 17.3 提交前至少运行

```bash
pnpm test:unit
pnpm test:integration
pnpm typecheck
pnpm lint
```

涉及前端、SSE、用户流程时额外运行：

```bash
pnpm test:e2e -- --grep @smoke
```

涉及安全配置、API Key、前端构建时额外运行：

```bash
pnpm test:security
```

如果项目不使用 pnpm 或上述命令尚未建立，必须在任务总结中说明当前实际命令，并在合适任务中补齐脚本。

---

## 18. Git Commit 规则

每个 Task 建议独立提交。

提交信息建议格式：

```text
test: setup test framework and deterministic fakes
feat(domain): add ExpertCount value object
feat(domain): implement discussion session lifecycle
feat(application): create discussion with generated lineup
feat(api): expose discussion HTTP endpoints
feat(web): implement studio realtime view
test: cover discussion isolation and api key safety
```

禁止把多个不相关阶段塞进一个 commit。

---

## 19. 遇到问题时的处理规则

### 19.1 需求不明确

输出：

```md
## 需求待确认

- 当前任务：
- 不明确点：
- 已查阅文档：
- 不能继续的原因：
- 建议确认问题：
```

### 19.2 测试失败

不允许跳过测试。必须输出：

```md
## 测试失败分析

- 失败命令：
- 失败用例：
- 失败原因：
- 是否符合 Red 阶段预期：
- 修复计划：
```

### 19.3 LLM 输出不稳定

自动化测试中禁止依赖真实 LLM。必须使用 Fake / Mock。真实 LLM 只做 Adapter 契约和手动验收，不作为 CI 阻塞项。

---

## 20. 最终交付标准

V1 完成时必须满足：

1. 首页可查看 running discussion；
2. 可创建 discussion；
3. 可生成 1 host + N experts；
4. 可展示阵容确认页；
5. 可确认阵容并进入演播厅；
6. 后端 Orchestrator 可推进讨论；
7. 主持人可开场和总结；
8. 专家可基于 transcript 动态发言；
9. 每轮更新 transcript；
10. 每轮更新专家状态；
11. 每轮触发共识与分歧提炼；
12. 可手动结束讨论；
13. 自动结束逻辑可配置；
14. SQLite 保存核心数据；
15. SSE / WebSocket 事件按 discussionId 隔离；
16. API Key 不暴露到浏览器；
17. 核心单元测试、集成测试、E2E smoke 通过；
18. 代码分层符合 DDD / Clean Architecture；
19. 未实现非 V1 功能；
20. README 能说明本地启动、测试、环境变量配置。
