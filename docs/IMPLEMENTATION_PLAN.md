# IMPLEMENTATION_PLAN.md

# AI 圆桌讨论 Web App MVP 可执行开发计划

## 0. 文档说明

本文档基于以下三份文档拆解：

1. `docs/SPEC.md`
2. `docs/DOMAIN_MODEL.md`
3. `docs/TEST_PLAN.md`

本文档不是新的需求文档，而是把已有规格、领域模型和测试计划转换成 AI 编码工具可以逐步执行的任务清单。

执行原则：

```text
一次只做一个 Task
→ 先写测试
→ 让测试失败
→ 最小实现
→ 测试通过
→ 小范围重构
→ 提交 Git Commit
→ 进入下一个 Task
```

---

## 1. 总体执行路线

```text
Phase 0：仓库基线与技术栈确认
Phase 1：测试框架、Fake 基础设施、共享类型与 Schema
Phase 2：Domain 层值对象、实体、领域服务
Phase 3：Application 层 Use Case 与 Orchestrator 编排
Phase 4：Persistence、HTTP API、SSE 事件流
Phase 5：Frontend 页面与实时演播厅
Phase 6：E2E、隔离、安全扫描、收尾文档
```

---

## 2. 执行前必须确认的边界

### 2.1 技术栈状态

三份文档给出的是推荐结构，并未把具体框架强制写死。因此执行前必须先判断：

| 情况 | 处理 |
|---|---|
| 仓库已经存在技术栈 | 沿用现有技术栈，不擅自重构到另一套 |
| 仓库尚未初始化 | 先执行 Task 00，向用户确认是否按推荐 monorepo 初始化 |
| 用户明确指定技术栈 | 以用户指定为准，但不得破坏 DDD / TDD 边界 |

### 2.2 V1 必做范围

V1 必须覆盖：

- 首页讨论列表；
- 新建 discussion；
- 生成 host + experts；
- 阵容确认；
- 演播厅；
- 后端 Orchestrator；
- 主持人开场；
- 专家动态发言；
- transcript 实时追加；
- 专家状态更新；
- insight 实时更新；
- 自动结束；
- 手动结束；
- 主持人总结；
- SQLite 持久化；
- SSE / WebSocket 事件隔离；
- 多 discussion 数据隔离；
- API Key 后端环境变量读取；
- 单元测试、集成测试、E2E smoke。

### 2.3 V1 不做范围

除非用户后续明确追加，否则不得实现：

- 账号系统；
- 权限系统；
- 私有讨论；
- 真实音视频直播；
- WebRTC；
- 语音输入输出；
- 多模型路由；
- 插件市场；
- 复杂后台管理；
- 重新生成阵容；
- 手动编辑专家；
- Insight 历史版本化；
- 复杂性能压测；
- 微服务拆分；
- 消息队列；
- 复杂事件溯源系统。

---

## 3. 任务状态说明

每个任务使用以下状态：

```text
[ ] 未开始
[~] 进行中
[x] 已完成
[!] 阻塞
```

AI 编码工具执行时，每次只选择一个 `[ ]` Task。

---

# Phase 0：仓库基线与技术栈确认

## Task 00：仓库基线检查与技术栈确认

- 状态：`[ ]`
- 优先级：P0
- 类型：准备任务
- 对应文档：
  - `SPEC.md`：推荐项目结构、V1 范围
  - `DOMAIN_MODEL.md`：分层架构设计
  - `TEST_PLAN.md`：技术栈待确认、测试命令建议

### 目标

检查当前仓库是否已经初始化，明确后续任务应基于现有技术栈还是按推荐结构初始化。

### 操作步骤

1. 查看根目录文件。
2. 判断是否存在：
   - `package.json`
   - `pnpm-workspace.yaml`
   - `apps/web`
   - `apps/api`
   - `packages/shared`
   - `docs`
3. 查看是否已有测试工具配置。
4. 查看是否已有前端、后端框架。
5. 输出仓库现状报告。

### 本任务不应做

- 不写业务代码；
- 不生成页面；
- 不接入 Deepseek；
- 不改动大规模目录；
- 不安装大量依赖，除非用户明确同意。

### 通过标准

输出以下报告：

```md
## 仓库基线报告

- 当前技术栈：
- 是否已有 monorepo：
- 是否已有测试框架：
- 是否已有前端：
- 是否已有后端：
- 与推荐结构的差异：
- 后续建议：
```

### 如果仓库未初始化

暂停并询问：

```md
当前仓库尚未初始化。是否按 docs 中推荐结构创建：
apps/web、apps/api、packages/shared、docs、data？
```

### 建议 Commit

本任务通常不需要 commit；如果只补充文档，可提交：

```bash
git commit -m "docs: add implementation baseline report"
```

---

# Phase 1：测试框架、Fake 基础设施、共享类型与 Schema

## Task 01：建立测试框架与 Fake 基础设施

- 状态：`[ ]`
- 优先级：P0
- 类型：测试基础设施
- 对应 TEST_PLAN：Step 01
- 对应需求：项目开发体现 TDD；外部依赖隔离

### 目标

让项目具备稳定的单元测试运行能力，并提供可预测的时间和 ID。

### 先写测试 Red

新增测试：

```text
TC-INF-001 can use FixedClock and DeterministicIdGenerator
```

断言：

1. `FixedClock.now()` 返回固定时间；
2. `DeterministicIdGenerator.next()` 按固定序列返回 ID；
3. 测试不依赖真实当前时间；
4. 测试不依赖随机 UUID。

### 最小实现 Green

实现：

- `ClockPort`
- `IdGeneratorPort`
- `FixedClock`
- `DeterministicIdGenerator`

推荐位置：

```text
apps/api/src/application/discussion/ports/
apps/api/src/infrastructure/clock/
apps/api/src/infrastructure/id/
apps/api/tests/fakes/
```

### 通过标准

- 单元测试可运行；
- `TC-INF-001` 通过；
- 测试命令写入 `package.json` 或项目实际脚本；
- 不访问网络；
- 不访问真实数据库。

### 建议 Commit

```bash
git commit -m "test: setup test framework and deterministic fakes"
```

---

## Task 02：建立共享常量、枚举与基础类型

- 状态：`[ ]`
- 优先级：P0
- 类型：共享契约
- 对应文档：
  - `SPEC.md`：核心实体模型、状态流转
  - `DOMAIN_MODEL.md`：DiscussionStatus、DiscussionPhase、ParticipantStatus
  - `TEST_PLAN.md`：状态枚举集中管理建议

### 目标

先建立项目共享的状态枚举、角色枚举、事件类型，避免后续散落字符串。

### 先写测试 Red

新增测试：

```text
TC-SHARED-001 discussion status values are stable
TC-SHARED-002 discussion phase values are stable
TC-SHARED-003 participant role/status values are stable
TC-SHARED-004 discussion event type values are stable
```

### 最小实现 Green

实现：

```text
packages/shared/src/constants.ts
packages/shared/src/types.ts
```

至少包含：

- `DiscussionStatus`: `preparing | running | ended | failed`
- `DiscussionPhase`: `opening | exploration | debate | synthesis | closing | ended`
- `ParticipantRole`: `host | expert`
- `ParticipantStatus`: `idle | preparing | speaking`
- `DiscussionEventType`:
  - `discussion_started`
  - `agent_status_update`
  - `message_created`
  - `insights_updated`
  - `discussion_summary`
  - `discussion_ended`
  - `discussion_failed`
  - `error`

### 通过标准

- 枚举 / 常量测试通过；
- 后续代码不得重复定义同名魔法字符串。

### 建议 Commit

```bash
git commit -m "feat(shared): define discussion constants and types"
```

---

## Task 03：实现 Topic 值对象

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 02
- 对应需求：FR-003

