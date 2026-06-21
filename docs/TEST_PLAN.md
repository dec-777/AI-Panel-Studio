# TEST_PLAN.md

# AI 圆桌讨论 Web App MVP TDD 测试驱动开发文档

## 文档说明

本文档严格基于以下三份资料生成：

1. 《项目功能分析实现报告》
2. `docs/SPEC.md`
3. `docs/DOMAIN_MODEL.md`

本文档目标不是泛泛罗列“应该测试什么”，而是把已有需求、领域对象、业务规则、接口契约和异常流程转化为可执行的 TDD 开发顺序。后续 AI 编码工具应按本文档执行：

```text
先写失败测试 Red
→ 实现最小代码 Green
→ 重构结构 Refactor
→ 提交 Git Commit
→ 进入下一步
```

本文档遵循以下约束：

- 不新增 SPEC / DOMAIN_MODEL 中不存在的业务功能；
- 每个测试必须能追溯到功能需求、领域对象、领域服务、Use Case 或业务规则；
- 模型 API、SQLite、SSE、时间、ID、Schema 校验等外部依赖必须通过 Mock / Fake 隔离；
- V1 不依赖真实 API Key、不依赖真实网络、不依赖真实 Deepseek 返回；
- 对资料中标注为“建议 / 待确认 / 非 V1 必需”的内容，测试也必须标注对应状态。

---

# 1. TDD 总体策略

## 1.1 为什么本项目需要 TDD

本项目的核心风险不是“页面能不能画出来”，而是 **AI 输出不可控、讨论状态易混乱、多 discussion 数据容易串台、实时事件和持久化容易不一致**。因此 TDD 的作用是先把不可变的业务规则写成测试，再让 AI 编码工具围绕测试实现代码，避免后续把项目做成普通聊天机器人或机械轮流发言系统。

V1 的 TDD 重点是保证以下闭环可验证：

```text
创建 discussion
→ 生成并校验嘉宾阵容
→ 用户确认后进入 running
→ Orchestrator 后端推进讨论
→ 主持人开场
→ 专家动态发言
→ transcript 追加
→ 专家状态变化
→ insights 实时更新
→ 自动或手动总结
→ discussion ended
→ 多 discussion 隔离
```

## 1.2 必须通过单元测试保障的核心业务规则

| 业务规则 | 对应对象 / 服务 | 关联需求 |
|---|---|---|
| topic 必须非空 | Topic | FR-003 |
| expertCount 默认 4，范围 2-6 | ExpertCount | FR-004、FR-005 |
| discussion 初始状态为 preparing | DiscussionSession | FR-006 |
| participants 完整后才允许 start | DiscussionStartPolicy | FR-011 |
| 每场 discussion 必须 1 个 host + expertCount 个 expert | LineupValidationService | FR-006、FR-007、FR-008 |
| color 必须是合法十六进制颜色 | HexColor / LineupValidationService | FR-008、FR-009 |
| LLM 输出必须通过 Schema，不合法不得入库 | SchemaValidatorPort / LineupValidationService | FR-009 |
| 专家发言应为自然语言，1-2 句，不得 JSON | MessageContentPolicy | FR-015、FR-016、FR-019 |
| 不得展示内部调度表达和隐藏 chain-of-thought | MessageContentPolicy / FocusSummary | FR-016、FR-018、FR-019 |
| 不允许同一专家连续 3 次发言 | SpeakerSelectionPolicy | FR-017 |
| 不应出现严格机械轮流发言 | SpeakerSelectionPolicy | FR-017 |
| consensus / disagreement 必须基于 transcript | InsightGroundingPolicy | FR-020、FR-021、FR-022 |
| ended 后不得继续生成专家发言 | DiscussionSession / DiscussionEndingPolicy | FR-023、FR-024 |
| API Key 只能在后端读取 | Config / Interface / Build Check | FR-028 |

## 1.3 必须通过集成测试保障的流程

| 集成流程 | 涉及模块 | 关联需求 |
|---|---|---|
| 创建 discussion 并保存 participants | API / Use Case / Repository / Fake LLM / Schema | FR-003 至 FR-009 |
| 确认阵容后进入 running | API / StartDiscussionUseCase / Repository / EventPublisher | FR-010、FR-011、FR-014 |
| 一轮讨论推进 | RunDiscussionTurnUseCase / Fake Orchestrator / Fake Speech / MessageRepo / EventRepo | FR-015 至 FR-020、FR-027 |
| 新 message 后更新 insights | MessageRepo / ExtractInsightsUseCase / Fake InsightExtractor | FR-020 至 FR-022 |
| 手动结束并生成总结 | EndDiscussionManuallyUseCase / Fake SummaryGenerator | FR-024 |
| 多 discussion 查询隔离 | SQLite Repository / API / EventPublisher | FR-002、FR-025、FR-026、FR-027 |

## 1.4 必须通过端到端测试保障的用户路径

| 用户路径 | 核心断言 | 关联需求 |
|---|---|---|
| 首页查看 running discussion | 页面显示 topic、expertCount、status、messageCount、updatedAt | FR-001 |
| 创建讨论并进入阵容确认页 | 卡片展示 host + experts，不展示 JSON 原文 | FR-003 至 FR-010 |
| 确认阵容进入演播厅 | status=running，phase=opening，建立事件连接 | FR-011、FR-013、FR-014 |
| 演播厅实时更新 | 看到主持人开场、专家状态变化、transcript 追加、insights 更新 | FR-015 至 FR-020 |
| 手动结束讨论 | 看到主持人总结，status=ended | FR-024 |
| 加入观察已有讨论 | A 页面不出现 B 的消息、insights、事件 | FR-002、FR-025、FR-026 |

## 1.5 必须 Mock / Fake 的外部依赖

| 外部依赖 | 隔离原因 |
|---|---|
| Deepseek V4 Pro / LLM | 输出不稳定、需要 API Key、网络不可控、费用不可控 |
| SQLite 真实文件 | 单元测试不应依赖真实文件；集成测试使用临时库 |
| SSE / WebSocket 网络连接 | 单元测试用 FakeEventPublisher；E2E 再测真实连接 |
| Clock | 让 createdAt / updatedAt 可预测 |
| IdGenerator | 让 discussionId / participantId / messageId 可预测 |
| Schema 校验器 | 应独立测试真实 Schema；应用服务单测中可 Fake 成成功/失败 |
| 文件系统 / .env | API Key 测试不能读取真实密钥；用测试环境变量 |
| 用户输入 | 前端组件测试和 E2E 使用固定输入 |

## 1.6 V1 不适合过度测试的内容

| 内容 | V1 处理 |
|---|---|
| Deepseek 真实稳定性和回答质量 | 不做自动化强断言，只测试 Adapter 错误转换和 Schema 校验 |
| 高并发压测 | V1 本地 MVP，不做复杂压测，只测多 discussion 逻辑隔离 |
| 账号、权限、私有讨论 | 非 V1，不测试 |
| 真实音视频直播 / WebRTC | 非 V1，不测试 |
| 多模型路由 | 非 V1，不测试 |
| Insight 历史版本化 | 非 V1，只测试最新快照 |
| 重新生成阵容 FR-012 | 非 V1 必需，暂不进入主测试；若实现，另建可选测试 |
| 移动端专项适配 | V1 只测响应式基本布局，不做多机型专项矩阵 |

---

# 2. 测试范围定义

## 2.1 必须测试的内容

| 范围 | 必测内容 | 关联需求 / 模型 |
|---|---|---|
| 输入校验 | topic 非空、expertCount 默认值、expertCount 范围 2-6 | FR-003、FR-004、FR-005、Topic、ExpertCount |
| 嘉宾生成 | 1 host + N experts、字段完整、颜色合法、Schema 校验 | FR-006 至 FR-009、LineupGenerationResult |
| 阵容确认 | participants 完整性、preparing → running、phase=opening | FR-010、FR-011、DiscussionStartPolicy |
| 演播厅 | 中文 UI、布局区域、SSE 连接、详情恢复 | FR-013、FR-014 |
| 主持人开场 | speakerRole=host、自然语言、不 JSON、message 归属当前 discussion | FR-015、Message |
| 专家发言 | speakerRole=expert、1-2 句、无内部调度语、无隐藏思维链 | FR-016、MessageContentPolicy |
| Orchestrator 决策 | 后端决策、避免机械轮流、禁止同专家连续 3 次、fallback | FR-017、SpeakerSelectionPolicy |
| 专家状态 | idle → preparing → speaking → idle，focusSummary 公开 | FR-018、Participant |
| transcript | message_created 后追加，展示 speaker 快照 | FR-019、Message、SpeakerSnapshot |
| insights | 新 message 后触发，consensus/disagreements 基于 transcript | FR-020 至 FR-022、DiscussionInsight |
| 结束总结 | 自动/手动进入 closing，host 总结，自然语言，ended 后不可继续发言 | FR-023、FR-024 |
| 多讨论隔离 | discussionId 过滤、事件按 discussionId 推送、Orchestrator 上下文隔离 | FR-025 至 FR-027 |
| 安全配置 | API Key 只在后端环境变量读取，前端构建产物不出现密钥 | FR-028 |

## 2.2 暂不测试或低优先级测试的内容

| 内容 | 原因 | 测试策略 |
|---|---|---|
| FR-012 重新生成阵容 | SPEC 标注非第一版必需 | 不纳入 V1 主线；实现时作为 P2 |
| 账号系统 / 权限系统 | SPEC 明确暂不实现 | 不测试 |
| 真实音视频直播 | SPEC 明确暂不实现 | 不测试 |
| 多模型路由 | SPEC 明确暂不实现 | 不测试 |
| 复杂性能压测 | V1 本地 MVP | 只做基本响应不报错，不做 SLA 压测 |
| 真实 Deepseek 返回质量 | 不稳定且非确定性 | 使用契约测试 + 手动验收，不作为 CI 阻塞 |
| 移动端专项兼容 | V1 只要求响应式 | 仅做基础 viewport E2E |
| Insight 历史版本 | V1 保存最新快照 | 不测试历史回放 |

## 2.3 需要 Mock 的内容

| 依赖 | 是否必须 Mock | 项目实际依据 |
|---|---:|---|
| 模型 API | 是 | 生成阵容、决策、发言、insight、总结都依赖 Deepseek |
| 第三方 API | 是 | 当前仅 Deepseek；不引入其他真实第三方服务 |
| 数据库 | 单测 Mock/Fake；集成测试临时 SQLite | V1 使用 SQLite 持久化 |
| 文件系统 | 是 | .env、SQLite 文件、日志文件不应污染测试环境 |
| 网络请求 | 是 | 单元/集成测试不依赖真实网络 |
| 时间 | 是 | createdAt / updatedAt / event order 要稳定 |
| 随机 ID | 是 | id 可预测，便于断言 |
| 用户输入 | 是 | 前端组件和 E2E 固定输入 |
| SSE / WebSocket | 单测 Fake；E2E 可真实 | 需要验证事件隔离和实时更新 |

---

# 3. 测试金字塔设计