### 目标

实现讨论话题输入校验。

### 先写测试 Red

测试编号：

```text
TC-VO-TOPIC-01 rejects empty topic
TC-VO-TOPIC-02 trims topic
TC-VO-TOPIC-03 accepts valid topic
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/value_objects/topic.ts
```

规则：

1. 空字符串非法；
2. 纯空白非法；
3. 合法 topic 需要 trim；
4. “主题过短”不写死强规则，只标注待确认。

### 通过标准

- 空 topic 被拒绝；
- 合法 topic 可创建；
- 错误类型可被应用层映射为 400。

### 建议 Commit

```bash
git commit -m "feat(domain): add Topic value object"
```

---

## Task 04：实现 ExpertCount 值对象

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 03
- 对应需求：FR-004、FR-005

### 目标

实现专家人数默认值和 V1 范围校验。

### 先写测试 Red

测试编号：

```text
TC-VO-EC-01 default expertCount is 4
TC-VO-EC-02 rejects non-integer expertCount
TC-VO-EC-03 rejects expertCount below minimum
TC-VO-EC-04 rejects expertCount above maximum
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/value_objects/expert_count.ts
```

规则：

1. 默认值为 4；
2. 必须为整数；
3. V1 合法范围为 2 到 6；
4. 范围必须配置化，不要散落硬编码。

### 通过标准

- 默认值测试通过；
- 非整数、过小、过大被拒绝；
- 错误可映射为 400。

### 建议 Commit

```bash
git commit -m "feat(domain): add ExpertCount value object"
```

---

## Task 05：实现 HexColor、ParticipantProfile、FocusSummary

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 04
- 对应需求：FR-008、FR-018

### 目标

实现嘉宾展示字段和公开状态摘要的基础校验。

### 先写测试 Red

测试编号：

```text
TC-VO-COLOR-01 accepts valid hex color
TC-VO-COLOR-02 rejects invalid color
TC-VO-PROFILE-01 rejects missing participant display fields
TC-VO-FS-01 accepts public focus summary
TC-VO-FS-02 rejects hidden reasoning content
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/value_objects/hex_color.ts
apps/api/src/domain/discussion/value_objects/participant_profile.ts
apps/api/src/domain/discussion/value_objects/focus_summary.ts
```

规则：

1. `color` 必须是合法 hex，例如 `#2563EB`；
2. `name`、`profession`、`title`、`stance` 必须非空；
3. `focusSummary` 只能是公开摘要；
4. `focusSummary` 不得包含隐藏推理、思维链、chain-of-thought 等表达。

### 通过标准

- 合法颜色通过；
- 非法颜色失败；
- 缺字段失败；
- 隐藏推理内容失败。

### 建议 Commit

```bash
git commit -m "feat(domain): validate participant display value objects"
```

---

## Task 06：实现 LLM 输出 Schema 契约

- 状态：`[ ]`
- 优先级：P0
- 类型：Schema / Contract
- 对应需求：FR-006、FR-007、FR-008、FR-009、FR-020、FR-023
- 对应 SPEC：Prompt 契约说明

### 目标

建立 LLM 结构化输出契约，先保证 JSON 结构能被校验。

### 先写测试 Red

测试编号：

```text
TC-SCHEMA-LINEUP-01 accepts valid lineup output
TC-SCHEMA-LINEUP-02 rejects missing host fields
TC-SCHEMA-LINEUP-03 rejects expert count mismatch at business layer
TC-SCHEMA-DECISION-01 accepts valid orchestrator decision
TC-SCHEMA-INSIGHT-01 accepts valid insight extraction output
TC-SCHEMA-INSIGHT-02 rejects markdown or non-json output
```

### 最小实现 Green

实现：

```text
packages/shared/src/schemas.ts
apps/api/src/infrastructure/schema/
```

至少覆盖：

1. `LineupGenerationResult`
2. `GeneratedParticipant`
3. `OrchestratorDecision`
4. `InsightExtractionResult`
5. API Request DTO：
   - create discussion
   - start discussion
   - end discussion

### 注意

Schema 只校验结构；host 数量、expert 数量、颜色合法、业务语义应由领域服务继续校验。

### 通过标准

- 非 JSON 不得进入数据库；
- 字段缺失不得进入确认页；
- Schema 与领域校验边界清晰。

### 建议 Commit

```bash
git commit -m "feat(schema): add llm and api contracts"
```

---

# Phase 2：Domain 层实体、聚合与领域服务

## Task 07：实现 DiscussionSession 实体状态

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 05
- 对应需求：FR-006、FR-011、FR-023、FR-024

### 目标

实现 discussion 生命周期状态。

### 先写测试 Red

测试编号：

```text
TC-ENT-DS-01 creates preparing discussion
TC-ENT-DS-02 starts discussion from preparing
TC-ENT-DS-03 marks discussion ended
TC-ENT-DS-04 marks discussion failed
TC-ENT-DS-05 rejects message increment after ended
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/entities/discussion_session.ts
```

方法建议：

- `create`
- `start`
- `markEnded`
- `markFailed`
- `incrementMessageCount`
- `changePhase`

### 通过标准

- `preparing → running → ended` 合法；
- `preparing → failed` 合法；
- `running → failed` 合法；
- ended 后不得继续生成专家发言或增加 messageCount；
- `messageCount` 不得为负。

### 建议 Commit

```bash
git commit -m "feat(domain): implement discussion session lifecycle"
```

---

## Task 08：实现 Participant 实体状态机

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 06
- 对应需求：FR-007、FR-008、FR-018

### 目标

实现主持人和专家的统一参与者模型，以及专家状态小窗所需状态流转。

### 先写测试 Red

测试编号：

```text
TC-ENT-P-01 creates host participant
TC-ENT-P-02 creates expert participant
TC-ENT-P-03 transitions idle to preparing
TC-ENT-P-04 transitions preparing to speaking
TC-ENT-P-05 transitions speaking to idle
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/entities/participant.ts
```

方法建议：

- `createHost`
- `createExpert`
- `markPreparing`
- `markSpeaking`
- `markIdle`
- `updateFocusSummary`

### 通过标准

- role 只能为 host / expert；
- 初始状态为 idle；
- 合法状态流转通过；
- 非法跳转失败；
- Participant 不得跨 discussion 复用。

### 建议 Commit

```bash
git commit -m "feat(domain): implement participant entity and status transitions"
```

---

## Task 09：实现 MessageContentPolicy 和 Message 实体

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 07
- 对应需求：FR-015、FR-016、FR-019、FR-023

### 目标

保证 transcript 中只保存主持人或专家的自然语言发言，不保存内部调度事件。

### 先写测试 Red

测试编号：

```text
TC-VO-MC-01 rejects empty content
TC-VO-MC-02 rejects json content
TC-VO-MC-03 rejects internal scheduling expression
TC-VO-MC-04 rejects expert content longer than two sentences
TC-ENT-M-01 creates host message
TC-ENT-M-02 creates expert message
TC-ENT-M-03 stores speaker snapshot
TC-ENT-M-04 rejects cross-discussion participant
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/message_content_policy.ts
apps/api/src/domain/discussion/entities/message.ts
apps/api/src/domain/discussion/value_objects/speaker_snapshot.ts
```

规则：

1. content 非空；
2. content 不得是 JSON；
3. content 不得包含内部调度表达；
4. expert 发言 1 到 2 句；
5. Message 创建后不可变；
6. 保存 speakerName、speakerTitle、speakerProfession、color 快照。

### 通过标准

- 合法 message 可创建；
- 非法内容被拒绝；
- transcript 不展示调度原因和内部决策 JSON。

### 建议 Commit

```bash
git commit -m "feat(domain): add message content policy"
```

---