| 测试层级 | 测试目标 | 测试对象 | 推荐工具 | 是否 V1 必须 | 说明 |
|---|---|---|---|---|---|
| 单元测试 | 验证领域规则、值对象、实体状态、领域服务策略 | Topic、ExpertCount、HexColor、DiscussionSession、Participant、LineupValidationService、SpeakerSelectionPolicy、MessageContentPolicy、InsightGroundingPolicy、DiscussionEndingPolicy | 技术栈待确认；若 TypeScript 可用 Vitest / Jest | 是 | 数量最多，运行最快，必须不访问真实 LLM、DB、网络 |
| 应用服务测试 | 验证 Use Case 编排是否正确调用仓储和端口 | CreateDiscussionAndGenerateLineupUseCase、StartDiscussionUseCase、RunDiscussionTurnUseCase、ExtractInsightsUseCase、EndDiscussionManuallyUseCase | Vitest/Jest + InMemory Repository + Fake Ports | 是 | 介于单元和集成之间，重点测流程，不测框架 |
| 集成测试 | 验证 API、Repository、SQLite、Schema、EventPublisher 的组合行为 | HTTP API、SQLite Repository、Schema Validator、Fake LLM Adapter、Fake EventPublisher | Supertest / Fastify.inject / 临时 SQLite / Testcontainers 可选 | 是 | 必须本地稳定运行，不请求真实 Deepseek |
| 端到端测试 | 从用户视角验证完整路径 | 首页、创建讨论、阵容确认、演播厅、结束讨论 | Playwright / Cypress；技术栈待确认 | 是 | 使用 Fake LLM 后端测试模式，避免网络和 API Key |
| 回归测试 | 防止核心规则被改坏 | 所有 P0/P1 自动化测试集 | CI 自动运行 | 是 | 每次提交和 PR 必跑 |
| 冒烟测试 | 快速判断系统是否可启动、核心闭环是否可用 | 首页可打开、API health、创建讨论 Fake 流程 | npm scripts / Playwright smoke | 是 | 适合提交前和部署前快速检查 |
| 契约测试 | 验证 LLM 输出 Schema、API DTO、SSE event payload | shared schemas、LineupGenerationResult、OrchestratorDecision、InsightExtractionResult、API 响应 | Zod / JSON Schema / Ajv；技术栈待确认 | 是 | AI 工程化项目必须覆盖 |
| 性能测试 | 发现明显卡死或无限循环 | Orchestrator turn 上限、transcript 渲染 | 简单超时断言 | 低优先级 | V1 不做复杂压测 |

---

# 4. 功能需求到测试用例映射

| 功能需求编号 | 功能名称 | 测试类型 | 测试用例编号 | 测试目标 | 预期结果 |
|---|---|---|---|---|---|
| FR-001 | 展示正在进行的讨论列表 | 集成 / E2E | TC-FR001-01 | 首页 API 优先返回 running discussion | 返回 items 包含 topic、expertCount、status、messageCount、updatedAt |
| FR-001 | 展示正在进行的讨论列表 | 集成 | TC-FR001-02 | ended 不进入首页主列表 | ended discussion 不出现在 running 主列表 |
| FR-002 | 加入观察已有讨论 | E2E / 集成 | TC-FR002-01 | 进入 A discussion 恢复 A 状态 | 页面只显示 A 的 participants、messages、insights |
| FR-002 | 加入观察已有讨论 | 集成 | TC-FR002-02 | A/B 查询隔离 | 查询 A 不返回 B 的 message |
| FR-003 | 输入讨论话题 | 单元 / 接口 | TC-FR003-01 | topic 非空校验 | 空字符串或空白字符串被拒绝 |
| FR-003 | 输入讨论话题 | E2E | TC-FR003-02 | 前端空 topic 阻止提交 | 显示“请输入讨论话题” |
| FR-004 | 设置专家人数 | 单元 / E2E | TC-FR004-01 | 默认 expertCount=4 | 未设置时创建请求使用 4 |
| FR-005 | 限制专家人数范围 | 单元 / 接口 | TC-FR005-01 | expertCount 小于 2 被拒绝 | 返回校验错误；提示“请选择 2 到 6 位专家” |
| FR-005 | 限制专家人数范围 | 单元 / 接口 | TC-FR005-02 | expertCount 大于 6 被拒绝 | 返回校验错误；提示“请选择 2 到 6 位专家” |
| FR-005 | 限制专家人数范围 | 单元 | TC-FR005-03 | 非整数 expertCount 被拒绝 | 1.5、NaN、字符串均非法 |
| FR-006 | 创建 discussion 并生成阵容 | 应用 / 集成 | TC-FR006-01 | 合法输入创建 preparing discussion | 保存 discussion，status=preparing，messageCount=0 |
| FR-006 | 创建 discussion 并生成阵容 | 应用 | TC-FR006-02 | Fake LLM 返回合法阵容后保存 participants | 返回 1 host + N experts |
| FR-007 | 生成主持人 | 单元 / 契约 | TC-FR007-01 | host 数量必须等于 1 | 0 个或 2 个 host 校验失败 |
| FR-007 | 生成主持人 | 单元 | TC-FR007-02 | host 字段完整 | 缺任一字段失败 |
| FR-008 | 生成专家嘉宾 | 单元 / 契约 | TC-FR008-01 | experts.length 等于 expertCount | 数量不一致失败 |
| FR-008 | 生成专家嘉宾 | 单元 | TC-FR008-02 | expert role 必须为 expert | role 错误失败 |
| FR-008 | 生成专家嘉宾 | 单元 | TC-FR008-03 | color 为合法十六进制 | 非 hex color 失败 |
| FR-009 | Schema 校验模型输出 | 契约 / 应用 | TC-FR009-01 | 非 JSON 输出不得入库 | 返回 422，不保存 participants |
| FR-009 | Schema 校验模型输出 | 契约 | TC-FR009-02 | 字段缺失不得进入确认页 | Schema 校验失败 |
| FR-010 | 展示阵容确认页 | E2E | TC-FR010-01 | 前端展示卡片而不是 JSON 原文 | 页面显示姓名/职业/Title/立场/颜色，不显示原始 JSON |
| FR-011 | 确认阵容并开始讨论 | 应用 / 集成 | TC-FR011-01 | 完整 participants 才能 start | status=running，phase=opening |
| FR-011 | 确认阵容并开始讨论 | 应用 / 接口 | TC-FR011-02 | participants 不完整不能 start | 返回 409 |
| FR-012 | 重新生成阵容 | 暂不测试 | TC-FR012-01 | 非 V1 必需 | 若未实现，不进入 V1 阻塞测试 |
| FR-013 | 展示演播厅布局 | E2E | TC-FR013-01 | 演播厅显示核心区域 | 主题、状态、专家小窗、transcript、共识分歧、结束按钮存在 |
| FR-013 | 展示演播厅布局 | E2E | TC-FR013-02 | 中文 UI 与独立滚动 | 核心区域中文展示，容器可独立滚动 |
| FR-014 | 建立实时事件连接 | 集成 / E2E | TC-FR014-01 | SSE 按 discussionId 连接 | A 连接只接收 A 事件 |
| FR-015 | 主持人开场 | 应用 / 集成 | TC-FR015-01 | running 后生成 host opening message | speakerRole=host，content 为自然语言 |
| FR-015 | 主持人开场 | 单元 | TC-FR015-02 | 开场不得为 JSON | JSON 字符串被 MessageContentPolicy 拒绝 |
| FR-016 | 专家动态发言 | 应用 / 单元 | TC-FR016-01 | 专家发言 1-2 句 | 超过 2 句被拒绝或重试 |
| FR-016 | 专家动态发言 | 单元 | TC-FR016-02 | 不得包含“我举手”等内部表达 | 内容校验失败 |
| FR-016 | 专家动态发言 | 单元 | TC-FR016-03 | 不得展示隐藏思维链 | 包含 chain-of-thought 标记时失败 |
| FR-017 | 避免机械轮流 | 单元 / 应用 | TC-FR017-01 | 同一专家不连续 3 次 | 第 3 次同专家决策被拒绝 |
| FR-017 | 避免机械轮流 | 单元 | TC-FR017-02 | 检测严格 Expert1→2→3→4→1 循环 | 固定循环模式被标记为不合规 |
| FR-017 | 避免机械轮流 | 应用 | TC-FR017-03 | Orchestrator 返回非法 nextSpeakerId fallback | 使用规则 fallback 或进入 closing |
| FR-018 | 专家状态实时更新 | 应用 / E2E | TC-FR018-01 | 状态按 preparing→speaking→idle 推送 | EventPublisher 收到三类状态事件 |
| FR-018 | 专家状态实时更新 | 单元 | TC-FR018-02 | focusSummary 不含隐藏推理 | 含“思维链/推理过程”内容被拒绝 |
| FR-019 | transcript 实时追加 | 集成 / E2E | TC-FR019-01 | message_created 后前端追加 message | transcript 展示 speakerName、speakerTitle、content |
| FR-019 | transcript 实时追加 | 单元 | TC-FR019-02 | transcript 不展示内部调度事件 | 内部事件不会生成 Message |
| FR-020 | 新发言后提炼共识与分歧 | 应用 / 集成 | TC-FR020-01 | 每次保存 message 后触发 ExtractInsights | 保存 latest insight 并推送 insights_updated |
| FR-021 | 共识基于 transcript | 单元 | TC-FR021-01 | consensus 不得引入外部事实 | 无语义依据的 consensus 被拒绝或降级为空 |
| FR-022 | 分歧基于观点冲突 | 单元 | TC-FR022-01 | disagreement 对应不同立场发言 | 无冲突依据的 disagreement 被拒绝 |
| FR-023 | 自动结束讨论 | 应用 / 集成 | TC-FR023-01 | 达到 maxMessages 进入 closing 并总结 | host 生成 summary，status=ended |
| FR-023 | 自动结束讨论 | 单元 | TC-FR023-02 | ended 后不得继续生成专家发言 | RunDiscussionTurn 停止 |
| FR-024 | 手动结束讨论 | 应用 / E2E | TC-FR024-01 | running 时手动结束 | 保存 summary message，status=ended，phase=ended |
| FR-024 | 手动结束讨论 | 接口 | TC-FR024-02 | 非 running 状态不能手动结束 | 返回 400 或幂等返回 ended，需统一实现 |
| FR-025 | 数据隔离 | 集成 | TC-FR025-01 | Repository 查询必须带 discussionId | A 查询不返回 B 数据 |
| FR-026 | 事件流隔离 | 集成 / E2E | TC-FR026-01 | EventPublisher 按 discussionId 推送 | A 事件不推给 B |
| FR-027 | Orchestrator 隔离 | 应用 / 集成 | TC-FR027-01 | 每个 discussion 独立上下文 | A 的 transcript 不参与 B 的决策 |
| FR-028 | API Key 仅后端保存 | 单元 / 静态检查 | TC-FR028-01 | 前端源码和构建产物不含 API Key | 不出现 DEEPSEEK_API_KEY 值或 VITE_DEEPSEEK_API_KEY |

---

# 5. 领域模型测试设计

## 5.1 实体测试

| 测试对象 | 测试编号 | 测试目标 | 输入 | 预期输出 | 关联需求 |
|---|---|---|---|---|---|
| DiscussionSession | TC-ENT-DS-01 | 合法创建 discussion | topic 合法，expertCount=4 | status=preparing，phase=null，messageCount=0 | FR-006 |
| DiscussionSession | TC-ENT-DS-02 | topic 为空时拒绝创建 | topic="" | 抛出领域错误 | FR-003 |
| DiscussionSession | TC-ENT-DS-03 | preparing→running 合法 | participants 完整后 start | status=running，phase=opening | FR-011 |
| DiscussionSession | TC-ENT-DS-04 | ended 后拒绝继续发言 | status=ended 后 run turn | 返回停止或抛出业务错误 | FR-023 |
| DiscussionSession | TC-ENT-DS-05 | messageCount 不得为负 | messageCount=-1 | 创建失败 | FR-019、FR-023 |
| Participant | TC-ENT-P-01 | 合法创建 host | role=host，字段完整，hex color | status=idle | FR-007 |
| Participant | TC-ENT-P-02 | 合法创建 expert | role=expert，字段完整 | status=idle | FR-008 |
| Participant | TC-ENT-P-03 | 非法 role 被拒绝 | role=system | 创建失败 | FR-007、FR-008 |
| Participant | TC-ENT-P-04 | 状态流转合法 | idle→preparing→speaking→idle | 状态依次变化 | FR-018 |
| Participant | TC-ENT-P-05 | 非法状态流转拒绝 | idle→speaking | 抛出状态错误 | FR-018 |
| Message | TC-ENT-M-01 | 合法创建 host message | speakerRole=host，自然语言 content | Message 创建成功 | FR-015 |
| Message | TC-ENT-M-02 | 合法创建 expert message | speakerRole=expert，1-2 句 | Message 创建成功 | FR-016 |
| Message | TC-ENT-M-03 | Message 创建后不可变 | 修改 content | 不允许直接修改 | FR-019 |
| Message | TC-ENT-M-04 | participantId 必须属于同一 discussion | discussionId=A，participantId 属于 B | 创建失败 | FR-025 |
| DiscussionInsight | TC-ENT-I-01 | 初始化空快照 | discussionId=A | consensus=[]，disagreements=[] | FR-020 |
| DiscussionInsight | TC-ENT-I-02 | 覆盖最新快照 | 新 insight result | 只保存最新 consensus/disagreements | FR-020 |
| DiscussionEvent | TC-ENT-E-01 | 合法创建事件 | discussionId、type、payload | 事件创建成功 | FR-014 |
| DiscussionEvent | TC-ENT-E-02 | payload 与 type 不匹配 | type=message_created 但无 message | 校验失败 | FR-014、FR-019 |

## 5.2 值对象测试

| 测试对象 | 测试编号 | 测试目标 | 输入 | 预期输出 | 关联需求 |
|---|---|---|---|---|---|
| Topic | TC-VO-TOPIC-01 | 接受合法 topic | "AI 是否会取代初级程序员" | value 保存去除首尾空白后的内容 | FR-003 |
| Topic | TC-VO-TOPIC-02 | 拒绝空 topic | "" / "   " | 抛出校验错误 | FR-003 |
| Topic | TC-VO-TOPIC-03 | 主题过短规则待确认 | "AI" | 标注：验收标准不足，需要补充最小长度 | FR-003、异常 12.2 |
| ExpertCount | TC-VO-EC-01 | 默认值为 4 | undefined | value=4 | FR-004 |
| ExpertCount | TC-VO-EC-02 | 接受 V1 范围内整数 | 2、4、6 | 创建成功 | FR-005 |
| ExpertCount | TC-VO-EC-03 | 拒绝小于 2 或大于 6 | 1、7 | 校验错误；提示“请选择 2 到 6 位专家” | FR-005 |
| ExpertCount | TC-VO-EC-04 | 拒绝非整数 | 3.5 / "4" | 校验错误 | FR-005 |
| HexColor | TC-VO-COLOR-01 | 接受合法 hex | "#2563EB" | 创建成功 | FR-008 |
| HexColor | TC-VO-COLOR-02 | 拒绝非法颜色 | "blue" / "#12" | 创建失败 | FR-008 |
| MessageContent | TC-VO-MC-01 | 接受自然语言 | "我认为..." | 创建成功 | FR-015、FR-016 |
| MessageContent | TC-VO-MC-02 | 拒绝 JSON | '{"text":"..."}' | 校验失败 | FR-015、FR-016 |
| MessageContent | TC-VO-MC-03 | 拒绝内部调度表达 | "我举手..." | 校验失败 | FR-016、FR-019 |
| MessageContent | TC-VO-MC-04 | expert 超过 2 句时拒绝 | 3 句专家发言 | 校验失败或触发重试 | FR-016 |
| SpeakerSnapshot | TC-VO-SS-01 | 保存发言人快照 | speakerName/title/color | Message 展示不受 Participant 后续修改影响 | FR-019 |
| FocusSummary | TC-VO-FS-01 | 接受公开关注点 | "准备从教育成本角度补充" | 创建成功 | FR-018 |
| FocusSummary | TC-VO-FS-02 | 拒绝隐藏推理描述 | "我的思维链是..." | 校验失败 | FR-018 |
| InsightItem | TC-VO-II-01 | 接受非空一句话 insight | "多位专家认为..." | 创建成功 | FR-020 |
| InsightItem | TC-VO-II-02 | 拒绝空 insight | "" | 创建失败 | FR-020 |
| OrchestratorDecision | TC-VO-OD-01 | 接受合法决策 | nextSpeakerId 存在，shouldEnd=false | 创建成功 | FR-017 |
| OrchestratorDecision | TC-VO-OD-02 | shouldEnd=true 时进入总结 | action=summary | nextSpeaker 应为 host 或无需专家 | FR-023 |

## 5.3 聚合测试

| 测试对象 | 测试编号 | 测试目标 | 输入 | 预期输出 | 关联需求 |
|---|---|---|---|---|---|
| DiscussionSessionAggregate | TC-AGG-DS-01 | 聚合根保护 start 规则 | discussion + incomplete participants | 不允许 running | FR-011 |
| DiscussionSessionAggregate | TC-AGG-DS-02 | 聚合内 discussionId 一致 | participants/messages 含 B 数据 | 聚合拒绝 | FR-025 |
| DiscussionSessionAggregate | TC-AGG-DS-03 | 结束后状态一致 | summary 保存后 end | status=ended，phase=ended | FR-023、FR-024 |
| ParticipantAggregate | TC-AGG-P-01 | 外部不能绕过状态机 | 直接设置 speaking | 拒绝或只能通过方法变更 | FR-018 |
| MessageAggregate | TC-AGG-M-01 | Message 创建必须带 speaker snapshot | 缺 speakerName/title/color | 创建失败 | FR-019 |
| DiscussionInsightAggregate | TC-AGG-I-01 | insight 只归属一个 discussion | insight.discussionId=A | 不能写入 B | FR-025 |
| DiscussionEventAggregate | TC-AGG-E-01 | 事件 payload 与 type 匹配 | wrong payload | 创建失败 | FR-014、FR-026 |

## 5.4 领域服务测试

| 测试对象 | 测试编号 | 测试目标 | 输入 | 预期输出 | 关联需求 |
|---|---|---|---|---|---|
| LineupValidationService | TC-DS-LVS-01 | 校验 1 host + N experts | host 1 个，experts=expertCount | 校验通过 | FR-006、FR-007、FR-008 |
| LineupValidationService | TC-DS-LVS-02 | host 缺失或重复失败 | host 0/2 个 | InvalidLineupError | FR-007 |
| LineupValidationService | TC-DS-LVS-03 | 字段缺失失败 | 缺 name/title/color | InvalidLineupError | FR-009 |
| DiscussionStartPolicy | TC-DS-DSP-01 | 完整 participants 允许 start | 1 host + N experts | StartAllowed | FR-011 |
| DiscussionStartPolicy | TC-DS-DSP-02 | status 非 preparing 拒绝 start | status=ended | StartRejected | FR-011 |
| SpeakerSelectionPolicy | TC-DS-SSP-01 | nextSpeakerId 必须存在 | unknown id | 决策失败或 fallback | FR-017 |
| SpeakerSelectionPolicy | TC-DS-SSP-02 | 禁止同一专家连续 3 次 | 最近两条同 expert，决策仍选该 expert | 拒绝 | FR-017 |
| SpeakerSelectionPolicy | TC-DS-SSP-03 | 检测机械轮流 | E1,E2,E3,E4,E1 模式 | 标记风险并拒绝继续固定循环 | FR-017 |
| MessageContentPolicy | TC-DS-MCP-01 | host 开场自然语言 | host + opening + text | 通过 | FR-015 |
| MessageContentPolicy | TC-DS-MCP-02 | expert 1-2 句 | expert + 2 sentences | 通过 | FR-016 |
| MessageContentPolicy | TC-DS-MCP-03 | JSON / 内部调度 / 思维链失败 | JSON / “我举手” / “chain-of-thought” | 拒绝 | FR-016、FR-019 |
| InsightGroundingPolicy | TC-DS-IGP-01 | consensus 基于 transcript | transcript 中可找到语义依据 | 通过 | FR-021 |
| InsightGroundingPolicy | TC-DS-IGP-02 | 外部事实 insight 失败 | transcript 未出现该事实 | 拒绝或降级为空 | FR-021 |
| InsightGroundingPolicy | TC-DS-IGP-03 | disagreement 必须有观点冲突 | 至少两条不同立场发言 | 通过 | FR-022 |
| DiscussionEndingPolicy | TC-DS-DEP-01 | maxMessages 达到上限应 closing | messageCount=maxMessages | shouldClose=true | FR-023 |
| DiscussionEndingPolicy | TC-DS-DEP-02 | manual end 只允许 running | status=preparing/ended | 拒绝或幂等返回 ended | FR-024 |

## 5.5 V1 可判定算法

以下算法用于自动化测试中的确定性断言，不代表复杂 NLP 或最终产品质量评估。

### 5.5.1 机械轮流判定算法

测试输入：

- `expertIdsInLineupOrder`：按阵容顺序排列的 expertId，例如 `[E1, E2, E3, E4]`。
- `recentExpertSpeakerIds`：只包含专家发言的最近序列，忽略 host message，例如 `[E1, E2, E3, E4, E1]`。
- `candidateNextSpeakerId`：OrchestratorDecision 给出的下一位专家，例如 `E2`。

判定输出：

- `allowed: boolean`
- `reason: unknown_speaker | same_expert_three_times | strict_rotation | ok`

V1 判定规则：

1. `candidateNextSpeakerId` 不在当前 discussion experts 中时，输出 `unknown_speaker`。
2. 最近两条专家发言都来自同一专家，且 candidate 仍为该专家时，输出 `same_expert_three_times`。
3. 当 `recentExpertSpeakerIds` 的尾部已经形成完整阵容顺序循环的开头，例如 `[E1,E2,E3,E4,E1]`，且 candidate 为顺序中的下一位 `E2` 时，输出 `strict_rotation`。
4. 只检测“严格按阵容顺序循环”的模式；不要求复杂随机性，也不要求每轮都打乱。

必须覆盖的断言：

- 输入 `[E1,E1] + candidate E1`，断言 rejected，reason=`same_expert_three_times`。
- 输入 `[E1,E2,E3,E4,E1] + candidate E2`，断言 rejected，reason=`strict_rotation`。
- 输入 `[E1,E3,E2,E4,E1] + candidate E3`，断言不因机械轮流被拒绝。

### 5.5.2 Insight grounding 判定算法

测试输入：

- `transcriptMessages`：当前 discussion 的 message 列表，至少包含 `id`、`participantId`、`speakerRole`、`content`、`stance`。
- `candidateInsight`：InsightExtractor 返回的 consensus / disagreements 字符串数组。
- `relatedMessageIds?`：测试夹具可为 InsightItem 提供来源 messageId，用于确定性断言。

判定输出：

- `acceptedItems: InsightItem[]`
- `rejectedItems: { content, reason }[]`

V1 判定规则：