## Task 10：实现 LineupValidationService

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain Service
- 对应 TEST_PLAN：Step 08
- 对应需求：FR-006、FR-007、FR-008、FR-009

### 目标

校验 LLM 生成的主持人与专家阵容是否满足业务要求。

### 先写测试 Red

测试编号：

```text
TC-DS-LVS-01 rejects zero or multiple hosts
TC-DS-LVS-02 rejects experts length mismatch
TC-DS-LVS-03 rejects missing fields or invalid color
TC-FR009-01 rejects non-json output before persistence
TC-FR009-02 rejects missing fields before lineup preview
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/lineup_validation_service.ts
apps/api/src/domain/discussion/value_objects/lineup_generation_result.ts
apps/api/src/domain/discussion/value_objects/generated_participant.ts
```

规则：

1. host 必须正好 1 个；
2. experts 数量必须等于 expertCount；
3. 每个 participant 必须有 name、profession、title、stance、color；
4. color 必须合法；
5. 校验失败不得进入数据库。

### 通过标准

- 非法 LLM 输出不会保存 participants；
- 合法阵容可转换为 Participant。

### 建议 Commit

```bash
git commit -m "feat(domain): validate generated lineup"
```

---

## Task 11：实现 DiscussionStartPolicy

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain Service
- 对应 TEST_PLAN：Step 09
- 对应需求：FR-010、FR-011

### 目标

确保只有完整阵容才能从 preparing 进入 running。

### 先写测试 Red

测试编号：

```text
TC-DS-DSP-01 allows start with complete participants
TC-DS-DSP-02 rejects start with incomplete participants
TC-AGG-DS-01 rejects participants from another discussion
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/discussion_start_policy.ts
```

规则：

1. discussion 必须存在；
2. status 必须为 preparing；
3. participants 必须属于同一个 discussionId；
4. host 数量等于 1；
5. expert 数量等于 expertCount。

### 通过标准

- 完整阵容允许 start；
- 不完整阵容返回错误，可映射为 409；
- 启动后 status=running，phase=opening。

### 建议 Commit

```bash
git commit -m "feat(domain): add discussion start policy"
```

---

## Task 12：实现 SpeakerSelectionPolicy

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain Service
- 对应 TEST_PLAN：Step 10
- 对应需求：FR-016、FR-017、FR-023

### 目标

对 LLM Orchestrator 决策进行硬规则兜底，避免机械轮流和异常发言。

### 先写测试 Red

测试编号：

```text
TC-DS-SSP-01 rejects missing or unknown nextSpeakerId
TC-DS-SSP-02 rejects same expert speaking three times consecutively
TC-DS-SSP-03 detects strict mechanical rotation pattern
TC-FR017-03 falls back when orchestrator returns invalid decision
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/speaker_selection_policy.ts
apps/api/src/domain/discussion/value_objects/orchestrator_decision.ts
```

规则：

1. nextSpeakerId 必须存在于当前 discussion 的 participants；
2. shouldEnd=false 时 nextSpeakerId 不得为空；
3. summary / closing 应由 host 生成；
4. 同一 expert 不得连续 3 次发言；
5. 不应出现严格 `Expert1 → Expert2 → Expert3 → Expert4 → Expert1` 固定循环；
6. 非法决策必须 fallback 或进入 closing，不得直接保存非法 message。

### 通过标准

- 非法 nextSpeakerId 不会生成 message；
- 连续同专家发言被拒绝；
- 机械轮流被检测；
- fallback 可测试。

### 建议 Commit

```bash
git commit -m "feat(domain): guard speaker selection rules"
```

---

## Task 13：实现 InsightGroundingPolicy

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain Service
- 对应 TEST_PLAN：Step 11
- 对应需求：FR-020、FR-021、FR-022

### 目标

保证实时共识和分歧基于 transcript，而不是模型凭空编造。

### 先写测试 Red

测试编号：

```text
TC-DS-IGP-01 accepts insight grounded by transcript
TC-DS-IGP-02 rejects consensus without transcript basis
TC-DS-IGP-03 rejects disagreement without conflicting messages
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/insight_grounding_policy.ts
apps/api/src/domain/discussion/entities/discussion_insight.ts
apps/api/src/domain/discussion/value_objects/insight_item.ts
apps/api/src/domain/discussion/value_objects/insight_extraction_result.ts
```

规则：

1. consensus / disagreements 为数组；
2. 每条 insight 控制为一句话；
3. V1 可通过 `relatedMessageIds` 或简单语义包含策略做基础校验；
4. 无依据 insight 可拒绝或降级为空；
5. 不写复杂 NLP。

### 通过标准

- 新 message 后可保存最新 insight 快照；
- 无依据 insight 不进入当前快照；
- V1 不保存历史版本。

### 建议 Commit

```bash
git commit -m "feat(domain): validate insight grounding against transcript"
```

---

# Phase 3：Application 层 Use Case 与 Orchestrator 编排

## Task 14：实现 InMemory Repositories 与 Fake Ports

- 状态：`[ ]`
- 优先级：P0
- 类型：测试支撑 / Application Test
- 对应 TEST_PLAN：Step 12
- 对应需求：FR-025、应用服务测试基础

### 目标

为应用服务测试提供稳定、不访问真实基础设施的 Fake 实现。

### 先写测试 Red

测试编号：

```text
TC-REPO-001 saves and finds discussion by id
TC-REPO-002 queries messages by discussionId only
TC-REPO-003 queries events by discussionId only
TC-FAKE-LLM-001 fake lineup returns valid host and experts
TC-FAKE-EVENT-001 fake publisher records events by discussionId
TC-FAKE-RUNNER-001 fake orchestrator runner records start and stop by discussionId
```

### 最小实现 Green

实现：

```text
apps/api/tests/fakes/in_memory_discussion_repository.ts
apps/api/tests/fakes/in_memory_participant_repository.ts
apps/api/tests/fakes/in_memory_message_repository.ts
apps/api/tests/fakes/in_memory_insight_repository.ts
apps/api/tests/fakes/in_memory_event_repository.ts
apps/api/tests/fakes/fake_lineup_generator.ts
apps/api/tests/fakes/fake_orchestrator_decision.ts
apps/api/tests/fakes/fake_speech_generator.ts
apps/api/tests/fakes/fake_insight_extractor.ts
apps/api/tests/fakes/fake_summary_generator.ts
apps/api/tests/fakes/fake_event_publisher.ts
apps/api/tests/fakes/fake_event_stream_server.ts
apps/api/tests/fakes/fake_orchestrator_runner.ts
apps/api/tests/fakes/fake_schema_validator.ts
apps/api/tests/fakes/fake_config_provider.ts
```

### 通过标准

- A discussion 查询不返回 B 数据；
- Fake 返回值必须符合真实业务语义；
- 应用服务测试不访问 Deepseek、网络、真实 SQLite。

### 建议 Commit

```bash
git commit -m "test(fakes): add in-memory repositories and fake ports"
```

---

## Task 15：实现 CreateDiscussionAndGenerateLineupUseCase

- 状态：`[ ]`
- 优先级：P0
- 类型：Application
- 对应 TEST_PLAN：Step 13
- 对应需求：FR-003 至 FR-009

### 目标

实现创建 discussion 并生成阵容的完整应用流程。

### 先写测试 Red

测试编号：

```text
TC-UC-CREATE-01 creates preparing discussion with valid topic and expertCount
TC-UC-CREATE-02 rejects empty topic
TC-UC-CREATE-03 rejects invalid expertCount
TC-UC-CREATE-04 saves host and experts when fake llm returns valid lineup
TC-UC-CREATE-05 marks failed when llm fails after discussion is created
TC-UC-CREATE-06 marks failed and does not save participants on schema failure
```

### 最小实现 Green

实现：