1. 若提供 `relatedMessageIds`，所有 ID 必须存在于当前 discussion transcript，否则 reject。
2. consensus 至少需要 1 条非 host message 作为依据；测试中可通过 `relatedMessageIds` 指定，或让 insight 文本包含 transcript 中的连续关键短语。
3. disagreement 至少需要 2 条来自不同 participant 的非 host message 作为依据，并且测试 fixture 必须显式标注两条消息的立场冲突。
4. 无依据 insight 可以被拒绝或降级为空，但不得写入最新快照。
5. V1 不做 embedding、外部搜索或复杂事实证明。

必须覆盖的断言：

- transcript 中存在“AI 会替代重复性初级工作”，candidate consensus 使用同一关键短语，断言 accepted。
- candidate consensus 引入 transcript 中不存在的外部事实，断言 rejected 或 dropped。
- disagreement 的 relatedMessageIds 只指向同一 participant，断言 rejected。
- disagreement 的 relatedMessageIds 指向两个不同 participant 且 fixture 标注冲突，断言 accepted。

## 5.6 测试用例书写模板

每个自动化测试必须写清楚：

| 项目 | 要求 |
|---|---|
| 输入 | 固定 DTO、fixtures、Fake 返回值、当前状态 |
| 执行 | 调用的实体方法、领域服务、Use Case、HTTP 接口或页面操作 |
| 输出 | 返回值、保存的数据、发布的事件、UI 文本 |
| 断言 | 至少断言一个业务结果和一个边界条件；隔离类测试必须同时构造 A/B 数据 |

---

# 6. 应用服务 / Use Case 测试设计

## Use Case Test：ListDiscussionsUseCase

* 对应功能需求：FR-001
* 测试目标：返回首页讨论列表，优先展示 running，必要时支持 status 过滤。
* 需要准备的数据：running discussion A、preparing discussion B、ended discussion C。
* 需要 Mock 的依赖：DiscussionSessionRepository 可用 InMemory 或临时 SQLite。
* 正常场景测试：不传 status 时返回 running 优先；传 status=running 时只返回 running。
* 异常场景测试：Repository 抛错时返回应用错误。
* 边界场景测试：无 discussion 时返回空 items 和 total=0。
* 预期结果：DTO 包含 id、topic、expertCount、status、phase、messageCount、updatedAt。
* 推荐测试文件名：`tests/unit/application/list_discussions_use_case.test.ts`

## Use Case Test：GetDiscussionDetailUseCase

* 对应功能需求：FR-002、FR-010、FR-013、FR-019、FR-020、FR-025
* 测试目标：进入确认页或演播厅时恢复单个 discussion 的完整状态，并保证数据隔离。
* 需要准备的数据：discussion A/B，各自 participants、messages、insights。
* 需要 Mock 的依赖：DiscussionSessionRepository、ParticipantRepository、MessageRepository、DiscussionInsightRepository。
* 正常场景测试：查询 A 返回 A 的 discussion、participants、messages、insights。
* 异常场景测试：discussion 不存在返回 NotFound。
* 边界场景测试：A 无 messages 时返回空 transcript。
* 预期结果：不混入 B 的任何数据。
* 推荐测试文件名：`tests/unit/application/get_discussion_detail_use_case.test.ts`

## Use Case Test：CreateDiscussionAndGenerateLineupUseCase

* 对应功能需求：FR-003、FR-004、FR-005、FR-006、FR-007、FR-008、FR-009
* 测试目标：先创建 preparing discussion，再通过 Fake LLM 生成阵容，Schema 与领域规则通过后保存 participants。
* 需要准备的数据：合法 topic、expertCount=4；FakeLineupGenerator 返回 1 host + 4 experts。
* 需要 Mock 的依赖：LineupGeneratorPort、SchemaValidatorPort、IdGeneratorPort、ClockPort、Repositories。
* 正常场景测试：合法输入返回 discussion 和完整 participants。
* 异常场景测试：
  * topic 为空返回 400 类应用错误；
  * expertCount 非法返回校验错误；
  * LLM 超时返回模型错误，discussion 标记 failed 或不落库，需实现统一；
  * Schema 失败返回 422，不保存 participants。
* 边界场景测试：expertCount 未传时使用默认 4。
* 预期结果：discussion.status=preparing；participants 中 host=1、experts=expertCount；每位字段完整。
* 推荐测试文件名：`tests/unit/application/create_discussion_and_generate_lineup_use_case.test.ts`

## Use Case Test：StartDiscussionUseCase

* 对应功能需求：FR-010、FR-011、FR-014、FR-015
* 测试目标：完整阵容确认后 discussion 从 preparing 进入 running/opening，并发布 discussion_started 事件。
* 需要准备的数据：preparing discussion + 1 host + N experts。
* 需要 Mock 的依赖：Repositories、FakeEventPublisher、FakeOrchestratorRunner。
* 正常场景测试：完整 participants 后 start 成功。
* 异常场景测试：
  * discussion 不存在；
  * status 不是 preparing；
  * participants 不完整；
  * host 重复或缺失。
* 边界场景测试：重复 start 的行为需统一为 400 或幂等返回 running；若 SPEC 未明确，标注“验收标准不足，需要补充”。
* 预期结果：status=running，phase=opening，事件已保存并推送。
* 推荐测试文件名：`tests/unit/application/start_discussion_use_case.test.ts`

## Use Case Test：RunDiscussionTurnUseCase

* 对应功能需求：FR-015、FR-016、FR-017、FR-018、FR-019、FR-020、FR-023、FR-027
* 测试目标：执行一轮后端 Orchestrator 推进，完成选人、状态更新、发言生成、message 保存、事件推送、insight 触发。
* 需要准备的数据：running discussion、host、experts、已有 transcript。
* 需要 Mock 的依赖：OrchestratorDecisionPort、SpeechGeneratorPort、EventPublisherPort、ExtractInsightsUseCase、ClockPort、IdGeneratorPort。
* 正常场景测试：
  * phase=opening 时选择 host 开场；
  * phase=debate 时根据 Fake Decision 选择 expert；
  * 保存 message 后 messageCount+1；
  * 推送 agent_status_update、message_created、insights_updated。
* 异常场景测试：
  * nextSpeakerId 不存在；
  * 同一专家连续 3 次；
  * SpeechGenerator 超时；
  * content 为 JSON 或超过 2 句；
  * discussion 非 running 时停止。
* 边界场景测试：messageCount 达到 maxMessages 时进入 closing。
* 预期结果：单轮所有状态和事件一致，不跨 discussion 读取 transcript。
* 推荐测试文件名：`tests/unit/application/run_discussion_turn_use_case.test.ts`

## Use Case Test：ExtractInsightsUseCase

* 对应功能需求：FR-020、FR-021、FR-022
* 测试目标：每次新发言后基于当前 transcript 更新最新共识与分歧快照。
* 需要准备的数据：包含至少两位专家观点的 transcript。
* 需要 Mock 的依赖：InsightExtractorPort、SchemaValidatorPort、EventPublisherPort、MessageRepository、DiscussionInsightRepository。
* 正常场景测试：Fake InsightExtractor 返回合法 consensus/disagreements，保存并推送 insights_updated。
* 异常场景测试：
  * InsightExtractor 失败；
  * Schema 校验失败；
  * insight 引入 transcript 之外事实。
* 边界场景测试：transcript 为空或只有主持人开场时，允许返回空 consensus/disagreements。
* 预期结果：失败不应中断整场讨论；保留上一版 insights。
* 推荐测试文件名：`tests/unit/application/extract_insights_use_case.test.ts`

## Use Case Test：GenerateSummaryAndEndDiscussionUseCase

* 对应功能需求：FR-023、FR-024
* 测试目标：生成主持人自然语言总结并将 discussion 标记为 ended。
* 需要准备的数据：running/closing discussion、host、完整 transcript、current insights。
* 需要 Mock 的依赖：SummaryGeneratorPort、EventPublisherPort、Repositories、ClockPort、IdGeneratorPort。
* 正常场景测试：Fake SummaryGenerator 返回自然语言总结，保存 host summary message。
* 异常场景测试：
  * SummaryGenerator 失败；
  * summary 为 JSON；
  * host 不存在。
* 边界场景测试：重复 end 的行为需幂等或返回 400，需实现统一；若无明确验收，标注“验收标准不足，需要补充”。
* 预期结果：summary message 已保存，status=ended，phase=ended，推送 discussion_summary 和 discussion_ended。
* 推荐测试文件名：`tests/unit/application/generate_summary_and_end_discussion_use_case.test.ts`

## Use Case Test：EndDiscussionManuallyUseCase

* 对应功能需求：FR-024
* 测试目标：用户点击结束讨论时停止继续专家发言，并进入总结流程。
* 需要准备的数据：running discussion。
* 需要 Mock 的依赖：OrchestratorRunnerPort、GenerateSummaryAndEndDiscussionUseCase / SummaryGeneratorPort。
* 正常场景测试：running discussion 可手动结束。
* 异常场景测试：preparing discussion 不能手动结束；summary 失败返回错误。
* 边界场景测试：ended 再点击结束是否幂等，验收标准不足，需要补充。
* 预期结果：最终 status=ended，不再生成专家发言。
* 推荐测试文件名：`tests/unit/application/end_discussion_manually_use_case.test.ts`

## Use Case Test：ConnectDiscussionEventStreamUseCase

* 对应功能需求：FR-014、FR-026
* 测试目标：建立按 discussionId 隔离的事件流。
* 需要准备的数据：discussion A/B，事件 A1/B1。
* 需要 Mock 的依赖：EventStreamServerPort、DiscussionEventRepository。
* 正常场景测试：A 连接只接收 A 事件。
* 异常场景测试：discussion 不存在返回 404。
* 边界场景测试：lastEventId 恢复；若 V1 不实现断线恢复，则标注为可选。
* 预期结果：连接关闭后清理客户端。
* 推荐测试文件名：`tests/unit/application/connect_discussion_event_stream_use_case.test.ts`

---

# 7. 接口测试设计

## 7.1 API 接口测试

| 接口名称 | 请求输入 | 响应输出 | 状态码或错误码 | 参数缺失场景 | 参数非法场景 | 权限或配置异常场景 | 推荐测试文件名 |
|---|---|---|---|---|---|---|---|
| `GET /api/discussions` | `status? limit? offset?` | `{ items, total }` | 200 / 500 | 无 | status 非枚举值返回 400，若实现过滤校验 | DB 查询失败 500 | `tests/integration/http/get_discussions.test.ts` |
| `POST /api/discussions` | `{ topic, expertCount }` | `{ discussion, participants }` | 201 / 400 / 422 / 502 / 500 | 缺 topic 返回 400；缺 expertCount 使用默认 4 | topic 空、expertCount 非法返回 400；LLM 非 JSON 返回 422 | 缺 DEEPSEEK_API_KEY 时真实 Adapter 启动失败；测试用 Fake | `tests/integration/http/post_discussions.test.ts` |
| `GET /api/discussions/:id` | path: discussionId | `{ discussion, participants, messages, insights }` | 200 / 404 / 500 | 缺 id 路由不匹配 | id 不存在返回 404 | DB 异常 500 | `tests/integration/http/get_discussion_detail.test.ts` |
| `POST /api/discussions/:id/start` | path: discussionId | `{ discussionId, status, phase }` | 200 / 400 / 404 / 409 / 500 | 缺 id 路由不匹配 | 非 preparing 返回 400；participants 不完整返回 409 | OrchestratorRunner 启动失败 500 或 failed，需统一 | `tests/integration/http/start_discussion.test.ts` |
| `GET /api/discussions/:id/events` | path: discussionId，`Last-Event-ID?` | SSE stream | 200 / 404 / 500 | 缺 id 路由不匹配 | id 不存在 404 | SSE 建立失败 500 | `tests/integration/http/discussion_events_sse.test.ts` |
| `GET /api/discussions/:id/messages` | path: discussionId，`limit? before?` | `{ items }` | 200 / 404 / 500 | 缺 id 路由不匹配 | limit 非数字返回 400，若实现 | DB 异常 500 | `tests/integration/http/get_messages.test.ts` |
| `GET /api/discussions/:id/insights` | path: discussionId | `{ discussionId, consensus, disagreements, updatedAt }` | 200 / 404 / 500 | 缺 id 路由不匹配 | id 不存在 404 | DB 异常 500 | `tests/integration/http/get_insights.test.ts` |
| `POST /api/discussions/:id/end` | path: discussionId，body `{ reason }` | `{ discussionId, status, summaryMessageId }` | 200 / 400 / 404 / 500 | 缺 id 路由不匹配 | 非 running 返回 400 或幂等；需统一 | SummaryGenerator 失败 500 或 failed；测试用 Fake | `tests/integration/http/end_discussion.test.ts` |

## 7.2 前端交互接口测试

| 交互名称 | 输入 | 预期 UI 响应 | 异常场景 | 推荐测试文件名 |
|---|---|---|---|---|
| 新建讨论表单 | topic、expertCount | 点击后请求 `POST /api/discussions` | topic 空显示中文提示 | `tests/e2e/create_discussion.spec.ts` |
| 阵容确认页 | 后端 participants | 展示主持人卡片和专家卡片 | 不显示 JSON 原文 | `tests/e2e/lineup_confirm.spec.ts` |
| 演播厅事件接收 | SSE events | 追加 transcript、更新状态、更新 insights | 断线后显示重连或恢复状态 | `tests/e2e/studio_events.spec.ts` |
| 结束讨论按钮 | click | 请求 `POST /api/discussions/:id/end` 并展示总结 | 总结失败显示中文错误 | `tests/e2e/manual_end.spec.ts` |

---

# 8. 集成测试设计

| 集成测试编号 | 测试流程 | 涉及模块 | 使用真实组件还是 Fake 组件 | 数据准备 | 执行步骤 | 预期结果 | 清理方式 |
|---|---|---|---|---|---|---|---|
| TC-INT-001 | 创建 discussion 并保存 participants | HTTP API、CreateUseCase、SQLite Repo、Schema | 临时 SQLite + Fake LLM | 合法 topic、expertCount=4、Fake lineup | POST /api/discussions | 201；DB 有 1 discussion、5 participants | 删除临时 DB |
| TC-INT-002 | Schema 失败不入库 | API、SchemaValidator、Repo | 临时 SQLite + Fake LLM 返回非法结构 | 非 JSON 或缺字段 lineup | POST /api/discussions | 422；participants 表无记录 | 删除临时 DB |
| TC-INT-003 | 确认阵容后 running | API、StartUseCase、EventRepo、EventPublisher | 临时 SQLite + Fake EventPublisher | preparing discussion +完整 participants | POST /api/discussions/:id/start | status=running，phase=opening，有 discussion_started event | 清库 |
| TC-INT-004 | participants 不完整不能 start | API、StartPolicy、Repo | 临时 SQLite | 缺 host 或专家不足 | POST start | 409；status 保持 preparing | 清库 |
| TC-INT-005 | 一轮 opening 生成主持人开场 | RunDiscussionTurn、SpeechGenerator、MessageRepo、EventRepo | Fake Speech + 临时 SQLite | running discussion，phase=opening | 调用 RunDiscussionTurn | 保存 host message，推送 message_created | 清库 |
| TC-INT-006 | 一轮 expert 发言更新状态与 message | RunDiscussionTurn、Decision、Speech、EventPublisher | Fake Decision + Fake Speech + 临时 SQLite | running discussion，已有 opening | 调用 RunDiscussionTurn | preparing/speaking/idle 事件，expert message，messageCount+1 | 清库 |
| TC-INT-007 | 新 message 后更新 insights | MessageRepo、ExtractInsightsUseCase、InsightRepo | Fake InsightExtractor + 临时 SQLite | transcript 有观点 | 调用 ExtractInsights | insight 快照更新，insights_updated event | 清库 |
| TC-INT-008 | 多 discussion message 查询隔离 | SQLite Repo、API | 临时 SQLite | A/B 各有 messages | GET /api/discussions/A/messages | 只返回 A messages | 清库 |
| TC-INT-009 | SSE 事件隔离 | EventPublisher、SSE endpoint | 测试 SSE server + Fake clients | A/B 两个连接 | 发布 A message_created | 仅 A client 收到 | 关闭连接 |
| TC-INT-010 | 手动结束讨论 | EndUseCase、SummaryGenerator、MessageRepo、EventRepo | Fake Summary + 临时 SQLite | running discussion + transcript | POST /api/discussions/:id/end | summary message 保存，status=ended | 清库 |
| TC-INT-011 | API Key 不进入前端 | Config、Build output | 测试环境变量 + 静态扫描 | 设置 DEEPSEEK_API_KEY=fake-secret | 构建或扫描 web src | 不出现 fake-secret，不存在 VITE_DEEPSEEK_API_KEY 使用 | 删除构建产物 |

---

# 9. 端到端测试设计

| E2E 编号 | 用户目标 | 操作步骤 | 系统响应 | 最终结果 | 是否需要真实外部服务 | 是否适合自动化 | V1 是否必须 |
|---|---|---|---|---|---:|---:|---:|
| TC-E2E-001 | 从首页创建一场讨论 | 打开首页 → 点击发起新讨论 → 输入 topic → 使用默认专家人数 → 点击生成阵容 | 页面 loading 后进入阵容确认页 | 展示 1 host + 4 experts 卡片 | 否，使用 Fake LLM | 是 | 是 |
| TC-E2E-002 | 空 topic 阻止提交 | 打开新建表单 → topic 留空 → 点击生成 | 显示“请输入讨论话题” | 不发送创建请求或后端返回 400 | 否 | 是 | 是 |
| TC-E2E-003 | 确认阵容进入演播厅 | 在阵容确认页点击“确认阵容，进入演播厅” | 页面跳转演播厅，连接事件流 | 显示讨论主题、专家状态、transcript、共识分歧区域 | 否 | 是 | 是 |
| TC-E2E-004 | 看到实时讨论推进 | 进入演播厅后等待 Fake events | 依次看到主持人开场、专家状态变化、专家发言、insights 更新 | transcript 和 insights 区域更新 | 否 | 是 | 是 |
| TC-E2E-005 | 手动结束讨论 | 演播厅点击“结束讨论” | 系统生成主持人总结 | 页面显示总结，状态 ended | 否 | 是 | 是 |
| TC-E2E-006 | 加入观察已有讨论 | 首页点击 running discussion 的“加入观察” | 进入对应演播厅并恢复历史状态 | 只显示该 discussion 数据 | 否 | 是 | 是 |
| TC-E2E-007 | 多 discussion 事件隔离 | 同时打开 A/B 两个演播厅页面 | A 产生新 message | 只有 A 页面追加 message | 否 | 是 | 是 |
| TC-E2E-008 | 响应式布局 | 用桌面宽屏、普通宽度、窄屏打开演播厅 | 核心区域合理排列，独立滚动 | 页面可用，不依赖 body 整体滚动 | 否 | 是 | 是 |
| TC-E2E-009 | 自动结束讨论 | 使用低 maxMessages 测试配置进入讨论 | 达到上限后自动总结 | status=ended，显示主持人总结 | 否 | 是 | 是 |

---

# 10. Mock / Fake 策略

| 外部依赖 | 为什么需要 Mock | Fake / Mock 方式 | 测试场景 | 真实实现位置 | 测试实现位置 |
|---|---|---|---|---|---|
| LineupGeneratorPort | Deepseek 输出不稳定且需要 API Key | 返回固定 host + experts；可配置非法输出 | 创建 discussion、Schema 失败 | `apps/api/src/infrastructure/llm/deepseek/deepseek_lineup_generator.ts` | `tests/fakes/fake_lineup_generator.ts` |
| OrchestratorDecisionPort | LLM 决策不可预测 | 按测试输入返回 nextSpeakerId/action/shouldEnd | 避免机械轮流、fallback、自动结束 | `apps/api/src/infrastructure/llm/deepseek/deepseek_orchestrator_decision.ts` | `tests/fakes/fake_orchestrator_decision.ts` |
| SpeechGeneratorPort | 发言内容非确定 | 返回固定自然语言、JSON、超长、内部调度语等 | 主持人开场、专家发言内容校验 | `apps/api/src/infrastructure/llm/deepseek/deepseek_speech_generator.ts` | `tests/fakes/fake_speech_generator.ts` |
| InsightExtractorPort | LLM 提炼不稳定 | 返回固定 consensus/disagreements 或非法外部事实 | insights 更新、grounding policy | `apps/api/src/infrastructure/llm/deepseek/deepseek_insight_extractor.ts` | `tests/fakes/fake_insight_extractor.ts` |
| SummaryGeneratorPort | 总结内容非确定 | 返回固定自然语言总结或 JSON/失败 | 自动结束、手动结束 | `apps/api/src/infrastructure/llm/deepseek/deepseek_summary_generator.ts` | `tests/fakes/fake_summary_generator.ts` |
| SchemaValidatorPort | 应用服务单测不应依赖具体库 | Fake 成功/失败；真实 Schema 单独测 | LLM 输出校验分支 | `apps/api/src/infrastructure/schema` 或 `packages/shared/src/schemas.ts` | `tests/fakes/fake_schema_validator.ts` |
| OrchestratorRunnerPort | 后台循环不可在单元测试中真实启动 | 记录 start/stop/isRunning 调用 | start 后触发 runner、manual end 停止 runner、隔离上下文 | `apps/api/src/application/discussion/orchestrator` 或 `apps/api/src/infrastructure/orchestrator` | `tests/fakes/fake_orchestrator_runner.ts` |
| DiscussionSessionRepository | 单测不访问真实 DB | InMemory repository | Use Case 单测 | `apps/api/src/infrastructure/persistence/sqlite` | `tests/fakes/in_memory_discussion_repository.ts` |
| ParticipantRepository | 同上 | InMemory repository | StartPolicy、CreateUseCase | 同上 | `tests/fakes/in_memory_participant_repository.ts` |
| MessageRepository | 同上 | InMemory repository；集成测试用临时 SQLite | transcript、messageCount、隔离 | 同上 | `tests/fakes/in_memory_message_repository.ts` |
| DiscussionInsightRepository | 同上 | InMemory repository | Insight 快照 | 同上 | `tests/fakes/in_memory_insight_repository.ts` |
| DiscussionEventRepository | 同上 | InMemory repository | SSE 恢复、事件记录 | 同上 | `tests/fakes/in_memory_event_repository.ts` |
| EventPublisherPort | SSE 真实连接不适合单测 | 记录 publishedEvents 数组 | 状态、message、insights、ended 事件 | `apps/api/src/infrastructure/events/sse/sse_event_publisher.ts` | `tests/fakes/fake_event_publisher.ts` |
| EventStreamServerPort | 网络连接不稳定 | 测试客户端或 Fake stream | 事件隔离 | `apps/api/src/interfaces/sse` | `tests/fakes/fake_event_stream_server.ts` |
| ClockPort | 时间不可预测 | FixedClock 固定 now | createdAt/updatedAt/event order | `apps/api/src/infrastructure/clock/system_clock.ts` | `tests/fakes/fixed_clock.ts` |
| IdGeneratorPort | 随机 ID 不利断言 | DeterministicIdGenerator 顺序生成 | 所有实体创建 | `apps/api/src/infrastructure/id/uuid_id_generator.ts` | `tests/fakes/deterministic_id_generator.ts` |
| ConfigProviderPort / Env | 不能依赖真实 API Key | FakeConfigProvider | API Key 安全测试 | `apps/api/src/infrastructure/config` | `tests/fakes/fake_config_provider.ts` |
| 文件系统 / SQLite 文件 | 防止污染本地数据 | 临时目录 / 内存 SQLite | Repository 集成测试 | `data/app.db` | `tests/tmp/*.db` |