```text
apps/api/src/application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.ts
apps/api/src/application/discussion/ports/lineup_generator_port.ts
apps/api/src/application/discussion/ports/schema_validator_port.ts
apps/api/src/application/discussion/dto/
```

流程：

1. 校验 topic；
2. 校验 expertCount；
3. 创建 DiscussionSession，status=preparing；
4. 调用 LineupGeneratorPort；
5. 执行 Schema 校验；
6. 执行 LineupValidationService；
7. 保存 participants；
8. 返回 discussion + participants；
9. topic / expertCount 输入校验失败时不创建 discussion；
10. discussion 已创建后，LLM / Schema / LineupValidation 失败时统一标记 failed，不保存 participants。

### 通过标准

- 合法输入返回 preparing discussion；
- 返回 1 host + N experts；
- 非 JSON / Schema 失败不入库；
- LLM 失败可映射为 502 或应用错误。

### 建议 Commit

```bash
git commit -m "feat(application): create discussion with generated lineup"
```

---

## Task 16：实现 StartDiscussionUseCase

- 状态：`[ ]`
- 优先级：P0
- 类型：Application
- 对应 TEST_PLAN：Step 14
- 对应需求：FR-011、FR-014、FR-015

### 目标

实现用户确认阵容后启动 discussion。

### 先写测试 Red

测试编号：

```text
TC-UC-START-01 starts discussion with complete participants
TC-UC-START-02 rejects start when participants incomplete
TC-UC-START-03 publishes discussion_started event
TC-UC-START-04 sets phase to opening
```

### 最小实现 Green

实现：

```text
apps/api/src/application/discussion/use_cases/start_discussion_use_case.ts
apps/api/src/application/discussion/ports/event_publisher_port.ts
```

流程：

1. 读取 discussion；
2. 读取 participants；
3. 调用 DiscussionStartPolicy；
4. 更新 status=running；
5. 设置 phase=opening；
6. 保存 `discussion_started` event；
7. EventPublisher 推送事件；
8. 触发 OrchestratorRunner 或返回由后台调度执行。

### 通过标准

- 完整 participants 可 start；
- 不完整 participants 返回 409；
- status=running；
- phase=opening；
- 事件发布按 discussionId 隔离。

### 建议 Commit

```bash
git commit -m "feat(application): start discussion after lineup confirmation"
```

---

## Task 17：实现 RunDiscussionTurnUseCase opening 分支

- 状态：`[ ]`
- 优先级：P0
- 类型：Application / Orchestrator
- 对应 TEST_PLAN：Step 15
- 对应需求：FR-015、FR-019

### 目标

实现 discussion 启动后的主持人开场发言。

### 先写测试 Red

测试编号：

```text
TC-UC-RUN-OPENING-01 generates host opening message when phase is opening
TC-UC-RUN-OPENING-02 saves host message to current discussion
TC-UC-RUN-OPENING-03 publishes message_created event
TC-UC-RUN-OPENING-04 increments messageCount
```

### 最小实现 Green

实现：

```text
apps/api/src/application/discussion/use_cases/run_discussion_turn_use_case.ts
apps/api/src/application/discussion/ports/speech_generator_port.ts
apps/api/src/application/discussion/orchestrator/
```

流程：

1. 读取 running discussion；
2. 校验 phase=opening；
3. 找到 host；
4. 调用 SpeechGeneratorPort 生成开场；
5. MessageContentPolicy 校验自然语言；
6. 保存 Message；
7. messageCount + 1；
8. 推送 `message_created`；
9. 推进 phase 到 exploration 或 debate。

### 通过标准

- speakerRole=host；
- content 不为 JSON；
- message 归属当前 discussion；
- transcript 可查询到该 message。

### 建议 Commit

```bash
git commit -m "feat(orchestrator): run opening turn"
```

---

## Task 18：实现 RunDiscussionTurnUseCase expert 分支

- 状态：`[ ]`
- 优先级：P0
- 类型：Application / Orchestrator
- 对应 TEST_PLAN：Step 16
- 对应需求：FR-016、FR-017、FR-018、FR-019、FR-027

### 目标

实现专家动态发言，包括 Orchestrator 决策、状态更新、发言保存和事件推送。

### 先写测试 Red

测试编号：

```text
TC-UC-RUN-EXPERT-01 uses orchestrator decision to select expert
TC-UC-RUN-EXPERT-02 rejects invalid nextSpeakerId and uses fallback
TC-UC-RUN-EXPERT-03 publishes preparing speaking idle status events
TC-UC-RUN-EXPERT-04 saves expert message
TC-UC-RUN-EXPERT-05 does not use transcript from another discussion
TC-UC-RUN-EXPERT-06 rejects same expert speaking three times
```

### 最小实现 Green

实现 / 完善：

```text
apps/api/src/application/discussion/ports/orchestrator_decision_port.ts
apps/api/src/application/discussion/ports/speech_generator_port.ts
apps/api/src/application/discussion/orchestrator/orchestrator_runner.ts
```

流程：

1. 读取当前 discussion；
2. 读取当前 participants；
3. 读取当前 discussion 的 transcript；
4. 调用 OrchestratorDecisionPort；
5. 调用 SpeakerSelectionPolicy；
6. 更新 participant 为 preparing；
7. 推送 `agent_status_update`；
8. 调用 SpeechGeneratorPort；
9. 更新 participant 为 speaking；
10. 保存 expert message；
11. 推送 `message_created`；
12. 更新 participant 为 idle；
13. 推送状态恢复事件；
14. messageCount + 1；
15. 不在本任务内强制实现 insight；下一任务处理。

### 通过标准

- 专家发言 1 到 2 句；
- 不展示内部调度表达；
- A discussion 不读取 B transcript；
- 状态事件顺序正确。

### 建议 Commit

```bash
git commit -m "feat(orchestrator): run expert discussion turn"
```

---

## Task 19：实现 ExtractInsightsUseCase

- 状态：`[ ]`
- 优先级：P0
- 类型：Application
- 对应 TEST_PLAN：Step 17
- 对应需求：FR-020、FR-021、FR-022

### 目标

每次新 message 后触发共识与分歧提炼，并保存最新快照。

### 先写测试 Red

测试编号：

```text
TC-UC-INSIGHT-01 extracts insights after new message
TC-UC-INSIGHT-02 saves latest insight snapshot
TC-UC-INSIGHT-03 publishes insights_updated event
TC-UC-INSIGHT-04 keeps old snapshot when schema fails
TC-UC-INSIGHT-05 rejects insight not grounded in transcript
```

### 最小实现 Green

实现：

```text
apps/api/src/application/discussion/use_cases/extract_insights_use_case.ts
apps/api/src/application/discussion/ports/insight_extractor_port.ts
```

流程：

1. 读取当前 discussion transcript；
2. 调用 InsightExtractorPort；
3. Schema 校验；
4. InsightGroundingPolicy 校验；
5. 保存或覆盖 DiscussionInsight 最新快照；
6. 推送 `insights_updated`；
7. 失败时不影响已保存 message。

### 通过标准

- 每条新 message 后可触发；
- insight 只基于当前 discussion transcript；
- A/B discussion insight 不串台；
- Schema 失败保留旧快照。

### 建议 Commit

```bash
git commit -m "feat(application): extract and publish discussion insights"
```

---

## Task 20：实现 DiscussionEndingPolicy

- 状态：`[ ]`
- 优先级：P0
- 类型：Domain
- 对应 TEST_PLAN：Step 18
- 对应需求：FR-023、FR-024

### 目标

实现讨论结束判定规则，不生成总结、不调用 LLM、不改数据库。

### 先写测试 Red

测试编号：