Fake 返回值必须符合项目真实业务语义。例如 FakeLineupGenerator 返回的 host/expert 仍必须包含 name、profession、title、stance、color；FakeSpeechGenerator 正常分支必须返回 1-2 句自然语言，而不是随便返回 “ok”。

---

# 11. TDD 开发顺序

## Step 01：建立测试框架与 Fake 基础设施

* 对应需求：项目开发体现 TDD；DOMAIN_MODEL 外部依赖隔离
* 先写的测试：`TC-INF-001 can use FixedClock and DeterministicIdGenerator`
* 预期失败原因：测试框架、FakeClock、FakeIdGenerator 尚不存在
* 最小实现内容：初始化测试目录，添加 FixedClock、DeterministicIdGenerator
* 通过标准：测试可运行并稳定通过
* 是否需要重构：否
* 建议 Git Commit 信息：`test: setup test framework and deterministic fakes`

## Step 02：实现 Topic 值对象

* 对应需求：FR-003
* 先写的测试：TC-VO-TOPIC-01、TC-VO-TOPIC-02、TC-VO-TOPIC-03
* 预期失败原因：Topic 不存在
* 最小实现内容：Topic.create 校验非空、trim；主题过短仅标注待确认，不写死强规则
* 通过标准：空 topic 被拒绝，合法 topic 通过
* 是否需要重构：否
* 建议 Git Commit 信息：`test(domain): add Topic validation`

## Step 03：实现 ExpertCount 值对象

* 对应需求：FR-004、FR-005
* 先写的测试：TC-VO-EC-01 至 TC-VO-EC-04
* 预期失败原因：ExpertCount 不存在
* 最小实现内容：默认 4、整数校验、范围 2-6 可配置
* 通过标准：默认值和边界值测试通过
* 是否需要重构：是，范围配置不要散落
* 建议 Git Commit 信息：`feat(domain): add ExpertCount value object`

## Step 04：实现 HexColor、ParticipantProfile、FocusSummary

* 对应需求：FR-008、FR-018
* 先写的测试：TC-VO-COLOR-01/02、TC-VO-FS-01/02
* 预期失败原因：颜色和公开摘要校验不存在
* 最小实现内容：HexColor 正则校验；FocusSummary 禁止隐藏思维链关键词
* 通过标准：合法颜色通过，非法颜色失败；隐藏推理内容被拒绝
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(domain): validate participant display value objects`

## Step 05：实现 DiscussionSession 实体状态

* 对应需求：FR-006、FR-011、FR-023、FR-024
* 先写的测试：TC-ENT-DS-01 至 TC-ENT-DS-05
* 预期失败原因：DiscussionSession 不存在或无状态机
* 最小实现内容：create、start、markEnded、markFailed、incrementMessageCount
* 通过标准：preparing→running→ended 合法，ended 后拒绝继续发言
* 是否需要重构：是，把状态枚举集中到 shared/constants
* 建议 Git Commit 信息：`feat(domain): implement discussion session lifecycle`

## Step 06：实现 Participant 实体状态机

* 对应需求：FR-007、FR-008、FR-018
* 先写的测试：TC-ENT-P-01 至 TC-ENT-P-05
* 预期失败原因：Participant 不存在
* 最小实现内容：createHost、createExpert、markPreparing、markSpeaking、markIdle
* 通过标准：合法状态流转通过，非法跳转失败
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(domain): implement participant entity and status transitions`

## Step 07：实现 MessageContentPolicy 和 Message 实体

* 对应需求：FR-015、FR-016、FR-019、FR-023
* 先写的测试：TC-VO-MC-01 至 TC-VO-MC-04、TC-ENT-M-01 至 TC-ENT-M-04
* 预期失败原因：Message 与内容策略不存在
* 最小实现内容：自然语言非空、拒绝 JSON、拒绝内部调度表达、expert 1-2 句
* 通过标准：合法 message 可创建，非法内容被拒绝
* 是否需要重构：是，句子计数规则保持简单，避免过度 NLP
* 建议 Git Commit 信息：`feat(domain): add message content policy`

## Step 08：实现 LineupGenerationResult Schema 与 LineupValidationService

* 对应需求：FR-006、FR-007、FR-008、FR-009
* 先写的测试：TC-DS-LVS-01 至 TC-DS-LVS-03、TC-FR009-01/02
* 预期失败原因：Schema 和领域校验不存在
* 最小实现内容：定义 schema，校验 host/expert 数量、字段完整、hex color
* 通过标准：非法 LLM 输出不进入 participants
* 是否需要重构：是，区分“结构校验”和“业务校验”
* 建议 Git Commit 信息：`feat(schema): validate lineup generation result`

## Step 09：实现 DiscussionStartPolicy

* 对应需求：FR-010、FR-011
* 先写的测试：TC-DS-DSP-01/02、TC-AGG-DS-01
* 预期失败原因：启动策略不存在
* 最小实现内容：校验 preparing、1 host、expertCount experts、同 discussionId
* 通过标准：完整阵容允许 start，不完整返回错误
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(domain): add discussion start policy`

## Step 10：实现 SpeakerSelectionPolicy

* 对应需求：FR-016、FR-017、FR-023
* 先写的测试：TC-DS-SSP-01 至 TC-DS-SSP-03
* 预期失败原因：发言选择策略不存在
* 最小实现内容：校验 nextSpeakerId、禁止同专家连续 3 次、检测固定循环、summary 由 host
* 通过标准：非法决策被拒绝或给出 fallback
* 是否需要重构：是，把机械轮流检测写成纯函数
* 建议 Git Commit 信息：`feat(domain): guard speaker selection rules`

## Step 11：实现 InsightGroundingPolicy

* 对应需求：FR-020、FR-021、FR-022
* 先写的测试：TC-DS-IGP-01 至 TC-DS-IGP-03
* 预期失败原因：insight grounding 不存在
* 最小实现内容：校验数组、非空、一句话；基于 relatedMessageIds 或简单语义包含策略做 V1 校验
* 通过标准：无依据 insight 被拒绝或降级为空
* 是否需要重构：是，避免写复杂 NLP
* 建议 Git Commit 信息：`feat(domain): validate insight grounding against transcript`

## Step 12：实现 InMemory Repositories

* 对应需求：FR-025、应用服务测试基础
* 先写的测试：Repository 保存/查询 discussionId 隔离
* 预期失败原因：Repository fake 不存在
* 最小实现内容：Discussion、Participant、Message、Insight、Event 的 InMemory 实现
* 通过标准：查询 A 不返回 B 数据
* 是否需要重构：否
* 建议 Git Commit 信息：`test(fakes): add in-memory repositories`

## Step 13：实现 CreateDiscussionAndGenerateLineupUseCase

* 对应需求：FR-003 至 FR-009
* 先写的测试：CreateUseCase 正常、topic 空、expertCount 非法、Schema 失败、LLM 失败
* 预期失败原因：Use Case 不存在
* 最小实现内容：注入 FakeLineupGenerator、SchemaValidator、Repos、Clock、IdGenerator
* 通过标准：合法流程保存 discussion/participants；失败路径不污染数据
* 是否需要重构：是，统一应用错误类型
* 建议 Git Commit 信息：`feat(application): create discussion with generated lineup`

## Step 14：实现 StartDiscussionUseCase

* 对应需求：FR-011、FR-014、FR-015
* 先写的测试：完整 participants start、participants 不完整、重复 start 待确认
* 预期失败原因：Use Case 不存在
* 最小实现内容：状态更新、事件保存、EventPublisher 推送、OrchestratorRunner 触发
* 通过标准：status=running，phase=opening，有 discussion_started event
* 是否需要重构：是，事务边界和异步启动分离
* 建议 Git Commit 信息：`feat(application): start discussion after lineup confirmation`

## Step 15：实现 RunDiscussionTurnUseCase opening 分支

* 对应需求：FR-015、FR-019
* 先写的测试：phase=opening 生成 host opening message
* 预期失败原因：RunDiscussionTurn 不存在
* 最小实现内容：读取 host、调用 FakeSpeech、校验内容、保存 message、推送事件
* 通过标准：host message 保存，messageCount+1
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(orchestrator): run opening turn`

## Step 16：实现 RunDiscussionTurnUseCase expert 分支

* 对应需求：FR-016、FR-017、FR-018、FR-019、FR-027
* 先写的测试：专家状态事件、专家发言保存、非法 nextSpeakerId fallback、同专家连续失败
* 预期失败原因：expert 分支未实现
* 最小实现内容：FakeDecision → SpeakerSelectionPolicy → status events → FakeSpeech → Message
* 通过标准：preparing/speaking/idle 事件顺序正确，message 归属当前 discussion
* 是否需要重构：是，事件创建逻辑抽取
* 建议 Git Commit 信息：`feat(orchestrator): run expert discussion turn`

## Step 17：实现 ExtractInsightsUseCase

* 对应需求：FR-020、FR-021、FR-022
* 先写的测试：新 message 后更新 insight、Schema 失败保留旧快照
* 预期失败原因：Use Case 不存在
* 最小实现内容：读取 transcript、调用 FakeInsight、Schema、GroundingPolicy、保存快照、推送事件
* 通过标准：insights_updated 推送；失败不影响 transcript
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(application): extract and publish discussion insights`

## Step 18：实现 DiscussionEndingPolicy

* 对应需求：FR-023、FR-024
* 先写的测试：maxMessages 自动结束、manual end 只允许 running、orchestrator shouldEnd、failed 后不可继续
* 预期失败原因：ending policy 不存在
* 最小实现内容：纯领域策略、EndTrigger、shouldClose/reason 输出
* 通过标准：不调用 Repository、LLM、SSE；策略单元测试通过
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(domain): add discussion ending policy`

## Step 19：实现 Summary 与结束 Use Case

* 对应需求：FR-023、FR-024
* 先写的测试：summary 自然语言、summary JSON 失败、手动结束、停止 OrchestratorRunner、ended 后不继续
* 预期失败原因：SummaryGeneratorPort / end use case 不存在
* 最小实现内容：FakeSummary、host summary message、status=ended、ended events、summary 连续失败后 failed
* 通过标准：总结自然语言；failed 为终态，不在原 discussion 上恢复
* 是否需要重构：是，幂等策略需统一
* 建议 Git Commit 信息：`feat(application): generate summary and end discussion`

## Step 20：实现 SQLite Schema 与迁移