```text
TC-DS-DEP-01 should end when maxMessages reached
TC-DS-DEP-02 allows manual end only when running
TC-DS-DEP-03 treats orchestrator shouldEnd as close signal
TC-DS-DEP-04 rejects ending policy evaluation after failed
```

### 最小实现 Green

实现：

```text
apps/api/src/domain/discussion/services/discussion_ending_policy.ts
apps/api/src/domain/discussion/value_objects/end_trigger.ts
```

规则：

1. `manual` 只能在 running 时允许；
2. `auto` 可由 maxMessages 达到上限触发；
3. `orchestrator` 可由合法 OrchestratorDecision.shouldEnd 触发；
4. ended / failed 后不得继续生成专家发言；
5. 本任务不保存 summary message，不推送事件。

### 通过标准

- Policy 单元测试通过；
- 不依赖 Repository、Deepseek、SSE、Clock；
- 不实现 SummaryGeneratorPort。

### 建议 Commit

```bash
git commit -m "feat(domain): add discussion ending policy"
```

---

## Task 21：实现 Summary 与结束 Use Case

- 状态：`[ ]`
- 优先级：P0
- 类型：Application
- 对应 TEST_PLAN：Step 19
- 对应需求：FR-023、FR-024

### 目标

在结束策略允许后，生成主持人自然语言总结，保存 summary message，并将 discussion 置为 ended。

### 先写测试 Red

测试编号：

```text
TC-UC-SUMMARY-01 generates host summary and marks ended
TC-UC-SUMMARY-02 rejects json summary
TC-UC-SUMMARY-03 marks failed when summary generation still fails after internal retry
TC-UC-END-01 manually ends running discussion
TC-UC-END-02 rejects manual end when not running
TC-UC-END-03 stops orchestrator runner before ending
TC-UC-END-04 does not generate expert speech after ended
```

### 最小实现 Green

实现：

```text
apps/api/src/application/discussion/use_cases/generate_summary_and_end_discussion_use_case.ts
apps/api/src/application/discussion/use_cases/end_discussion_manually_use_case.ts
apps/api/src/application/discussion/ports/summary_generator_port.ts
apps/api/src/application/discussion/ports/orchestrator_runner_port.ts
```

流程：

1. 查询 discussion、host、完整 transcript、latest insights；
2. 调用 DiscussionEndingPolicy；
3. 手动结束时先调用 OrchestratorRunnerPort 停止后续专家发言；
4. phase=closing；
5. 调用 SummaryGeneratorPort；
6. 校验总结为自然语言；
7. 保存 host summary message；
8. status=ended，phase=ended；
9. 推送 `discussion_summary`；
10. 推送 `discussion_ended`；
11. 总结连续失败时标记 `failed` 并推送 `discussion_failed`。

### 通过标准

- running 可结束；
- 非 running 结束策略统一；
- summary 不得是 JSON；
- failed 为终态，不做原 discussion 恢复。

### 建议 Commit

```bash
git commit -m "feat(application): generate summary and end discussion"
```

---

# Phase 4：Persistence、HTTP API、SSE 事件流

## Task 22：实现 SQLite Schema 与迁移

- 状态：`[ ]`
- 优先级：P0
- 类型：Infrastructure / Integration
- 对应 TEST_PLAN：Step 20
- 对应需求：FR-025、数据持久化

### 目标

建立 SQLite 表结构、迁移入口和测试临时库，不实现 Repository 业务查询。

### 先写测试 Red

测试编号：

```text
TC-INT-SQLITE-SCHEMA-001 creates required tables
TC-INT-SQLITE-SCHEMA-002 discussion_insights has unique discussion_id
TC-INT-SQLITE-SCHEMA-003 tables include discussion_id indexes where needed
TC-INT-SQLITE-SCHEMA-004 migrations run against temporary sqlite db
```

### 最小实现 Green

实现：

```text
apps/api/src/infrastructure/persistence/sqlite/migrations/
apps/api/src/infrastructure/persistence/sqlite/sqlite_connection.ts
apps/api/src/infrastructure/persistence/sqlite/run_migrations.ts
apps/api/tests/helpers/create_test_db.ts
```

表：

- `discussions`
- `participants`
- `messages`
- `discussion_insights`
- `discussion_events`

### 通过标准

- 临时 SQLite schema 测试通过；
- 不访问开发环境 `data/app.db`；
- 不实现 Repository 查询逻辑；
- 测试结束清理临时 DB。

### 建议 Commit

```bash
git commit -m "feat(infra): add sqlite schema migrations"
```

---

## Task 23：实现 SQLite Repository

- 状态：`[ ]`
- 优先级：P0
- 类型：Infrastructure / Integration
- 对应 TEST_PLAN：Step 21
- 对应需求：FR-018、FR-025、数据持久化

### 目标

基于已存在的 SQLite schema 实现真实 Repository，并验证所有业务查询按 discussionId 隔离。

### 先写测试 Red

测试编号：

```text
TC-INT-SQLITE-001 persists discussion
TC-INT-SQLITE-002 persists participants
TC-INT-SQLITE-003 persists messages ordered by createdAt
TC-INT-SQLITE-004 persists latest insight snapshot
TC-INT-SQLITE-005 persists discussion events
TC-INT-SQLITE-006 queries all data by discussionId
TC-INT-SQLITE-007 does not return B data when querying A
```

### 最小实现 Green

实现：

```text
apps/api/src/infrastructure/persistence/sqlite/sqlite_discussion_repository.ts
apps/api/src/infrastructure/persistence/sqlite/sqlite_participant_repository.ts
apps/api/src/infrastructure/persistence/sqlite/sqlite_message_repository.ts
apps/api/src/infrastructure/persistence/sqlite/sqlite_insight_repository.ts
apps/api/src/infrastructure/persistence/sqlite/sqlite_event_repository.ts
```

### 通过标准

- Repository 集成测试通过；
- SQL 不进入 domain/application；
- 所有业务查询带 discussionId；
- 测试结束清理临时 DB。

### 建议 Commit

```bash
git commit -m "feat(infra): persist discussion data with sqlite"
```

---

## Task 24：实现 HTTP API 接口层

- 状态：`[ ]`
- 优先级：P0
- 类型：Interfaces / Integration
- 对应 TEST_PLAN：Step 22
- 对应需求：FR-001 至 FR-011、FR-024、FR-028

### 目标

实现前端调用所需 HTTP API，并完成状态码和 DTO 映射。本任务不实现 SSE endpoint。

### 先写测试 Red

测试编号：

```text
TC-API-001 GET /api/discussions returns running discussions
TC-API-002 POST /api/discussions creates discussion and lineup
TC-API-003 POST /api/discussions rejects empty topic
TC-API-004 GET /api/discussions/:id returns detail
TC-API-005 POST /api/discussions/:id/start starts discussion
TC-API-006 POST /api/discussions/:id/start returns 409 when participants incomplete
TC-API-007 GET /api/discussions/:id/messages returns transcript
TC-API-008 GET /api/discussions/:id/insights returns latest insight
TC-API-009 POST /api/discussions/:id/end manually ends discussion
TC-API-010 maps llm/schema failures to documented status codes
TC-API-011 does not implement events endpoint in HTTP controller task
```

### 最小实现 Green

实现：

```text
apps/api/src/interfaces/http/routes/
apps/api/src/interfaces/http/controllers/
apps/api/src/interfaces/http/presenters/
apps/api/src/main.ts
```

接口：

- `GET /api/discussions`
- `POST /api/discussions`
- `GET /api/discussions/:id`
- `POST /api/discussions/:id/start`
- `GET /api/discussions/:id/messages`
- `GET /api/discussions/:id/insights`
- `POST /api/discussions/:id/end`

### 状态码要求