* 对应需求：FR-025、数据持久化
* 先写的测试：required tables、discussion_id unique/index、临时 SQLite migration
* 预期失败原因：SQLite schema / migration 不存在
* 最小实现内容：迁移表、sqlite connection、run migrations、测试临时库 helper
* 通过标准：临时 SQLite schema 测试通过；不实现 Repository 查询
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(infra): add sqlite schema migrations`

## Step 21：实现 SQLite Repository

* 对应需求：FR-018、FR-025、数据持久化
* 先写的测试：TC-INT-001、TC-INT-008、按 discussionId 查询隔离
* 预期失败原因：SQLite repository 不存在
* 最小实现内容：CRUD、按 discussionId 查询、latest insight 覆盖、event 持久化
* 通过标准：临时 SQLite Repository 测试通过；SQL 不进入 domain/application
* 是否需要重构：是，查询隔离 helper 可抽取
* 建议 Git Commit 信息：`feat(infra): persist discussion data with sqlite`

## Step 22：实现 HTTP API 接口层

* 对应需求：FR-001 至 FR-011、FR-024、FR-028
* 先写的测试：第 7 节除 SSE 外的 API 集成测试
* 预期失败原因：HTTP routes/controllers 不存在
* 最小实现内容：除 SSE 之外的 HTTP 路由、请求校验、错误码映射、DTO presenter
* 边界：不实现 `GET /api/discussions/:id/events`，不管理 SSE client
* 通过标准：接口状态码与 SPEC 一致；Controller 不写业务规则
* 是否需要重构：是，controller 不写业务规则
* 建议 Git Commit 信息：`feat(api): expose discussion HTTP endpoints`

## Step 23：实现 SSE EventPublisher 与事件隔离

* 对应需求：FR-014、FR-026
* 先写的测试：TC-INT-009、TC-FR026-01
* 预期失败原因：SSE 实现不存在
* 最小实现内容：`GET /api/discussions/:id/events`、按 discussionId 保存 clients，发布指定 discussion 事件，断开清理
* 边界：SSE endpoint、EventStreamServerPort、EventPublisherPort 的真实 SSE 适配只属于 Step 23
* 通过标准：A 事件不推给 B；断开连接后清理 client；payload 不含 API Key、隐藏推理或内部调度 JSON
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(events): add discussion-scoped sse publisher`

## Step 24：实现后端配置与 LLM Adapter 选择

* 对应需求：FR-028
* 先写的测试：backend env 读取、USE_FAKE_LLM 选择 Fake、禁止 VITE_DEEPSEEK_API_KEY
* 预期失败原因：ConfigProvider / adapter factory 不存在
* 最小实现内容：ConfigProviderPort、llm_adapter_factory、`.env.example`
* 通过标准：自动化测试默认 Fake，不请求真实 Deepseek
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(config): select fake or real llm adapters`

## Step 25：实现 Deepseek Adapter

* 对应需求：FR-006、FR-015、FR-016、FR-020、FR-023、FR-028
* 先写的测试：timeout 映射、非 JSON 拒绝、Schema 校验、API Key 不进日志
* 预期失败原因：Deepseek adapter 不存在
* 最小实现内容：五类 LLM Port 的 Deepseek 实现、timeout、parse + schema、错误转换
* 通过标准：Adapter 契约测试通过；CI 不请求真实 Deepseek
* 是否需要重构：否
* 建议 Git Commit 信息：`feat(infra): add deepseek adapters behind ports`

## Step 26：实现前端首页、新建、确认页

* 对应需求：FR-001 至 FR-010、FR-013
* 先写的测试：TC-E2E-001、TC-E2E-002、TC-FR010-01
* 预期失败原因：页面不存在
* 最小实现内容：首页列表、新建表单、阵容卡片、中文提示
* 通过标准：E2E 可创建并看到卡片，不显示 JSON 原文
* 是否需要重构：是，组件拆分
* 建议 Git Commit 信息：`feat(web): build discussion creation and lineup confirmation pages`

## Step 27：实现演播厅静态页面与详情恢复

* 对应需求：FR-013、FR-019、FR-020
* 先写的测试：进入演播厅、详情恢复、核心区域独立滚动
* 预期失败原因：演播厅页面不存在
* 最小实现内容：StudioLayout、状态小窗、transcript、insights、summary/error 静态展示
* 边界：不连接 SSE，不实现事件 reducer 分支
* 通过标准：详情接口恢复页面；不展示内部调度 JSON
* 是否需要重构：是，组件拆分
* 建议 Git Commit 信息：`feat(web): build studio detail view`

## Step 28：实现演播厅 SSE 实时更新与手动结束

* 对应需求：FR-014、FR-018、FR-019、FR-020、FR-024
* 先写的测试：message_created、agent_status_update、insights_updated、manual end、SSE error
* 预期失败原因：SSE 客户端 / reducer 分支不存在
* 最小实现内容：useDiscussionEvents、studioReducer、endDiscussion API
* 通过标准：Fake events 驱动页面实时更新；不展示内部调度 JSON
* 是否需要重构：是，事件 reducer 抽取
* 建议 Git Commit 信息：`feat(web): connect studio realtime events`

## Step 29：实现多 discussion E2E 隔离

* 对应需求：FR-002、FR-025、FR-026、FR-027
* 先写的测试：TC-E2E-007、TC-FR026-01、TC-FR027-01
* 预期失败原因：A/B 数据、事件或 Orchestrator 上下文隔离测试不存在
* 最小实现内容：A/B 页面并发测试、A/B SSE 隔离、A/B Orchestrator 输入隔离
* 通过标准：A/B transcript、insights、events、Orchestrator 上下文均不串台
* 是否需要重构：否
* 建议 Git Commit 信息：`test: cover multi-discussion isolation`

## Step 30：实现 API Key 安全扫描

* 对应需求：FR-028
* 先写的测试：TC-INT-011、TC-FR028-01
* 预期失败原因：静态扫描脚本不存在
* 最小实现内容：前端源码、前端构建产物、`.env.example`、`.gitignore` 安全扫描
* 通过标准：前端不含 `DEEPSEEK_API_KEY` 或真实密钥；`.env.example` 只包含变量名
* 是否需要重构：否
* 建议 Git Commit 信息：`test: add api key safety checks`

---

# 12. 推荐测试目录结构

```text
tests/
├── unit/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── discussion_session.test.ts
│   │   │   ├── participant.test.ts
│   │   │   ├── message.test.ts
│   │   │   ├── discussion_insight.test.ts
│   │   │   └── discussion_event.test.ts
│   │   ├── value_objects/
│   │   │   ├── topic.test.ts
│   │   │   ├── expert_count.test.ts
│   │   │   ├── hex_color.test.ts
│   │   │   ├── message_content.test.ts
│   │   │   └── focus_summary.test.ts
│   │   └── services/
│   │       ├── lineup_validation_service.test.ts
│   │       ├── discussion_start_policy.test.ts
│   │       ├── speaker_selection_policy.test.ts
│   │       ├── message_content_policy.test.ts
│   │       ├── insight_grounding_policy.test.ts
│   │       └── discussion_ending_policy.test.ts
│   │
│   └── application/
│       ├── list_discussions_use_case.test.ts
│       ├── get_discussion_detail_use_case.test.ts
│       ├── create_discussion_and_generate_lineup_use_case.test.ts
│       ├── start_discussion_use_case.test.ts
│       ├── run_discussion_turn_use_case.test.ts
│       ├── extract_insights_use_case.test.ts
│       ├── generate_summary_and_end_discussion_use_case.test.ts
│       ├── end_discussion_manually_use_case.test.ts
│       └── connect_discussion_event_stream_use_case.test.ts
│
├── integration/
│   ├── http/
│   │   ├── get_discussions.test.ts
│   │   ├── post_discussions.test.ts
│   │   ├── get_discussion_detail.test.ts
│   │   ├── start_discussion.test.ts
│   │   ├── discussion_events_sse.test.ts
│   │   ├── get_messages.test.ts
│   │   ├── get_insights.test.ts
│   │   └── end_discussion.test.ts
│   ├── persistence/
│   │   ├── sqlite_discussion_repository.test.ts
│   │   ├── sqlite_participant_repository.test.ts
│   │   ├── sqlite_message_repository.test.ts
│   │   ├── sqlite_insight_repository.test.ts
│   │   └── sqlite_event_repository.test.ts
│   └── workflows/
│       ├── create_and_start_discussion.test.ts
│       ├── run_turn_and_extract_insights.test.ts
│       ├── manual_end_discussion.test.ts
│       └── discussion_isolation.test.ts
│
├── e2e/
│   ├── create_discussion.spec.ts
│   ├── lineup_confirm.spec.ts
│   ├── studio_realtime.spec.ts
│   ├── manual_end.spec.ts
│   ├── join_existing_discussion.spec.ts
│   ├── multi_discussion_isolation.spec.ts
│   └── responsive_layout.spec.ts
│
├── contract/
│   ├── lineup_generation_result.schema.test.ts
│   ├── orchestrator_decision.schema.test.ts
│   ├── insight_extraction_result.schema.test.ts
│   ├── api_dto.schema.test.ts
│   └── sse_event.schema.test.ts
│
├── fakes/
│   ├── fake_lineup_generator.ts
│   ├── fake_orchestrator_decision.ts
│   ├── fake_speech_generator.ts
│   ├── fake_insight_extractor.ts
│   ├── fake_summary_generator.ts
│   ├── fake_schema_validator.ts
│   ├── fake_event_publisher.ts
│   ├── fake_event_stream_server.ts
│   ├── fake_orchestrator_runner.ts
│   ├── fake_config_provider.ts
│   ├── fixed_clock.ts
│   ├── deterministic_id_generator.ts
│   └── repositories/
│       ├── in_memory_discussion_repository.ts
│       ├── in_memory_participant_repository.ts
│       ├── in_memory_message_repository.ts
│       ├── in_memory_insight_repository.ts
│       └── in_memory_event_repository.ts
│
├── fixtures/
│   ├── discussions.fixture.ts
│   ├── participants.fixture.ts
│   ├── messages.fixture.ts
│   ├── insights.fixture.ts
│   ├── lineup_outputs.fixture.ts
│   ├── orchestrator_decisions.fixture.ts
│   └── api_payloads.fixture.ts
│
├── helpers/
│   ├── create_test_app.ts
│   ├── create_test_db.ts
│   ├── seed_discussion.ts
│   ├── wait_for_sse_event.ts
│   └── assert_no_cross_discussion_data.ts
│
└── setup/
    ├── test_env.ts
    └── cleanup.ts