| 场景 | 状态码 |
|---|---:|
| 创建成功 | 201 |
| 查询成功 | 200 |
| 输入不合法 | 400 |
| discussion 不存在 | 404 |
| participants 不完整 | 409 |
| LLM 输出 Schema 失败 | 422 |
| 模型调用失败 | 502 |
| 服务端异常 | 500 |

### 通过标准

- API DTO 不直接暴露领域内部对象；
- Controller 不写业务规则；
- 不实现 `GET /api/discussions/:id/events`；
- API 集成测试通过。

### 建议 Commit

```bash
git commit -m "feat(api): expose discussion HTTP endpoints"
```

---

## Task 25：实现 SSE EventPublisher 与事件隔离

- 状态：`[ ]`
- 优先级：P0
- 类型：Realtime / Integration
- 对应 TEST_PLAN：Step 23
- 对应需求：FR-014、FR-026

### 目标

实现按 discussionId 隔离的实时事件流。

### 先写测试 Red

测试编号：

```text
TC-SSE-001 connects to discussion event stream
TC-SSE-002 publishes event to same discussion client
TC-SSE-003 does not publish A event to B client
TC-SSE-004 cleans client after disconnect
TC-SSE-005 event payload does not contain hidden reasoning or api key
```

### 最小实现 Green

实现：

```text
apps/api/src/infrastructure/events/sse/sse_event_publisher.ts
apps/api/src/interfaces/sse/
apps/api/src/application/discussion/ports/event_stream_server_port.ts
```

接口：

```http
GET /api/discussions/:id/events
```

支持事件：

- `discussion_started`
- `agent_status_update`
- `message_created`
- `insights_updated`
- `discussion_summary`
- `discussion_ended`
- `discussion_failed`
- `error`

### 通过标准

- A 事件不推给 B；
- 断开连接后清理；
- 事件 payload 安全；
- `GET /api/discussions/:id/events` 只在本任务实现。

### 建议 Commit

```bash
git commit -m "feat(events): add discussion-scoped sse publisher"
```

---

## Task 26：实现后端配置与 LLM Adapter 选择

- 状态：`[ ]`
- 优先级：P1
- 类型：Infrastructure / Config
- 对应 TEST_PLAN：Step 24
- 对应需求：FR-028
- 注意：自动化测试仍必须使用 Fake LLM

### 目标

实现后端配置读取、测试模式 Fake LLM 选择和 `.env.example`，不接入真实 Deepseek HTTP 调用。

### 先写测试 Red

测试编号：

```text
TC-CONFIG-001 reads DEEPSEEK_API_KEY only from backend env
TC-CONFIG-002 uses fake llm when USE_FAKE_LLM=true
TC-CONFIG-003 does not expose backend api key to web env
TC-CONFIG-004 .env.example contains variable name but no real key
```

### 最小实现 Green

实现：

```text
apps/api/src/infrastructure/config/
apps/api/src/infrastructure/llm/llm_adapter_factory.ts
.env.example
```

### 要求

1. `.env.example` 只写变量名，不写真实 key；
2. ConfigProviderPort 只在后端读取 `DEEPSEEK_API_KEY`；
3. 自动化测试默认使用 Fake，不请求真实 Deepseek；
4. 前端环境变量不得出现 `VITE_DEEPSEEK_API_KEY`；
5. 本任务不实现 Deepseek 请求与 parse 逻辑。

### 通过标准

- 配置测试通过；
- 测试不访问真实外网。

### 建议 Commit

```bash
git commit -m "feat(config): select fake or real llm adapters"
```

---

## Task 27：实现 Deepseek Adapter

- 状态：`[ ]`
- 优先级：P1
- 类型：Infrastructure
- 对应 TEST_PLAN：Step 25
- 对应需求：FR-006、FR-015、FR-016、FR-020、FR-023、FR-028
- 注意：自动化测试仍必须使用 Fake LLM

### 目标

接入真实 Deepseek V4 Pro Adapter，但不让自动化测试依赖真实 API。

### 先写测试 Red

测试编号：

```text
TC-LLM-ADAPTER-001 maps timeout to application error
TC-LLM-ADAPTER-002 rejects non-json lineup output
TC-LLM-ADAPTER-003 validates schema before returning result
TC-LLM-ADAPTER-004 does not log api key
TC-LLM-ADAPTER-005 maps model failure to safe application error
```

### 最小实现 Green

实现：

```text
apps/api/src/infrastructure/llm/deepseek/deepseek_lineup_generator.ts
apps/api/src/infrastructure/llm/deepseek/deepseek_orchestrator_decision.ts
apps/api/src/infrastructure/llm/deepseek/deepseek_speech_generator.ts
apps/api/src/infrastructure/llm/deepseek/deepseek_insight_extractor.ts
apps/api/src/infrastructure/llm/deepseek/deepseek_summary_generator.ts
```

### 要求

1. Adapter 设置 timeout；
2. Adapter 不泄露 API Key；
3. JSON 输出必须 parse + schema；
4. LLM 失败转换为安全应用错误；
5. 真实 Adapter 只做手动 smoke 或开发模式验证，不作为 CI 阻塞。

### 通过标准

- Adapter 契约测试通过；
- 自动化测试不访问真实外网；
- API Key 不写入日志、快照或错误响应。

### 建议 Commit

```bash
git commit -m "feat(infra): add deepseek adapters behind ports"
```

---

# Phase 5：Frontend 页面与实时演播厅

## Task 28：实现前端首页、新建讨论、阵容确认页

- 状态：`[ ]`
- 优先级：P0
- 类型：Frontend / E2E
- 对应 TEST_PLAN：Step 26
- 对应需求：FR-001 至 FR-010、FR-013

### 目标

实现用户从首页创建 discussion 到查看阵容确认页的路径。

### 先写测试 Red

测试编号：

```text
TC-E2E-001 home page shows running discussions
TC-E2E-002 create discussion form uses default expertCount 4
TC-E2E-003 empty topic shows Chinese validation message
TC-E2E-004 created lineup preview shows host and experts cards
TC-FR010-01 lineup preview does not show raw JSON
```

### 最小实现 Green

实现：

```text
apps/web/src/pages/
apps/web/src/components/DiscussionList.tsx
apps/web/src/components/DiscussionCard.tsx
apps/web/src/components/CreateDiscussionForm.tsx
apps/web/src/components/LineupPreview.tsx
apps/web/src/components/ParticipantCard.tsx
apps/web/src/api/
apps/web/src/styles/
```

页面 / 组件：

1. 首页讨论列表；
2. 新建讨论表单；
3. 嘉宾阵容确认页；
4. 参与者卡片。

### UI 要求

- 中文 UI；
- topic 空时提示“请输入讨论话题”；
- expertCount 默认 4；
- 卡片展示 name、profession、title、stance、color；
- 不展示模型 JSON 原文。

### 通过标准

- E2E 可从首页进入创建；
- 可生成并看到 1 host + N experts；
- 不展示 JSON 原文；
- 页面具备基础响应式布局。

### 建议 Commit

```bash
git commit -m "feat(web): build discussion creation and lineup confirmation pages"
```

---

## Task 29：实现演播厅静态页面与详情恢复

- 状态：`[ ]`
- 优先级：P0
- 类型：Frontend / E2E
- 对应 TEST_PLAN：Step 27
- 对应需求：FR-013、FR-019、FR-020

### 目标

实现用户确认阵容后进入演播厅，加载 discussion 当前详情并渲染静态页面。本任务不连接 SSE。

### 先写测试 Red

测试编号：

```text
TC-E2E-005 starts discussion and opens studio
TC-E2E-006 studio shows topic status participants transcript insights and end button
TC-E2E-006B studio panels have independent scroll containers
```

### 最小实现 Green

实现：

```text
apps/web/src/components/StudioLayout.tsx
apps/web/src/components/ParticipantStatusPanel.tsx
apps/web/src/components/ParticipantStatusCard.tsx
apps/web/src/components/TranscriptPanel.tsx
apps/web/src/components/MessageBubble.tsx
apps/web/src/components/InsightPanel.tsx
apps/web/src/components/ConsensusList.tsx
apps/web/src/components/DisagreementList.tsx
apps/web/src/components/SummaryCard.tsx
apps/web/src/components/ErrorBanner.tsx
apps/web/src/state/studioReducer.ts
```

### 页面必须展示

- 讨论主题；
- 当前状态；
- 专家状态小窗；
- transcript；
- 实时共识；
- 实时分歧；
- 结束讨论按钮；
- 总结卡片；
- 错误提示。

### 通过标准

- 进入演播厅时恢复 discussion 详情；
- 核心区域独立滚动；
- 不展示内部调度 JSON。
- 不实现 SSE 连接和事件 reducer 分支。

### 建议 Commit

```bash
git commit -m "feat(web): build studio detail view"
```

---

## Task 30：实现演播厅 SSE 实时更新与手动结束

- 状态：`[ ]`
- 优先级：P0
- 类型：Frontend / Realtime / E2E
- 对应 TEST_PLAN：Step 28
- 对应需求：FR-014、FR-018、FR-019、FR-020、FR-024

### 目标

在已有演播厅页面上接入 SSE 事件流，驱动 transcript、专家状态、insights、summary 和 ended 状态更新。

### 先写测试 Red

测试编号：

```text
TC-E2E-007 message_created event appends transcript
TC-E2E-008 agent_status_update event updates participant card
TC-E2E-009 insights_updated event updates insight panel
TC-E2E-010 manual end shows host summary and ended status
TC-E2E-011 sse error shows ErrorBanner without leaking payload internals
```

### 最小实现 Green

实现：

```text
apps/web/src/hooks/useDiscussionEvents.ts
apps/web/src/state/studioReducer.ts
apps/web/src/api/endDiscussion.ts
```

### 通过标准

- 连接 `GET /api/discussions/:id/events`；
- 接收事件并更新 UI；
- A 页面不应用 B discussion 的事件；
- 手动结束后展示总结；
- 不展示内部调度 JSON、API Key 或隐藏推理。

### 建议 Commit

```bash
git commit -m "feat(web): connect studio realtime events"
```

---

# Phase 6：E2E、隔离、安全扫描、收尾文档

## Task 31：实现多 discussion E2E 隔离

- 状态：`[ ]`
- 优先级：P0
- 类型：E2E / Integration
- 对应 TEST_PLAN：Step 29
- 对应需求：FR-002、FR-025、FR-026、FR-027

### 目标

验证多个 discussion 之间的数据、事件流、Orchestrator 上下文完全隔离。

### 先写测试 Red

测试编号：

```text
TC-E2E-ISO-001 A page does not show B transcript
TC-E2E-ISO-002 A page does not show B insights
TC-E2E-ISO-003 A event stream does not receive B events
TC-E2E-ISO-004 B orchestrator does not use A transcript
```

### 最小实现 Green

完善：

- Repository 查询；
- EventPublisher 分组；
- Orchestrator 输入；
- 前端事件 reducer。

### 测试设计

必须同时构造 A/B 两个 discussion，防止假阳性。

### 通过标准

- A/B 页面并发打开不串台；
- A/B SSE 不串台；
- A/B transcript 和 insights 不串台；
- Orchestrator 决策只读取当前 discussion 上下文。

### 建议 Commit

```bash
git commit -m "test: cover multi-discussion isolation"
```

---

## Task 32：实现 API Key 安全扫描与配置验收

- 状态：`[ ]`
- 优先级：P0
- 类型：Security / CI
- 对应 TEST_PLAN：Step 30、提交前测试要求
- 对应需求：FR-028

### 目标

确保 Deepseek API Key 只在后端环境变量中读取，不泄露到浏览器端。

### 先写测试 Red

测试编号：

```text
TC-SECURITY-001 frontend source does not contain DEEPSEEK_API_KEY
TC-SECURITY-002 frontend build output does not contain DEEPSEEK_API_KEY
TC-SECURITY-003 .env is gitignored
TC-SECURITY-004 .env.example contains variable name but no real key
```

### 最小实现 Green

实现：

```text
.env.example
.gitignore
scripts/security-scan
package.json scripts
```

### 通过标准

- 前端源码无 `DEEPSEEK_API_KEY`；
- 前端构建产物无真实 key；
- `.env` 不进入 git；
- `.env.example` 无真实 key；
- `pnpm test:security` 或项目实际安全扫描命令可运行。

### 建议 Commit

```bash
git commit -m "test: add api key safety checks"
```

---

## Task 33：建立 CI 与提交前质量门禁

- 状态：`[ ]`
- 优先级：P1
- 类型：CI / Quality
- 对应 TEST_PLAN：自动化测试命令与 CI 建议

### 目标

建立自动化质量门禁，确保核心规则不会被后续修改破坏。

### 操作

根据项目技术栈建立脚本：

```bash
pnpm test:unit
pnpm test:integration
pnpm test:e2e -- --grep @smoke
pnpm typecheck
pnpm lint
pnpm test:security
```

如果项目未使用 pnpm，使用实际包管理器，但脚本名称应尽量保持一致或在 README 中说明。

### 阻塞条件

以下失败必须阻塞合并：

1. P0 单元测试失败；
2. 契约测试失败；
3. 创建 discussion → 生成阵容 → start → opening message 的集成测试失败；
4. 多 discussion 隔离失败；
5. API Key 泄露扫描失败；
6. E2E smoke 完整闭环失败。

### 通过标准

- 本地能一键运行核心测试；
- CI 能运行核心测试；
- README 写清测试命令。

### 建议 Commit

```bash
git commit -m "ci: add quality gates for tests and security"
```

---

## Task 34：补充 README、PROMPT_LOG 与开发说明

- 状态：`[ ]`
- 优先级：P1
- 类型：Docs
- 对应需求：项目开发过程体现 SDD + DDD + TDD

### 目标

补充项目运行、测试、AI 辅助开发记录，方便评审理解项目工程化过程。

### 应补充文件

```text
README.md
docs/PROMPT_LOG.md
docs/API.md
docs/DEVELOPMENT_NOTES.md
```

### README 至少包含

1. 项目简介；
2. V1 功能范围；
3. 暂不实现内容；
4. 本地启动；
5. 环境变量；
6. 测试命令；
7. 目录结构；
8. SDD + DDD + TDD 开发说明；
9. 安全说明：API Key 不进入前端；
10. 已知限制。

### PROMPT_LOG 至少记录

1. 生成 SPEC 的核心 Prompt；
2. 生成 DOMAIN_MODEL 的核心 Prompt；
3. 生成 TEST_PLAN 的核心 Prompt；
4. 生成 AGENTS / IMPLEMENTATION_PLAN 的核心 Prompt；
5. 关键开发任务的 AI Prompt；
6. AI 输出审查与人工修正记录。

### 通过标准

- 新人能按 README 启动；
- 评审能看出工程演进过程；
- Prompt 记录不是简单聊天导出，而是核心提示词和决策记录。

### 建议 Commit

```bash
git commit -m "docs: document setup tests and ai engineering workflow"
```

---

# 4. 推荐执行顺序总览