```

说明：

- `unit/domain`：只测纯领域逻辑，不访问 DB、HTTP、LLM、SSE。
- `unit/application`：测 Use Case 编排，用 InMemory Repository 和 Fake Ports。
- `integration/http`：测 API 状态码、DTO、错误映射。
- `integration/persistence`：测 SQLite Repository 和 SQL 隔离。
- `integration/workflows`：测跨 Use Case 的业务闭环。
- `e2e`：测用户路径，后端应运行在 Fake LLM 测试模式。
- `contract`：测 Schema、API DTO、SSE payload。
- `fakes`：所有 Mock/Fake 集中放置，禁止散落在业务代码里。
- `fixtures`：固定测试数据。
- `helpers`：测试应用、测试 DB、SSE 等辅助函数。

---

# 13. 测试数据设计

| 数据名称 | 使用场景 | 合法输入 | 非法输入 | 边界输入 | 预期结果 |
|---|---|---|---|---|---|
| topic_valid_ai_programmer | 创建讨论、主持人开场、专家发言 | `AI 是否会取代初级程序员` | 空字符串、空白字符串 | `AI`：主题过短规则待确认 | 合法 topic 可创建；空 topic 失败 |
| expert_count_default | 新建讨论默认值 | undefined | 字符串 `"4"`、1.5 | 2、6 | undefined 得到 4；非法失败 |
| lineup_valid_4_experts | 嘉宾生成成功 | 1 host + 4 experts，字段完整，hex color | 无 | expertCount=4 | Schema 和领域校验通过 |
| lineup_missing_host | 嘉宾生成异常 | 无 | host 缺失 | 无 | LineupValidationService 失败 |
| lineup_duplicate_host | 嘉宾生成异常 | 无 | 2 个 host | 无 | 校验失败 |
| lineup_wrong_expert_count | 数量校验 | expertCount=4 但返回 3 experts | experts.length 不匹配 | 2、6 | 校验失败 |
| participant_color_invalid | 颜色校验 | `#2563EB` | `blue`、`#12`、`2563EB` | `#000000`、`#FFFFFF` | 非法颜色失败 |
| transcript_with_conflict | Insight grounding | 两位专家对“取代”观点不同 | 无冲突却生成 disagreement | 只有主持人开场 | 有冲突时可生成 disagreement；无冲突时为空或失败 |
| speech_valid_expert | 专家发言 | 1-2 句自然语言 | JSON、空内容、3 句以上、内部调度语 | 1 句、2 句 | 合法通过；非法触发重试/失败 |
| speech_invalid_internal_event | transcript 过滤 | 无 | `我举手反驳上一位专家` | 无 | MessageContentPolicy 拒绝 |
| focus_summary_valid | 专家状态 | `准备从教育培训成本角度补充` | `我的隐藏思维链是...` | null | 公开摘要通过；隐藏推理失败 |
| decision_valid_next_speaker | Orchestrator 决策 | nextSpeakerId 属于当前 discussion | nextSpeakerId 不存在或属于 B | shouldEnd=true | 合法通过；非法 fallback |
| decision_same_expert_three_times | 连续发言限制 | 最近不是同一专家连续两次 | 最近两次同 expert 且再次选择同 expert | 主持人 summary | 第三次同 expert 被拒绝 |
| discussion_a_b_isolation | 多 discussion 隔离 | A/B 各自数据 | A 查询返回 B message | A/B 同时 running | 必须完全隔离 |
| summary_valid | 结束总结 | host 自然语言总结 | JSON 总结、空总结 | transcript 很短 | 合法保存并 ended；非法时内部重试后仍失败则 failed |
| env_fake_api_key | 安全扫描 | 后端测试 env 中有 fake key | 前端源码或构建产物出现 key | `.env.example` 只出现变量名 | 前端不得泄露真实值 |

---

# 14. 自动化测试命令与 CI 建议

## 14.1 技术栈确认状态

现有资料明确了：

- 前后端分离；
- 本地运行 Web App；
- 后端读取 Deepseek API Key；
- SQLite 持久化；
- SSE / WebSocket，V1 推荐 SSE；
- shared Schema；
- 推荐项目结构中出现 `package.json`、`apps/web`、`apps/api`、`packages/shared`。

但资料没有明确指定具体测试框架。因此以下命令以 **“技术栈待确认；若采用 TypeScript + pnpm + Vitest + Playwright”** 为建议，不应强行当作已确定要求。

## 14.2 本地运行测试命令

```bash
# 技术栈待确认：以下为推荐命令
pnpm install
pnpm test
```

## 14.3 单元测试命令

```bash
pnpm test:unit
```

建议映射：

```json
{
  "test:unit": "vitest run tests/unit tests/contract"
}
```

## 14.4 集成测试命令

```bash
pnpm test:integration
```

建议映射：

```json
{
  "test:integration": "vitest run tests/integration"
}
```

## 14.5 E2E 测试命令

```bash
pnpm test:e2e
```

建议映射：

```json
{
  "test:e2e": "playwright test tests/e2e"
}
```

## 14.6 覆盖率命令

```bash
pnpm test:coverage
```

建议映射：

```json
{
  "test:coverage": "vitest run --coverage"
}
```

## 14.7 静态检查命令

```bash
pnpm lint
pnpm typecheck
pnpm format:check
```

建议映射：

```json
{
  "lint": "eslint .",
  "typecheck": "tsc -b --noEmit",
  "format:check": "prettier --check ."
}
```

## 14.8 API Key 安全扫描命令

```bash
pnpm test:security
```

建议检查：

- `apps/web/src` 不出现 `DEEPSEEK_API_KEY`；
- 前端构建产物不出现真实 API Key；
- 不使用 `VITE_DEEPSEEK_API_KEY`；
- `.env.example` 只保留变量名，不含真实值。

## 14.9 CI 流程建议

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    env:
      NODE_ENV: test
      DEEPSEEK_API_KEY: fake-key-for-tests
      USE_FAKE_LLM: "true"
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Install pnpm
        run: corepack enable
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      - name: Type check
        run: pnpm typecheck
      - name: Lint
        run: pnpm lint
      - name: Unit tests
        run: pnpm test:unit
      - name: Integration tests
        run: pnpm test:integration
      - name: Security check
        run: pnpm test:security
      - name: E2E smoke tests
        run: pnpm test:e2e -- --grep @smoke
      - name: Coverage
        run: pnpm test:coverage
```

CI 原则：

1. CI 必须使用 Fake LLM，不请求真实 Deepseek；
2. CI 必须使用临时 SQLite 或内存数据库；
3. CI 不保存真实 `.env`；
4. P0 单元测试、契约测试、核心集成测试必须阻塞合并；
5. 完整 E2E 可在 PR 跑 smoke，在 main 或 nightly 跑完整套件。

---

# 15. 测试验收标准

## 15.1 单元测试覆盖要求

| 类别 | 验收标准 |
|---|---|
| 值对象 | Topic、ExpertCount、HexColor、MessageContent、FocusSummary 必须覆盖合法、非法、边界输入 |
| 实体 | DiscussionSession、Participant、Message、DiscussionInsight、DiscussionEvent 必须覆盖创建、状态变化、不变量、异常行为 |
| 领域服务 | LineupValidationService、DiscussionStartPolicy、SpeakerSelectionPolicy、MessageContentPolicy、InsightGroundingPolicy、DiscussionEndingPolicy 必须有 P0 测试 |
| Schema | LineupGenerationResult、OrchestratorDecision、InsightExtractionResult、SSE Event payload 必须有契约测试 |

建议覆盖率目标：

- domain 层语句覆盖率不低于 90%；
- domain 层分支覆盖率不低于 85%；
- application 层核心 Use Case 语句覆盖率不低于 85%；
- 不以整体覆盖率替代核心规则覆盖，核心规则必须逐条断言。

## 15.2 核心业务规则覆盖要求

以下规则必须有至少一个自动化测试：

1. topic 为空不得创建 discussion；
2. expertCount 默认值为 4；
3. expertCount 范围 2-6，若集中配置最终变更，测试随配置调整；
4. 嘉宾阵容必须是 1 host + expertCount experts；
5. 每位 participant 字段完整且 color 合法；
6. 模型非 JSON 或 Schema 失败不得入库；
7. participants 不完整不得 start；
8. start 后 status=running、phase=opening；
9. 主持人开场为自然语言；
10. 专家发言为 1-2 句自然语言；
11. transcript 不展示内部调度事件；
12. 不展示隐藏 chain-of-thought；
13. 同一专家不连续 3 次发言；
14. 不出现严格机械轮流；
15. 新 message 后触发 insights；
16. consensus / disagreement 基于 transcript；
17. 自动和手动结束后 status=ended；
18. ended 后不继续生成专家发言；
19. A/B discussion 数据不串台；
20. A/B discussion 事件流不串台；
21. 前端不暴露 Deepseek API Key。

## 15.3 异常流程覆盖要求

必须覆盖以下异常：

| 异常 | 预期 |
|---|---|
| topic 为空 | 400 或前端阻止提交，提示中文错误 |
| expertCount 非法 | 400，提示“请选择 2 到 6 位专家” |
| LLM 生成嘉宾失败 | 若 discussion 已创建则标记 failed；提示重新创建讨论 |
| LLM 输出非 JSON | 422；若 discussion 已创建则标记 failed，不保存 participants |
| Schema 校验失败 | 422；若 discussion 已创建则标记 failed，不进入确认页 |
| participants 不完整 | start 返回 409 |
| Orchestrator 决策非法 | fallback 或进入 closing |
| 发言生成超时 | 状态恢复 idle，记录错误，可重试 |
| 发言内容不合法 | 不保存 message，重试或跳过 |
| Insight 提炼失败 | transcript 正常，insight 保留旧快照 |
| Summary 失败 | 后端有限内部重试；仍失败则标记 failed，不在原 discussion 上恢复 |
| SSE 中断 | 前端可恢复当前状态 |
| 多 discussion 串台 | 视为严重缺陷，测试必须阻塞合并 |

## 15.4 外部依赖 Mock 要求

1. 单元测试不得访问真实 Deepseek、真实网络、真实 SQLite 文件、真实 SSE；
2. 应用服务测试必须使用 Fake LLM、InMemory Repository、FixedClock、DeterministicIdGenerator；
3. 集成测试可使用临时 SQLite，但不能使用开发环境 `data/app.db`；
4. E2E 测试必须使用 Fake LLM 测试模式；
5. CI 不需要真实 API Key；
6. Fake 返回值必须符合业务语义，不能只返回 `"ok"`；
7. Mock 失败分支必须覆盖超时、非 JSON、Schema 失败、非法内容。

## 15.5 测试稳定性要求

- 任意测试不得依赖测试执行顺序；
- 任意测试不得依赖真实当前时间；
- 任意测试不得依赖随机 ID；
- 任意测试不得依赖外网；
- 任意测试运行后必须清理临时 DB、SSE 连接、临时文件；
- E2E 等待事件必须有超时，不能无限等待；
- Orchestrator 自动循环测试必须设置 maxTurns / maxMessages；
- 多 discussion 隔离测试必须同时构造 A/B 数据，防止假阳性。

## 15.6 提交前测试要求

每次 Git Commit 前至少运行：

```bash
pnpm test:unit
pnpm test:integration
pnpm typecheck
pnpm lint
```

涉及前端页面、SSE、用户流程时额外运行：

```bash
pnpm test:e2e -- --grep @smoke
```

涉及安全配置、API Key、前端构建时额外运行：

```bash
pnpm test:security
```

阻塞合并条件：

1. P0 单元测试失败；
2. 契约测试失败；
3. 创建 discussion → 生成阵容 → start → opening message 的集成测试失败；
4. 多 discussion 数据或事件隔离失败；
5. API Key 泄露扫描失败；
6. E2E smoke 完整闭环失败。

---

# 16. 输出要求检查

本文档满足以下要求：

- 已严格基于《项目功能分析实现报告》、`docs/SPEC.md`、`docs/DOMAIN_MODEL.md`；
- 所有测试均能追溯到 FR-001 至 FR-028、领域对象、领域服务、Use Case 或业务规则；
- 没有新增账号系统、权限系统、音视频直播、多模型路由、重新生成阵容等非 V1 功能测试；
- 对主题过短、重复 start / end、FR-012 等资料未完全明确内容已标注“待确认 / 非 V1 / 验收标准不足，需要补充”；
- 明确了单元测试、应用服务测试、集成测试、E2E、回归、冒烟、契约测试的边界；
- 明确了 Deepseek、SQLite、SSE、Schema、Clock、IdGenerator、Config 的 Mock / Fake 策略；
- 给出了 Red → Green → Refactor 的小步 TDD 开发顺序；
- 给出了推荐测试目录、测试数据、自动化命令与 CI 建议；
- 能指导 AI 编码工具按测试优先顺序逐步实现项目。