```text
Task 00：仓库基线检查与技术栈确认
Task 01：建立测试框架与 Fake 基础设施
Task 02：建立共享常量、枚举与基础类型
Task 03：实现 Topic 值对象
Task 04：实现 ExpertCount 值对象
Task 05：实现 HexColor、ParticipantProfile、FocusSummary
Task 06：实现 LLM 输出 Schema 契约
Task 07：实现 DiscussionSession 实体状态
Task 08：实现 Participant 实体状态机
Task 09：实现 MessageContentPolicy 和 Message 实体
Task 10：实现 LineupValidationService
Task 11：实现 DiscussionStartPolicy
Task 12：实现 SpeakerSelectionPolicy
Task 13：实现 InsightGroundingPolicy
Task 14：实现 InMemory Repositories 与 Fake Ports
Task 15：实现 CreateDiscussionAndGenerateLineupUseCase
Task 16：实现 StartDiscussionUseCase
Task 17：实现 RunDiscussionTurnUseCase opening 分支
Task 18：实现 RunDiscussionTurnUseCase expert 分支
Task 19：实现 ExtractInsightsUseCase
Task 20：实现 DiscussionEndingPolicy
Task 21：实现 Summary 与结束 Use Case
Task 22：实现 SQLite Schema 与迁移
Task 23：实现 SQLite Repository
Task 24：实现 HTTP API 接口层
Task 25：实现 SSE EventPublisher 与事件隔离
Task 26：实现后端配置与 LLM Adapter 选择
Task 27：实现 Deepseek Adapter
Task 28：实现前端首页、新建讨论、阵容确认页
Task 29：实现演播厅静态页面与详情恢复
Task 30：实现演播厅 SSE 实时更新与手动结束
Task 31：实现多 discussion E2E 隔离
Task 32：实现 API Key 安全扫描与配置验收
Task 33：建立 CI 与提交前质量门禁
Task 34：补充 README、PROMPT_LOG 与开发说明
```

---

# 5. 每个 Task 的 AI 执行 Prompt 模板

后续让 AI 编码工具执行时，建议使用以下模板：

```md
请严格阅读：

1. AGENTS.md
2. docs/SPEC.md
3. docs/DOMAIN_MODEL.md
4. docs/TEST_PLAN.md
5. docs/IMPLEMENTATION_PLAN.md

现在只执行 IMPLEMENTATION_PLAN.md 中的 Task XX：<任务名称>。

要求：

1. 只完成当前 Task，不要提前实现后续任务。
2. 严格遵守 Red → Green → Refactor。
3. 先写测试并确认失败，再写最小实现。
4. 不允许新增 SPEC.md 中没有的业务功能。
5. 不允许请求真实 Deepseek，不允许依赖真实网络。
6. 不允许把业务规则写进 Controller 或 Infrastructure。
7. 完成后必须说明：
   - 修改了哪些文件；
   - 新增了哪些测试；
   - 运行了哪些命令；
   - 是否通过；
   - 是否存在待确认问题；
   - 建议 Git Commit 信息。
```

---

# 6. Git Commit 建议序列

```bash
git add docs AGENTS.md
git commit -m "docs: add agents and implementation plan"

git commit -m "test: setup test framework and deterministic fakes"
git commit -m "feat(shared): define discussion constants and types"
git commit -m "feat(domain): add Topic value object"
git commit -m "feat(domain): add ExpertCount value object"
git commit -m "feat(domain): validate participant display value objects"
git commit -m "feat(schema): add llm and api contracts"
git commit -m "feat(domain): implement discussion session lifecycle"
git commit -m "feat(domain): implement participant entity and status transitions"
git commit -m "feat(domain): add message content policy"
git commit -m "feat(domain): validate generated lineup"
git commit -m "feat(domain): add discussion start policy"
git commit -m "feat(domain): guard speaker selection rules"
git commit -m "feat(domain): validate insight grounding against transcript"
git commit -m "test(fakes): add in-memory repositories and fake ports"
git commit -m "feat(application): create discussion with generated lineup"
git commit -m "feat(application): start discussion after lineup confirmation"
git commit -m "feat(orchestrator): run opening turn"
git commit -m "feat(orchestrator): run expert discussion turn"
git commit -m "feat(application): extract and publish discussion insights"
git commit -m "feat(domain): add discussion ending policy"
git commit -m "feat(application): generate summary and end discussion"
git commit -m "feat(infra): add sqlite schema migrations"
git commit -m "feat(infra): persist discussion data with sqlite"
git commit -m "feat(api): expose discussion HTTP endpoints"
git commit -m "feat(events): add discussion-scoped sse publisher"
git commit -m "feat(config): select fake or real llm adapters"
git commit -m "feat(infra): add deepseek adapters behind ports"
git commit -m "feat(web): build discussion creation and lineup confirmation pages"
git commit -m "feat(web): build studio detail view"
git commit -m "feat(web): connect studio realtime events"
git commit -m "test: cover multi-discussion isolation"
git commit -m "test: add api key safety checks"
git commit -m "ci: add quality gates for tests and security"
git commit -m "docs: document setup tests and ai engineering workflow"
```

---

# 7. 最终验收清单

V1 完成前，必须逐项检查：

## 7.1 功能闭环

- [ ] 首页展示 running discussion；
- [ ] 用户可创建新 discussion；
- [ ] expertCount 默认 4；
- [ ] topic 为空不能提交；
- [ ] 后端生成 1 host + N experts；
- [ ] participants 字段完整；
- [ ] 阵容确认页显示卡片而非 JSON；
- [ ] 确认阵容后 status=running；
- [ ] phase=opening；
- [ ] 主持人生成开场；
- [ ] 专家基于 transcript 动态发言；
- [ ] 不机械轮流；
- [ ] 同一专家不连续 3 次；
- [ ] 每条 message 保存并推送；
- [ ] 每条 message 后触发 insight；
- [ ] 共识和分歧实时展示；
- [ ] 手动结束生成主持人总结；
- [ ] 自动结束可配置；
- [ ] ended 后不继续专家发言。

## 7.2 架构边界

- [ ] domain 不依赖 SQLite；
- [ ] domain 不依赖 Deepseek SDK；
- [ ] domain 不依赖 SSE；
- [ ] application 只依赖 port；
- [ ] infrastructure 实现 port；
- [ ] controller 不写业务规则；
- [ ] 前端不做发言调度；
- [ ] shared 管理 DTO / schema / constants。

## 7.3 数据与事件隔离

- [ ] Repository 查询按 discussionId；
- [ ] transcript 按 discussionId；
- [ ] insights 按 discussionId；
- [ ] events 按 discussionId；
- [ ] SSE clients 按 discussionId 分组；
- [ ] Orchestrator 输入按 discussionId；
- [ ] A/B discussion E2E 不串台。

## 7.4 安全

- [ ] `.env` 不提交；
- [ ] `.env.example` 不含真实 key；
- [ ] `DEEPSEEK_API_KEY` 只在后端读取；
- [ ] 前端源码不含 API Key；
- [ ] 前端构建产物不含 API Key；
- [ ] 日志不打印 API Key；
- [ ] LLM 原始错误不直接展示给用户。

## 7.5 测试

- [ ] 单元测试通过；
- [ ] 应用服务测试通过；
- [ ] 集成测试通过；
- [ ] E2E smoke 通过；
- [ ] 契约测试通过；
- [ ] 安全扫描通过；
- [ ] 不依赖真实网络；
- [ ] 不依赖真实 Deepseek；
- [ ] 不依赖真实当前时间；
- [ ] 不依赖随机 ID。

---

# 8. 关键提醒

这个计划的核心不是“尽快把页面做出来”，而是防止 AI 编码过程失控。

最重要的三条：

```text
第一，不要跳过测试直接写功能。
第二，不要让 AI 自己发明需求。
第三，不要一次性让 AI 完成整个项目。
```

正确方式是：

```text
Task 01
→ 测试
→ 实现
→ 验证
→ commit
→ Task 02
→ 测试
→ 实现
→ 验证
→ commit
```

这样仓库历史、代码结构、测试覆盖和功能闭环都会更像一个真实的软件工程项目。
