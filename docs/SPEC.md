# SPEC.md

# AI 圆桌讨论 Web App MVP 核心规格文档

## 文档说明

本文档用于定义 **AI 圆桌讨论 Web App MVP** 的核心业务规格与数据契约，是后续 AI 编码、前端开发、后端开发、数据库设计、接口设计、测试用例设计的统一依据。

本文档遵循 SDD（Spec / Schema-Driven Development，规格 / 契约驱动开发），重点不是泛泛描述需求，而是明确：

- 系统应该做什么；
- 数据如何流转；
- 核心实体如何定义；
- API 如何约定；
- AI 输出如何被 Schema 约束；
- 哪些行为可以被测试验证；
- 哪些内容属于资料明确要求；
- 哪些内容属于工程建议或待确认内容。

> 说明：本文档严格基于已提供的《项目功能实现分析》整理。若资料未明确说明，则标注为“待确认”或“建议字段”，不直接作为已确定需求。

---

# 1. 项目背景

## 1.1 项目定位

本项目是一个本地运行的 **AI 圆桌讨论演播厅 MVP**。

它不是普通聊天机器人，也不是用户与单个 AI 一问一答的聊天页面，而是一个由 AI 主持人与多位 AI 专家共同参与的圆桌讨论 Web App。

用户输入一个讨论话题，并指定专家人数后，系统调用大模型生成：

- 1 位主持人；
- 多位专家嘉宾；
- 每位嘉宾的姓名；
- 职业；
- Title；
- 立场；
- 专属颜色标识。

用户确认阵容后进入演播厅，系统由后端讨论编排器 Orchestrator 自动推进讨论。主持人负责开场、串联、追问和总结，专家根据当前 transcript 动态参与发言、补充或反驳。

讨论过程中，系统实时更新：

- 专家状态；
- transcript；
- 共识点；
- 分歧点；
- 最终主持人总结。

## 1.2 项目要解决的问题

本项目要解决的问题是：用户输入一个讨论主题后，不需要自己不断追问 AI，而是由系统自动组织一场多角色、多立场、实时推进的 AI 圆桌讨论。

系统需要解决以下核心问题：

1. 如何根据主题动态生成主持人与专家阵容；
2. 如何避免讨论变成普通单轮聊天；
3. 如何避免专家机械轮流发言；
4. 如何让主持人、专家、共识、分歧、总结形成完整闭环；
5. 如何通过 Schema 约束 AI 输出，减少模型幻觉和前后端解析失败；
6. 如何通过 SQLite 保存讨论、嘉宾、发言、共识分歧和事件；
7. 如何通过 SSE / WebSocket 等机制实现前端实时更新；
8. 如何保证多个讨论之间的数据与事件流互相隔离；
9. 如何在开发过程中体现 SDD + DDD + TDD 的工程化方法。

---

# 2. 项目目标

## 2.1 第一版核心目标

第一版目标是实现一个本地可运行的 AI 圆桌讨论 Web App MVP，完成从用户创建讨论到主持人总结的完整闭环。

## 2.2 可验证目标

第一版必须达到以下可验证目标：

1. 用户打开首页后，系统应展示当前正在进行的讨论列表。
2. 用户应能够创建一个新讨论，并输入讨论话题和专家人数。
3. 专家人数默认值应为 4。
4. 当用户提交合法话题和专家人数后，后端应调用 Deepseek V4 Pro 生成 1 位主持人与指定数量的专家。
5. 每位嘉宾必须包含姓名、职业、Title、立场和颜色标识。
6. 前端应以嘉宾卡片形式展示生成后的主持人和专家，不允许直接展示模型返回的 JSON 原文。
7. 用户确认阵容后，系统应进入演播厅页面。
8. 演播厅应展示讨论主题、当前讨论状态、专家状态小窗、实时 transcript、实时共识、实时分歧和结束讨论按钮。
9. 后端 Orchestrator 应负责决定讨论推进过程，前端不得直接决定下一位发言者。
10. 主持人应负责开场、串联、追问和总结。
11. 专家应基于当前 transcript 动态发言，不允许固定机械轮流。
12. 每次专家发言应控制在 1 到 2 句。
13. 每次新发言生成后，系统应更新 transcript。
14. 每次新发言生成后，系统应触发共识与分歧提炼。
15. 共识与分歧应实时展示，而不是只在讨论结束后展示。
16. 讨论结束时，主持人应以自然语言进行总结。
17. API Key 只能存放在后端环境变量中，不能暴露到浏览器端。
18. 所有核心数据应通过 SQLite 持久化。
19. 多个讨论之间的状态、transcript、共识分歧和事件流必须互相隔离。
20. 页面必须使用中文 UI。
21. 页面应具备响应式布局，并保证各核心区域在自身容器内独立滚动。
22. 项目应包含核心单元测试和 E2E 测试。
23. 项目开发过程应体现 SDD + DDD + TDD。

---

# 3. 用户角色

## 3.1 普通用户

### 角色职责

使用系统创建和观看 AI 圆桌讨论。

### 可以执行的操作

- 查看正在进行的讨论列表；
- 创建新讨论；
- 输入讨论话题；
- 设置专家人数；
- 查看生成后的主持人与专家阵容；
- 确认阵容并进入演播厅；
- 观察实时讨论；
- 查看专家状态；
- 查看 transcript；
- 查看实时共识和分歧；
- 手动结束讨论。

### 与其他角色的关系

普通用户是系统的发起者和观察者，不直接参与 AI 发言，也不直接决定下一位专家发言。

## 3.2 主持人 Host

### 角色职责

负责组织和推动圆桌讨论。

### 可以执行的操作

- 进行开场发言；
- 串联专家观点；
- 对专家观点进行追问；
- 推动讨论从探索阶段进入辩论阶段；
- 在信息充分或达到结束条件后进行总结；
- 输出自然语言总结。

### 与其他角色的关系

主持人由大模型生成，是讨论中的 AI 角色之一。主持人不等同于系统 Orchestrator。主持人负责自然语言层面的讨论推进，而 Orchestrator 负责系统层面的调度决策。

## 3.3 专家嘉宾 Expert

### 角色职责

基于自身身份、专业领域、Title 和立场参与讨论。

### 可以执行的操作

- 发表初始观点；
- 补充其他专家观点；
- 反驳其他专家观点；
- 回应主持人追问；
- 从自己的立场提出新角度。

### 与其他角色的关系

专家由大模型生成。专家不能自行决定系统状态流转，只能在 Orchestrator 选择其发言时生成发言内容。

## 3.4 系统编排器 Orchestrator

### 角色职责

在后端负责讨论推进、发言调度、状态更新和结束判断。

### 可以执行的操作

- 读取当前 discussion 状态；
- 读取 participants；
- 读取 transcript；
- 判断当前 phase；
- 调用 LLM 决策下一位发言者；
- 调用 LLM 生成对应角色发言；
- 更新专家状态；
- 保存 message；
- 触发共识与分歧提炼；
- 推送 SSE / WebSocket 事件；
- 判断是否进入总结阶段；
- 将 discussion 状态更新为 ended 或 failed。

### 与其他角色的关系

Orchestrator 是系统内部角色，不直接展示为 transcript 中的发言者。它负责调度主持人和专家，但不能把内部调度过程展示给用户。

## 3.5 Insight Extractor

### 角色职责

从当前 transcript 中实时提炼共识和分歧。

### 可以执行的操作

- 读取当前 transcript；
- 基于 transcript 生成 consensus；
- 基于 transcript 生成 disagreements；
- 按 Schema 输出结构化结果；
- 更新数据库中的 discussion_insights；
- 推送 insights_updated 事件。

### 与其他角色的关系

Insight Extractor 是系统内部 AI 模块，不出现在用户看到的嘉宾列表中。

## 3.6 前端展示层

### 角色职责

负责页面渲染、用户输入、状态展示和实时事件接收。

### 可以执行的操作

- 展示首页讨论列表；
- 提交新建讨论请求；
- 展示嘉宾确认页；
- 连接 SSE / WebSocket；
- 展示专家状态小窗；
- 追加 transcript；
- 更新共识分歧面板；
- 展示主持人总结；
- 显示错误提示。

### 与其他角色的关系

前端只负责展示和用户交互，不负责 AI 决策和发言调度。

## 3.7 后端服务层

### 角色职责

负责业务逻辑、AI 调用、数据库读写、事件推送和接口服务。

### 可以执行的操作

- 创建 discussion；
- 调用 Deepseek V4 Pro；
- 校验模型输出 Schema；
- 保存 participants；
- 启动 Orchestrator；
- 保存 messages；
- 保存 insights；
- 管理 discussion 状态；
- 管理 SSE / WebSocket 连接；
- 读取环境变量中的 API Key；
- 返回前端需要的数据。

---

# 4. 核心业务流程

## 4.1 首页查看正在进行的讨论

1. 用户打开首页。
2. 前端调用 `GET /api/discussions`。
3. 后端查询 SQLite 中的 discussions 表。
4. 后端优先返回 `running` 状态的讨论列表。
5. 前端展示讨论卡片。
6. 用户可以点击“加入观察”进入演播厅。

### 输入

无直接业务输入。

### 系统处理

- 查询 discussion 列表；
- 过滤或优先展示正在进行的讨论；
- 返回讨论主题、专家人数、状态、发言数和更新时间。

### 输出

讨论列表。

## 4.2 新建讨论

1. 用户点击“发起新讨论”。
2. 前端展示新建讨论表单。
3. 用户输入讨论话题。
4. 用户选择专家人数，默认 4。
5. 用户点击“生成嘉宾阵容”。
6. 前端进行基础校验。
7. 前端调用 `POST /api/discussions`。
8. 后端创建 discussion 记录，状态为 `preparing`。
9. 后端调用 Deepseek V4 Pro 生成主持人与专家阵容。
10. 后端对模型返回结果进行 JSON 解析。
11. 后端使用 Schema 校验输出结构。
12. 校验通过后，后端保存 participants。
13. 后端返回 discussion 和 participants。
14. 前端进入嘉宾阵容确认页面。

### 输入示例

```json
{
  "topic": "AI 是否会取代初级程序员",
  "expertCount": 4
}
```

### 输出

- discussionId；
- topic；
- status；
- host；
- experts。

## 4.3 嘉宾阵容确认

1. 前端展示主持人卡片。
2. 前端展示专家嘉宾卡片。
3. 用户检查阵容。
4. 用户点击“确认阵容，进入演播厅”。
5. 前端调用 `POST /api/discussions/:id/start`。
6. 后端检查 discussion 是否存在。
7. 后端检查 participants 是否完整。
8. 后端将 discussion 状态改为 `running`。
9. 后端启动对应 discussion 的 Orchestrator。
10. 前端跳转到演播厅页面。
11. 前端建立 SSE / WebSocket 连接。

## 4.4 演播厅实时讨论

1. 用户进入演播厅页面。
2. 前端调用 discussion 详情接口恢复当前状态。
3. 前端连接 `GET /api/discussions/:id/events`。
4. 后端推送 `discussion_started` 事件。
5. Orchestrator 将 phase 设置为 `opening`。
6. 主持人生成开场发言。
7. 后端保存开场 message。
8. 后端推送 `message_created` 事件。
9. Orchestrator 进入 `exploration` 或 `debate` 阶段。
10. Orchestrator 基于 transcript、participants 和当前 phase 选择下一位发言者。
11. 后端更新该专家状态为 `preparing`。
12. 后端推送 `agent_status_update`。
13. 后端调用 LLM 生成发言。
14. 后端更新状态为 `speaking`。
15. 后端保存 message。
16. 后端推送 `message_created`。
17. 后端将专家状态恢复为 `idle`。
18. 后端调用 Insight Extractor 更新共识和分歧。
19. 后端保存 insights。
20. 后端推送 `insights_updated`。
21. Orchestrator 判断是否继续讨论。
22. 若未结束，重复第 10 到 20 步。
23. 若达到结束条件，进入 `closing` 阶段。
24. 主持人生成自然语言总结。
25. 后端保存总结 message。
26. 后端推送 `discussion_summary`。
27. 后端将 discussion 状态更新为 `ended`。
28. 后端推送 `discussion_ended`。

## 4.5 手动结束讨论

1. 用户在演播厅点击“结束讨论”。
2. 前端调用 `POST /api/discussions/:id/end`。
3. 后端检查 discussion 当前状态。
4. 如果 discussion 为 `running`，后端进入 `closing` 阶段。
5. 后端调用主持人总结生成。
6. 后端保存总结 message。
7. 后端将 discussion 状态改为 `ended`。
8. 后端推送 summary 和 ended 事件。
9. 前端展示最终总结。

---

# 5. 功能需求

## 5.1 首页讨论列表模块

### FR-001 展示正在进行的讨论列表

- 触发条件：用户打开首页。
- 输入数据：无。
- 系统行为：
  - 前端请求 `GET /api/discussions`；
  - 后端查询 discussions；
  - 系统优先返回 `running` 状态讨论；
  - `preparing` 状态可以展示，但不得混入“正在进行”主列表时造成误导；
  - `ended` 状态不应出现在首页主列表中。
- 输出结果：讨论卡片列表。
- 验收条件：
  - 首页至少展示 topic、expertCount、status、messageCount、updatedAt；
  - 每个 running 讨论应提供“加入观察”入口。

### FR-002 加入观察已有讨论

- 触发条件：用户点击讨论卡片中的“加入观察”。
- 输入数据：discussionId。
- 系统行为：
  - 前端跳转到演播厅页面；
  - 前端请求 discussion 当前状态；
  - 前端连接该 discussion 的事件流。
- 输出结果：用户进入对应 discussion 的演播厅。
- 验收条件：进入 A 讨论后，不应展示 B 讨论的 transcript、insights 或专家状态。

## 5.2 新建讨论模块

### FR-003 输入讨论话题

- 触发条件：用户打开新建讨论页面或弹窗。
- 输入数据：topic。
- 系统行为：
  - 前端提供中文话题输入框；
  - 用户必须输入非空 topic。
- 输出结果：合法 topic 可被提交。
- 验收条件：
  - topic 为空时，前端不得提交请求；
  - topic 为空时，应提示“请输入讨论话题”。

### FR-004 设置专家人数

- 触发条件：用户创建新讨论。
- 输入数据：expertCount。
- 系统行为：
  - 系统默认 expertCount 为 4；
  - 用户可以调整专家人数。
- 输出结果：expertCount 随创建请求提交到后端。
- 验收条件：未手动修改时，expertCount 应为 4。

### FR-005 限制专家人数范围

- 触发条件：用户设置 expertCount。
- 输入数据：expertCount。
- 系统行为：
  - V1 正式限制 expertCount 必须为整数；
  - V1 默认合法范围为 2 到 6；
  - 范围值应集中配置，前端与后端必须使用同一组约束。
- 输出结果：不合法 expertCount 被前端或后端拒绝。
- 验收条件：
  - expertCount 小于 2 或大于 6 时，系统应返回校验错误；
  - 用户提示应为“请选择 2 到 6 位专家”。
- 需求状态：V1 必须实现。

### FR-006 创建 discussion 并生成嘉宾阵容

- 触发条件：用户输入合法 topic 和 expertCount 后点击“生成嘉宾阵容”。
- 输入数据：topic、expertCount。
- 系统行为：
  - 后端创建 discussion；
  - status 初始化为 `preparing`；
  - 后端调用 Deepseek V4 Pro；
  - 后端要求模型输出符合嘉宾阵容 Schema；
  - 后端保存 host 和 experts。
- 输出结果：discussionId、topic、status、participants。
- 验收条件：
  - 系统必须生成 1 位 host；
  - 系统必须生成 expertCount 位 expert；
  - 每位 participant 必须包含 name、profession、title、stance、color。

## 5.3 嘉宾阵容生成模块

### FR-007 生成主持人

- 触发条件：创建 discussion 后调用 LLM。
- 输入数据：topic、expertCount。
- 系统行为：
  - 模型必须生成 1 位主持人；
  - 主持人角色 role 必须为 `host`；
  - 主持人立场应为中立、串联、追问、总结。
- 输出结果：host participant。
- 验收条件：
  - host 数量必须等于 1；
  - host 必须包含 name、profession、title、stance、color。

### FR-008 生成专家嘉宾

- 触发条件：创建 discussion 后调用 LLM。
- 输入数据：topic、expertCount。
- 系统行为：
  - 模型必须生成 expertCount 位专家；
  - 专家之间应具备不同立场；
  - 每位专家应包含姓名、职业、Title、立场和颜色。
- 输出结果：experts 数组。
- 验收条件：
  - experts.length 必须等于 expertCount；
  - 每个 expert 的 role 必须为 `expert`；
  - 每个 expert 的 color 必须为合法十六进制颜色。

### FR-009 Schema 校验模型输出

- 触发条件：LLM 返回嘉宾阵容结果。
- 输入数据：模型原始响应。
- 系统行为：
  - 后端执行 JSON.parse；
  - 后端执行 Schema 校验；
  - 如果字段缺失或格式不合法，后端可执行有限内部重试；
  - 内部重试后仍失败时，如果 discussion 已创建，应标记为 `failed` 并保存可展示错误摘要；
  - 对前端返回结构化错误，不返回模型原始内容；
  - 不允许将原始 JSON 直接展示给用户。
- 输出结果：校验通过的结构化 participants，或结构化错误信息。
- 验收条件：
  - 非 JSON 输出不能进入数据库；
  - 缺失 name、profession、title、stance、color 任一字段时不能进入确认页。

## 5.4 阵容确认模块

### FR-010 展示阵容确认页

- 触发条件：嘉宾阵容生成成功。
- 输入数据：discussion、participants。
- 系统行为：
  - 前端展示讨论话题；
  - 展示主持人卡片；
  - 展示专家卡片；
  - 每张卡片展示姓名、职业、Title、立场和颜色。
- 输出结果：用户可确认阵容。
- 验收条件：
  - 页面不得展示模型 JSON 原文；
  - 所有卡片信息必须来自后端解析后的 participants。

### FR-011 用户确认阵容并开始讨论

- 触发条件：用户点击“确认阵容，进入演播厅”。
- 输入数据：discussionId。
- 系统行为：
  - 后端检查 discussion 是否存在；
  - 后端检查 participants 是否完整；
  - 后端将 status 从 `preparing` 改为 `running`；
  - 后端启动 Orchestrator；
  - 前端进入演播厅页面。
- 输出结果：status 为 `running`。
- 验收条件：
  - participants 不完整时不得进入 running；
  - running 后应能连接事件流。

### FR-012 重新生成阵容

- 触发条件：V1 不提供“重新生成阵容”入口；仅当未来版本显式实现时才允许触发。
- 输入数据：discussionId。
- 系统行为：
  - V1 不实现重新生成阵容；
  - 前端不展示“重新生成阵容”按钮；
  - 如果用户通过旧入口或异常路径触达，应展示固定提示语：“当前版本暂不支持重新生成阵容，请返回重新创建讨论。”；
  - 后端不预留 V1 必须实现的重新生成 API。
- 输出结果：无 V1 输出。
- 验收条件：
  - V1 任务不得依赖重新生成阵容；
  - 不得为 FR-012 引入 participants 覆盖、版本化或局部替换逻辑。
- 需求状态：非 V1 功能，暂不实现。

## 5.5 演播厅模块

### FR-013 展示演播厅布局

- 触发条件：用户进入 running discussion。
- 输入数据：discussionId。
- 系统行为：
  - 前端加载 discussion 详情；
  - 前端展示中文 UI；
  - 页面包含顶部讨论信息、专家状态区、transcript 区、共识分歧区。
- 输出结果：演播厅页面。
- 验收条件：
  - 页面不依赖整个 body 滚动；
  - 专家区、transcript 区、共识分歧区应支持各自独立滚动。

### FR-014 建立实时事件连接

- 触发条件：用户进入演播厅。
- 输入数据：discussionId。
- 系统行为：
  - 前端连接 `GET /api/discussions/:id/events`；
  - 后端按 discussionId 建立事件流；
  - 后端只推送该 discussion 的事件。
- 输出结果：前端实时收到事件。
- 验收条件：discussion A 的事件不得推送给 discussion B 的连接。

### FR-015 主持人开场

- 触发条件：discussion 启动后 phase 进入 `opening`。
- 输入数据：topic、host、participants。
- 系统行为：
  - 后端调用 LLM 生成主持人开场；
  - 开场应为自然语言；
  - 开场保存到 messages；
  - 前端追加到 transcript。
- 输出结果：主持人开场 message。
- 验收条件：
  - speakerRole 必须为 `host`；
  - content 不得为 JSON；
  - message 必须归属当前 discussion。

### FR-016 专家动态发言

- 触发条件：Orchestrator 选择专家为下一位发言者。
- 输入数据：expert、topic、transcript、action。
- 系统行为：
  - 后端调用 LLM 生成专家发言；
  - 发言应保持专家立场；
  - 发言控制在 1 到 2 句；
  - 发言不得展示隐藏思维链；
  - 发言不得说“我举手”等内部事件。
- 输出结果：专家 message。
- 验收条件：
  - message.speakerRole 为 `expert`；
  - content 为自然语言；
  - 前端 transcript 不展示调度原因和内部决策 JSON。

### FR-017 避免机械轮流发言

- 触发条件：Orchestrator 选择下一位专家。
- 输入数据：transcript、participants、previousMessages、phase。
- 系统行为：
  - Orchestrator 应综合 transcript、专家立场、上一条发言内容和讨论阶段；
  - 不得固定按专家列表顺序循环；
  - 同一专家不得连续发言过多。
- 输出结果：nextSpeakerId、action、shouldEnd。
- 验收条件：
  - 在一场多轮讨论中，不应出现严格 Expert1 → Expert2 → Expert3 → Expert4 → Expert1 的固定循环；
  - 同一专家不应连续 3 次发言。

### FR-018 专家状态小窗实时更新

- 触发条件：Orchestrator 选择专家、生成发言、发言完成。
- 输入数据：participantId、status、focusSummary。
- 系统行为：
  - 专家被选中时状态更新为 `preparing`；
  - 发言生成并展示时状态更新为 `speaking`；
  - 发言结束后状态恢复为 `idle`；
  - focusSummary 只能展示公开关注点，不得展示隐藏 chain-of-thought。
- 输出结果：agent_status_update 事件。
- 验收条件：
  - 前端专家小窗状态应随事件更新；
  - focusSummary 不得包含模型隐式推理过程。

### FR-019 transcript 实时追加

- 触发条件：新 message 保存成功。
- 输入数据：message。
- 系统行为：
  - 后端推送 `message_created`；
  - 前端将 message 追加到 transcript；
  - 展示发言人姓名、职业 / Title、颜色和发言内容。
- 输出结果：transcript 新增一条发言。
- 验收条件：
  - transcript 中不得显示“系统选择专家发言”“专家举手”等内部事件；
  - 每条 message 必须显示 speakerName、speakerTitle、content。

## 5.6 实时共识与分歧模块

### FR-020 新发言后提炼共识与分歧

- 触发条件：每产生一条新发言。
- 输入数据：当前 transcript。
- 系统行为：
  - 后端调用 Insight Extractor；
  - Insight Extractor 只基于 transcript 提炼；
  - 输出 JSON；
  - 后端校验 JSON；
  - 保存到 discussion_insights；
  - 推送 `insights_updated`。
- 输出结果：consensus、disagreements。
- 验收条件：
  - 共识与分歧必须在讨论过程中持续更新；
  - 不允许只在最终总结阶段一次性生成。

### FR-021 共识必须基于 transcript

- 触发条件：Insight Extractor 生成 consensus。
- 输入数据：transcript。
- 系统行为：
  - 只能基于已经出现的发言内容提炼；
  - 不得引入 transcript 之外的新事实。
- 输出结果：consensus 数组。
- 验收条件：任意 consensus 应能在 transcript 中找到语义依据。

### FR-022 分歧必须基于观点冲突

- 触发条件：Insight Extractor 生成 disagreements。
- 输入数据：transcript。
- 系统行为：
  - 根据不同专家之间的观点差异提炼分歧；
  - 不得凭空制造冲突。
- 输出结果：disagreements 数组。
- 验收条件：任意 disagreement 应能对应至少两条不同立场的发言。

## 5.7 讨论结束与总结模块

### FR-023 自动结束讨论

- 触发条件：达到预设发言上限，或 Orchestrator 判断信息充分，或进入 closing phase。
- 输入数据：transcript、insights、phase、messageCount。
- 系统行为：
  - Orchestrator 停止选择专家发言；
  - 主持人生成自然语言总结；
  - 保存总结 message；
  - 更新 discussion status 为 `ended`。
- 输出结果：summary message、discussion_ended 事件。
- 验收条件：
  - 总结必须基于完整 transcript；
  - 总结不得输出 JSON；
  - discussion 最终状态为 `ended`。
- 说明：资料建议 MVP 可以默认自动讨论约 12 条左右后总结，具体 maxMessages 属于工程参数，建议配置化。

### FR-024 手动结束讨论

- 触发条件：用户点击“结束讨论”。
- 输入数据：discussionId。
- 系统行为：
  - 后端停止继续专家发言；
  - 进入 closing；
  - 生成主持人总结；
  - 更新状态为 `ended`。
- 输出结果：summary、ended 状态。
- 验收条件：
  - running 状态下可以手动结束；
  - ended 后不得继续生成新专家发言。

## 5.8 多讨论并行隔离模块

### FR-025 数据隔离

- 触发条件：系统同时存在多个 discussion。
- 输入数据：discussionId。
- 系统行为：
  - 所有 participants、messages、insights、events 查询必须带 discussion_id；
  - 不得使用全局数组混存 transcript。
- 输出结果：每个 discussion 拥有独立数据。
- 验收条件：A discussion 的 messages 不会出现在 B discussion 中。

### FR-026 事件流隔离

- 触发条件：多个用户或页面分别监听不同 discussion。
- 输入数据：discussionId。
- 系统行为：
  - SSE / WebSocket 连接按 discussionId 分组；
  - 新事件只推送给对应 discussion 的连接。
- 输出结果：独立事件流。
- 验收条件：A discussion 的 message_created 不会推送到 B discussion 页面。

### FR-027 Orchestrator 隔离

- 触发条件：多个 discussion 同时 running。
- 输入数据：discussionId。
- 系统行为：
  - 每个 running discussion 应拥有独立 Orchestrator 任务或隔离上下文；
  - 每个 Orchestrator 只读取自己的 topic、participants、messages、insights 和 phase。
- 输出结果：多讨论可并行推进。
- 验收条件：A discussion 的 phase 改变不影响 B discussion。

## 5.9 安全与配置模块

### FR-028 API Key 仅后端保存

- 触发条件：系统调用 Deepseek V4 Pro。
- 输入数据：后端环境变量。
- 系统行为：
  - 后端从 `.env` 读取 API Key；
  - 前端不得包含 API Key；
  - 浏览器不得直接请求 Deepseek。
- 输出结果：浏览器 → 本地后端 → Deepseek V4 Pro。
- 验收条件：
  - 前端源码中不出现 `DEEPSEEK_API_KEY`；
  - 前端构建产物中不出现真实 API Key。

---

# 6. 核心实体模型

## 6.1 DiscussionSession

### 实体含义

表示一场 AI 圆桌讨论会话。

```ts
type DiscussionStatus =
  | "preparing"
  | "running"
  | "ended"
  | "failed";

type DiscussionPhase =
  | "opening"
  | "exploration"
  | "debate"
  | "synthesis"
  | "closing"
  | "ended";

interface DiscussionSession {
  id: string;
  topic: string;
  expertCount: number;
  status: DiscussionStatus;
  phase: DiscussionPhase | null;
  messageCount: number;

  /**
   * 建议字段：用于控制 MVP 自动结束条件。
   * 资料中建议默认自动讨论 12 条左右，但具体数值待确认。
   */
  maxMessages?: number;

  /** 建议字段：是否允许用户手动结束讨论。 */
  allowManualEnd?: boolean;

  createdAt: string;
  updatedAt: string;

  /** 建议字段：失败时记录可展示错误摘要。 */
  errorMessage?: string | null;
}
```

### 字段约束

| 字段 | 类型 | 必填 | 说明 | 约束 |
|---|---|---:|---|---|
| id | string | 是 | 讨论 ID | 全局唯一 |
| topic | string | 是 | 讨论话题 | 非空 |
| expertCount | number | 是 | 专家人数 | 默认 4；V1 合法范围 2-6 |
| status | enum | 是 | 讨论状态 | preparing / running / ended / failed |
| phase | enum/null | 否 | 讨论阶段 | running 后应存在 |
| messageCount | number | 是 | 发言数量 | >= 0 |
| maxMessages | number | 否 | 最大自动发言数 | 建议字段 |
| allowManualEnd | boolean | 否 | 是否允许手动结束 | 建议字段 |
| createdAt | string | 是 | 创建时间 | ISO 时间字符串 |
| updatedAt | string | 是 | 更新时间 | ISO 时间字符串 |
| errorMessage | string/null | 否 | 失败摘要 | failed 时可存在 |

## 6.2 Participant

### 实体含义

表示一位参与讨论的 AI 角色，包括主持人和专家。

```ts
type ParticipantRole = "host" | "expert";

type ParticipantStatus =
  | "idle"
  | "preparing"
  | "speaking";

interface Participant {
  id: string;
  discussionId: string;
  role: ParticipantRole;
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
  status: ParticipantStatus;

  /** 公开关注点摘要。只能展示可公开状态，不得保存或展示隐藏 chain-of-thought。 */
  focusSummary?: string | null;

  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
}
```

### 字段约束

| 字段 | 类型 | 必填 | 说明 | 约束 |
|---|---|---:|---|---|
| id | string | 是 | 参与者 ID | 全局唯一 |
| discussionId | string | 是 | 所属讨论 ID | 必须关联 Discussion |
| role | enum | 是 | host / expert | 只能二选一 |
| name | string | 是 | 姓名 | 非空 |
| profession | string | 是 | 职业 | 非空 |
| title | string | 是 | Title / 身份标签 | 非空 |
| stance | string | 是 | 立场 | 非空 |
| color | string | 是 | 专属颜色 | 十六进制颜色 |
| status | enum | 是 | 当前状态 | idle / preparing / speaking |
| focusSummary | string/null | 否 | 公开关注点 | 不得包含隐藏推理 |
| sortOrder | number | 是 | 展示顺序 | host 通常在前 |
| createdAt | string | 是 | 创建时间 | ISO 时间 |
| updatedAt | string | 否 | 更新时间 | ISO 时间 |

## 6.3 Message

### 实体含义

表示 transcript 中的一条自然语言发言。

```ts
type SpeakerRole = "host" | "expert";

interface Message {
  id: string;
  discussionId: string;
  participantId: string;
  speakerRole: SpeakerRole;
  speakerName: string;
  speakerTitle: string;
  speakerProfession?: string;
  color: string;
  content: string;

  /**
   * 建议字段：记录该发言的动作来源，如 opening / reply / refute / supplement / summary。
   * 不直接展示给用户。
   */
  action?: "opening" | "reply" | "refute" | "supplement" | "synthesis" | "summary";

  createdAt: string;
}
```

### 字段约束

| 字段 | 类型 | 必填 | 说明 | 约束 |
|---|---|---:|---|---|
| id | string | 是 | 发言 ID | 全局唯一 |
| discussionId | string | 是 | 所属讨论 | 必须关联 Discussion |
| participantId | string | 是 | 发言人 ID | 必须关联 Participant |
| speakerRole | enum | 是 | host / expert | 只能二选一 |
| speakerName | string | 是 | 发言人姓名 | 从 Participant 冗余保存 |
| speakerTitle | string | 是 | 发言人 Title | 从 Participant 冗余保存 |
| speakerProfession | string | 否 | 发言人职业 | 建议字段 |
| color | string | 是 | 发言人颜色 | 十六进制 |
| content | string | 是 | 发言内容 | 自然语言，不得是 JSON |
| action | enum | 否 | 发言类型 | 建议字段 |
| createdAt | string | 是 | 创建时间 | ISO 时间 |

## 6.4 DiscussionInsight

### 实体含义

表示某场讨论的实时共识与分歧快照。

MVP 推荐使用聚合表，保存最新共识和分歧数组，便于前端直接展示。

```ts
interface DiscussionInsight {
  id: string;
  discussionId: string;
  consensus: InsightItem[];
  disagreements: InsightItem[];
  updatedAt: string;
}

interface InsightItem {
  id: string;
  content: string;

  /** 建议字段：用于追踪该共识或分歧来源于哪些发言。 */
  relatedMessageIds?: string[];
}
```

## 6.5 DiscussionEvent

### 实体含义

表示后端推送给前端的事件。该实体可用于 SSE 断线恢复和事件审计。

```ts
type DiscussionEventType =
  | "discussion_started"
  | "agent_status_update"
  | "message_created"
  | "insights_updated"
  | "discussion_summary"
  | "discussion_ended"
  | "error";

interface DiscussionEvent<TPayload = unknown> {
  id: string;
  discussionId: string;
  type: DiscussionEventType;
  payload: TPayload;
  createdAt: string;
}
```

## 6.6 LineupGenerationResult

### 实体含义

大模型生成嘉宾阵容时必须返回的结构。

```ts
interface LineupGenerationResult {
  host: GeneratedParticipant;
  experts: GeneratedParticipant[];
}

interface GeneratedParticipant {
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
}
```

### 约束规则

1. host 必须存在。
2. experts 必须存在。
3. experts.length 必须等于用户输入的 expertCount。
4. 每个 GeneratedParticipant 必须包含 name、profession、title、stance、color。
5. color 必须是合法十六进制颜色，例如 `#2563EB`。
6. 模型不得返回解释文字。
7. 模型不得返回 Markdown 包裹的 JSON。
8. 解析失败时不得保存入库。

## 6.7 OrchestratorDecision

### 实体含义

Orchestrator 决定下一步发言者和讨论动作时使用的结构化输出。

```ts
type OrchestratorAction =
  | "host_opening"
  | "host_follow_up"
  | "expert_reply"
  | "expert_supplement"
  | "expert_refute"
  | "host_synthesis"
  | "host_summary"
  | "end_discussion";

interface OrchestratorDecision {
  nextSpeakerId: string | null;
  action: OrchestratorAction;
  reasonPublic: string;
  shouldEnd: boolean;
}
```

### 约束规则

1. 如果 shouldEnd 为 false，nextSpeakerId 必须存在。
2. 如果 action 为 `end_discussion` 或 `host_summary`，nextSpeakerId 应为 host 的 participantId。
3. reasonPublic 只能作为日志或公开状态摘要，不得包含隐藏 chain-of-thought。
4. OrchestratorDecision 不得直接展示在 transcript 中。

## 6.8 InsightExtractionResult

### 实体含义

Insight Extractor 输出的共识与分歧结构。

```ts
interface InsightExtractionResult {
  consensus: string[];
  disagreements: string[];
}
```

### 约束规则

1. consensus 必须是字符串数组。
2. disagreements 必须是字符串数组。
3. 每条内容应控制在一句话。
4. 内容必须基于 transcript。
5. 不得引入外部信息。
6. 不得输出解释文字。

---

# 7. 数据关系说明

## 7.1 Discussion 与 Participant

一个 DiscussionSession 可以包含多个 Participant。

```text
DiscussionSession 1 ── n Participant
```

约束：

1. 每个 DiscussionSession 必须包含 1 位 host。
2. 每个 DiscussionSession 必须包含 expertCount 位 expert。
3. 每个 Participant 必须属于一个 DiscussionSession。
4. Participant 不能跨 discussion 复用。

## 7.2 Discussion 与 Message

一个 DiscussionSession 可以包含多条 Message。

```text
DiscussionSession 1 ── n Message
```

约束：

1. 每条 Message 必须属于一个 DiscussionSession。
2. 查询 transcript 时必须按 discussionId 查询。
3. Message 应按 createdAt 正序展示。
4. Message 只能表示主持人或专家的自然语言发言。
5. 内部调度事件不得保存为 transcript message。

## 7.3 Participant 与 Message

一个 Participant 可以产生多条 Message。

```text
Participant 1 ── n Message
```

约束：

1. 每条 Message 必须有 participantId。
2. Message 中可以冗余 speakerName、speakerTitle、color，用于历史展示稳定性。
3. 即使 Participant 后续被修改，历史 Message 展示也不应被破坏。

## 7.4 Discussion 与 DiscussionInsight

一个 DiscussionSession 应拥有一个当前 DiscussionInsight 快照。

```text
DiscussionSession 1 ── 1 DiscussionInsight
```

MVP 简化设计：

- 不保存每一次 insight 历史；
- 只保存当前最新 consensus 和 disagreements。

可扩展设计：

- 后续可拆分为 InsightItem 表，保存历史版本与来源 messageIds。

## 7.5 Discussion 与 DiscussionEvent

一个 DiscussionSession 可以产生多条 DiscussionEvent。

```text
DiscussionSession 1 ── n DiscussionEvent
```

约束：

1. 每条事件必须带 discussionId。
2. SSE / WebSocket 事件推送时必须按 discussionId 隔离。
3. 事件可用于断线恢复。
4. error 事件只能推送给对应 discussion 的客户端。

---

# 8. API 契约

## 8.1 获取讨论列表

```http
GET /api/discussions
```

### 功能说明

获取当前讨论列表。首页应优先展示正在进行的讨论。

### Query Parameters

| 参数 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| status | string | 否 | 可选过滤值：preparing / running / ended / failed |
| limit | number | 否 | 返回数量，建议默认 20 |
| offset | number | 否 | 分页偏移，建议字段 |

### Response Body

```json
{
  "items": [
    {
      "id": "discussion_001",
      "topic": "AI 是否会取代初级程序员",
      "expertCount": 4,
      "status": "running",
      "phase": "debate",
      "messageCount": 12,
      "updatedAt": "2026-06-21T01:30:00.000Z"
    }
  ],
  "total": 1
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 获取成功 |
| 500 | 服务端查询失败 |

## 8.2 创建讨论并生成嘉宾阵容

```http
POST /api/discussions
```

### 功能说明

用户输入讨论主题和专家人数后，系统创建 discussion，并调用大模型生成主持人和专家阵容。

### Request Body

```json
{
  "topic": "AI 是否会取代初级程序员",
  "expertCount": 4
}
```

### Response Body

```json
{
  "discussion": {
    "id": "discussion_001",
    "topic": "AI 是否会取代初级程序员",
    "expertCount": 4,
    "status": "preparing",
    "phase": null,
    "messageCount": 0,
    "createdAt": "2026-06-21T01:30:00.000Z",
    "updatedAt": "2026-06-21T01:30:00.000Z"
  },
  "participants": [
    {
      "id": "host_001",
      "discussionId": "discussion_001",
      "role": "host",
      "name": "林知远",
      "profession": "科技评论主持人",
      "title": "圆桌主持人",
      "stance": "中立串联，推动观点交锋",
      "color": "#7C3AED",
      "status": "idle",
      "focusSummary": null,
      "sortOrder": 0
    }
  ]
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 201 | 创建成功 |
| 400 | 输入参数不合法 |
| 502 | 模型调用失败 |
| 422 | 模型返回结果不符合 Schema |
| 500 | 服务端异常 |

### 异常情况

| 异常 | 后端处理 | 用户提示 | 是否允许重试 |
|---|---|---|---|
| topic 为空 | 返回 400 | 请输入讨论话题 | 是 |
| expertCount 不合法 | 返回 400 | 请选择 2 到 6 位专家 | 是，修改输入后重试 |
| LLM 超时 | 后端有限内部重试；仍失败则 discussion 标记 failed | 嘉宾生成超时，请重新创建讨论 | 否，不在 failed discussion 上恢复 |
| LLM 输出非 JSON | 后端有限内部重试；仍失败则返回 422 并标记 failed | 嘉宾生成失败，请重新创建讨论 | 否，不在 failed discussion 上恢复 |
| Schema 校验失败 | 不保存 participants；如 discussion 已创建则标记 failed | 嘉宾格式异常，请重新创建讨论 | 否，不在 failed discussion 上恢复 |

## 8.3 获取讨论详情

```http
GET /api/discussions/:id
```

### 功能说明

获取单个 discussion 的完整当前状态，用于进入确认页或演播厅时恢复页面。

### Response Body

```json
{
  "discussion": {
    "id": "discussion_001",
    "topic": "AI 是否会取代初级程序员",
    "expertCount": 4,
    "status": "running",
    "phase": "debate",
    "messageCount": 8,
    "createdAt": "2026-06-21T01:30:00.000Z",
    "updatedAt": "2026-06-21T01:35:00.000Z"
  },
  "participants": [],
  "messages": [],
  "insights": {
    "consensus": [],
    "disagreements": []
  }
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 获取成功 |
| 404 | discussion 不存在 |
| 500 | 服务端异常 |

## 8.4 确认阵容并开始讨论

```http
POST /api/discussions/:id/start
```

### 功能说明

用户确认嘉宾阵容后，启动讨论，进入 running 状态。

### Request Body

```json
{}
```

### Response Body

```json
{
  "discussionId": "discussion_001",
  "status": "running",
  "phase": "opening"
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 启动成功 |
| 400 | 当前状态不允许启动 |
| 404 | discussion 不存在 |
| 409 | participants 不完整 |
| 500 | 服务端异常 |

## 8.5 监听讨论实时事件

```http
GET /api/discussions/:id/events
```

### 功能说明

建立 SSE 连接，实时接收讨论事件。

### 事件示例：message_created

```json
{
  "type": "message_created",
  "payload": {
    "message": {
      "id": "msg_001",
      "discussionId": "discussion_001",
      "participantId": "expert_001",
      "speakerRole": "expert",
      "speakerName": "周启明",
      "speakerTitle": "技术乐观派",
      "speakerProfession": "AI 工程负责人",
      "color": "#2563EB",
      "content": "我认为 AI 会替代一部分重复性编码，但真正稀缺的是需求理解和系统设计能力。",
      "createdAt": "2026-06-21T01:36:00.000Z"
    }
  }
}
```

### 事件示例：agent_status_update

```json
{
  "type": "agent_status_update",
  "payload": {
    "participantId": "expert_002",
    "status": "preparing",
    "focusSummary": "准备从教育培训成本角度补充"
  }
}
```

### 事件示例：insights_updated

```json
{
  "type": "insights_updated",
  "payload": {
    "consensus": [
      {
        "id": "consensus_001",
        "content": "多位专家都认为 AI 会改变初级岗位的工作内容。"
      }
    ],
    "disagreements": [
      {
        "id": "disagreement_001",
        "content": "专家们对 AI 是否会大规模替代初级程序员存在分歧。"
      }
    ]
  }
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | SSE 连接成功 |
| 404 | discussion 不存在 |
| 500 | 事件流建立失败 |

## 8.6 获取 transcript

```http
GET /api/discussions/:id/messages
```

### 功能说明

获取某个 discussion 的历史 transcript。

### Query Parameters

| 参数 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| limit | number | 否 | 默认 100 |
| before | string | 否 | 游标，建议字段 |

### Response Body

```json
{
  "items": [
    {
      "id": "msg_001",
      "discussionId": "discussion_001",
      "participantId": "host_001",
      "speakerRole": "host",
      "speakerName": "林知远",
      "speakerTitle": "圆桌主持人",
      "speakerProfession": "科技评论主持人",
      "color": "#7C3AED",
      "content": "欢迎来到今天的 AI 圆桌，我们将围绕 AI 是否会取代初级程序员展开讨论。",
      "createdAt": "2026-06-21T01:34:00.000Z"
    }
  ]
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 获取成功 |
| 404 | discussion 不存在 |
| 500 | 服务端异常 |

## 8.7 获取实时共识与分歧

```http
GET /api/discussions/:id/insights
```

### 功能说明

获取某个 discussion 当前最新共识与分歧快照。

### Response Body

```json
{
  "discussionId": "discussion_001",
  "consensus": [
    {
      "id": "consensus_001",
      "content": "多位专家都认为 AI 会改变初级岗位的工作内容。"
    }
  ],
  "disagreements": [
    {
      "id": "disagreement_001",
      "content": "专家们对 AI 是否会大规模替代初级程序员存在分歧。"
    }
  ],
  "updatedAt": "2026-06-21T01:36:00.000Z"
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 获取成功 |
| 404 | discussion 不存在 |
| 500 | 服务端异常 |

## 8.8 手动结束讨论

```http
POST /api/discussions/:id/end
```

### 功能说明

用户手动结束正在进行的讨论，系统进入总结阶段。

### Request Body

```json
{
  "reason": "user_requested"
}
```

### Response Body

```json
{
  "discussionId": "discussion_001",
  "status": "ended",
  "summaryMessageId": "msg_summary_001"
}
```

### 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 结束成功 |
| 400 | 当前状态不允许结束 |
| 404 | discussion 不存在 |
| 500 | 总结生成失败或服务端异常 |

---

# 9. 输入输出说明

## 9.1 主要输入

| 输入项 | 类型 | 是否明确要求 | 说明 |
|---|---|---:|---|
| topic | string | 是 | 用户输入的讨论话题 |
| expertCount | number | 是 | 专家人数，默认 4 |
| confirmLineup | action | 是 | 用户确认阵容 |
| endDiscussion | action | 是 | 用户可手动结束讨论，资料中建议提供 |

## 9.2 建议输入 / 待确认输入

| 输入项 | 类型 | 状态 | 说明 |
|---|---|---|---|
| maxMessages | number | 建议字段 | 控制自动讨论上限，资料建议约 12 条左右 |
| discussionMode | string | 待确认 | 资料未明确要求不同讨论模式 |
| enableRebuttal | boolean | 待确认 | 资料要求专家可反驳，但未要求用户开关 |
| outputSummary | boolean | 待确认 | 资料要求结束时总结，不建议作为关闭项 |
| language | string | 待确认 | 资料要求中文 UI，未说明多语言 |

## 9.3 主要输出

| 输出项 | 说明 |
|---|---|
| discussionId | 当前讨论 ID |
| 讨论列表 | 首页展示正在进行的讨论 |
| 嘉宾列表 | 主持人和专家卡片 |
| 主持人开场 | transcript 第一阶段内容 |
| 多轮发言 transcript | 实时追加 |
| 专家状态 | idle / preparing / speaking |
| 公开关注点 | focusSummary |
| 实时共识 | consensus 列表 |
| 实时分歧 | disagreements 列表 |
| 主持人总结 | 讨论结束时自然语言总结 |
| 错误提示 | 输入错误、模型失败、网络错误等 |

---

# 10. 状态流转

## 10.1 Discussion 状态

```text
preparing
→ running
→ ended

preparing
→ failed

running
→ failed
```

## 10.2 Discussion 状态说明

| 状态 | 状态含义 | 进入条件 | 退出条件 | 可触发操作 |
|---|---|---|---|---|
| preparing | 已创建 discussion，正在或已经生成阵容，等待用户确认 | 用户提交新建讨论 | 用户确认阵容 / 生成失败 | 展示阵容、确认阵容 |
| running | 讨论正在进行 | 用户确认阵容 | 达到结束条件 / 用户手动结束 / 异常失败 | 推进讨论、推送事件、更新 insights |
| ended | 讨论已结束 | 主持人总结完成 | 无 | 查看历史 |
| failed | 讨论失败 | 模型失败、Schema 失败、服务异常 | 无；V1 将 failed 视为终态 | 展示错误、引导用户返回首页或重新创建讨论 |

## 10.3 Discussion Phase 流转

```text
opening
→ exploration
→ debate
→ synthesis
→ closing
→ ended
```

## 10.4 Phase 说明

| Phase | 含义 | 进入条件 | 退出条件 | 可能操作 |
|---|---|---|---|---|
| opening | 主持人开场 | discussion running 后 | 开场 message 生成完成 | 生成主持人开场 |
| exploration | 专家提出初始观点 | 开场完成 | 初始观点充分 | 选择专家发言 |
| debate | 专家补充、反驳、回应 | 初始观点完成 | 分歧和共识足够明显 | 动态发言调度 |
| synthesis | 主持人串联阶段 | 讨论接近收束 | 准备总结 | 主持人串联共识分歧 |
| closing | 主持人总结阶段 | 达到结束条件或用户手动结束 | 总结完成 | 生成总结 |
| ended | 讨论结束 | 总结保存完成 | 无 | 只读展示 |

## 10.5 Participant 状态流转

```text
idle
→ preparing
→ speaking
→ idle
```

| 状态 | 含义 | 进入条件 | 退出条件 |
|---|---|---|---|
| idle | 待机 | 初始状态或发言完成后 | 被 Orchestrator 选中 |
| preparing | 准备发言 | Orchestrator 选择其为下一位发言者 | LLM 生成发言并即将展示 |
| speaking | 发言中 | message 创建并推送 | message 推送完成 |

## 10.6 Mermaid 状态图

```mermaid
stateDiagram-v2
    [*] --> preparing: 用户创建讨论
    preparing --> running: 用户确认阵容
    preparing --> failed: 嘉宾生成失败
    running --> ended: 主持人总结完成
    running --> failed: 模型调用失败 / 状态异常
    ended --> [*]
    failed --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> opening
    opening --> exploration: 主持人开场完成
    exploration --> debate: 初始观点充分
    debate --> synthesis: 共识分歧逐渐清晰
    synthesis --> closing: 达到结束条件
    closing --> ended: 主持人总结完成
    ended --> [*]
```

---

# 11. 核心业务规则

## 11.1 讨论创建规则

1. topic 不能为空。
2. expertCount 默认值必须为 4。
3. expertCount 必须是整数，V1 合法范围为 2 到 6，范围值应集中配置。
4. 创建 discussion 后，初始 status 应为 `preparing`。
5. 只有 participants 完整时，discussion 才能进入 `running`。

## 11.2 嘉宾生成规则

1. 每场 discussion 必须有且仅有 1 位主持人。
2. 每场 discussion 必须有 expertCount 位专家。
3. 主持人必须具备中立、串联、追问、总结职责。
4. 专家之间必须具备不同立场，避免全部观点一致。
5. 每位 participant 必须包含 name、profession、title、stance、color。
6. color 必须为合法十六进制颜色。
7. 模型输出必须通过 Schema 校验。
8. 未通过 Schema 校验的数据不得进入数据库。
9. 前端不得展示模型原始 JSON。

## 11.3 发言调度规则

1. 发言调度必须由后端 Orchestrator 完成。
2. 前端不得决定下一位发言者。
3. 专家不得严格机械轮流发言。
4. 同一专家不应连续发言超过 2 次。
5. 如果上一条发言提出争议，应优先考虑选择立场不同的专家。
6. 每位专家都应有发言机会，但不要求完全平均。
7. transcript 信息充分时，应进入总结阶段。
8. Orchestrator 的内部决策不得展示在 transcript 中。

## 11.4 发言内容规则

1. 主持人开场、串联、总结应为自然语言。
2. 专家发言应为自然语言。
3. 专家每次发言控制在 1 到 2 句。
4. 专家发言应符合其身份、专业领域、Title 和立场。
5. 专家发言不得输出 JSON。
6. 专家发言不得展示隐藏 chain-of-thought。
7. 专家发言不得说“我举手”“我要抢答”等内部事件。
8. transcript 只展示正式发言内容。

## 11.5 共识与分歧规则

1. 每产生一条新发言后，应触发共识与分歧提炼。
2. 共识和分歧必须基于 transcript。
3. 共识不得引入外部知识。
4. 分歧必须来自不同观点之间的冲突。
5. 共识与分歧应实时更新。
6. 共识与分歧前端展示时不得显示 JSON 原文。
7. 共识与分歧可以覆盖式更新为最新快照。

## 11.6 总结规则

1. 总结必须由主持人生成。
2. 总结必须基于完整 transcript 和当前共识分歧。
3. 总结必须为自然语言。
4. 总结不得输出 JSON。
5. 总结不得包含内部调度过程。
6. 总结完成后，discussion status 应变为 `ended`。
7. ended 状态下不得继续生成专家发言。

## 11.7 多讨论隔离规则

1. participants 必须带 discussion_id。
2. messages 必须带 discussion_id。
3. insights 必须带 discussion_id。
4. events 必须带 discussion_id。
5. 查询任何 discussion 数据时必须使用 discussionId 过滤。
6. SSE / WebSocket 事件必须按 discussionId 隔离。
7. 不得使用单个全局数组保存所有讨论 transcript。
8. 每个 running discussion 应有隔离的 Orchestrator 上下文。

## 11.8 安全规则

1. Deepseek API Key 只能存在后端。
2. API Key 必须从环境变量读取。
3. 前端不得出现 API Key。
4. 浏览器不得直接请求 Deepseek。
5. 错误信息不得把 API Key、完整请求头或敏感环境变量返回给前端。

---

# 12. 异常场景

## 12.1 用户输入为空

| 项目 | 内容 |
|---|---|
| 异常原因 | topic 为空 |
| 系统表现 | 前端阻止提交或后端返回 400 |
| 用户提示 | 请输入讨论话题 |
| 后端处理 | 不创建 discussion |
| 是否允许重试 | 是 |

## 12.2 主题过短

| 项目 | 内容 |
|---|---|
| 异常原因 | topic 长度过短，可能无法生成有效阵容 |
| 系统表现 | 建议前端提示 |
| 用户提示 | 请输入更具体的讨论话题 |
| 后端处理 | 可返回 400 |
| 是否允许重试 | 是 |
| 需求状态 | 待确认，资料未明确最小长度 |

## 12.3 专家人数不合法

| 项目 | 内容 |
|---|---|
| 异常原因 | expertCount 不是数字、过小或过大 |
| 系统表现 | 请求被拒绝 |
| 用户提示 | 请选择 2 到 6 位专家 |
| 后端处理 | 返回 400 |
| 是否允许重试 | 是 |
| 需求状态 | V1 正式业务约束 |

## 12.4 AI 生成嘉宾失败

| 项目 | 内容 |
|---|---|
| 异常原因 | Deepseek 调用失败、超时或返回空内容 |
| 系统表现 | 后端有限内部重试；仍失败则 discussion 进入 failed |
| 用户提示 | 嘉宾阵容生成失败，请重新创建讨论 |
| 后端处理 | 记录错误日志，保存 failed 状态和可展示错误摘要 |
| 是否允许重试 | 否，不在 failed discussion 上恢复 |

## 12.5 AI 返回格式不符合 Schema

| 项目 | 内容 |
|---|---|
| 异常原因 | 模型返回非 JSON、字段缺失、颜色格式错误、专家数量不匹配 |
| 系统表现 | 后端拒绝保存 participants |
| 用户提示 | 嘉宾格式异常，请重新创建讨论 |
| 后端处理 | 可执行有限次数内部重试；仍失败则返回 422，并在已创建 discussion 上标记 failed |
| 是否允许重试 | 否，不在 failed discussion 上恢复 |

## 12.6 用户确认阵容时 participants 不完整

| 项目 | 内容 |
|---|---|
| 异常原因 | 缺少 host 或 expert 数量不足 |
| 系统表现 | 不允许进入 running |
| 用户提示 | 嘉宾阵容不完整，请重新创建讨论 |
| 后端处理 | 返回 409 |
| 是否允许重试 | 否，V1 不提供重新生成阵容 |

## 12.7 Orchestrator 无法选择下一位发言者

| 项目 | 内容 |
|---|---|
| 异常原因 | LLM 决策失败、返回 nextSpeakerId 不存在、shouldEnd 与 action 冲突 |
| 系统表现 | 讨论暂停或进入 fallback |
| 用户提示 | 讨论调度异常，系统正在尝试恢复 |
| 后端处理 | 使用规则 fallback 或进入 closing |
| 是否允许重试 | 是 |

### 建议 fallback

1. 优先选择最近未发言且立场不同的专家；
2. 如果无法选择专家，则让主持人进行串联；
3. 如果仍失败，则进入 closing 生成总结。

## 12.8 发言生成超时

| 项目 | 内容 |
|---|---|
| 异常原因 | 模型调用超时 |
| 系统表现 | 当前 speaker 状态恢复 idle，推送 error 事件 |
| 用户提示 | 当前发言生成超时，系统将尝试继续 |
| 后端处理 | 记录日志，可重试一次 |
| 是否允许重试 | 是 |

## 12.9 发言内容不合法

| 项目 | 内容 |
|---|---|
| 异常原因 | LLM 返回 JSON、空内容、过长内容或包含内部推理 |
| 系统表现 | 不保存 message 或执行清洗后保存 |
| 用户提示 | 当前发言生成异常，系统将重试 |
| 后端处理 | 校验、重试、失败后跳过该轮 |
| 是否允许重试 | 是 |

## 12.10 共识分歧提炼失败

| 项目 | 内容 |
|---|---|
| 异常原因 | Insight Extractor 调用失败或返回格式异常 |
| 系统表现 | transcript 正常追加，但 insights 暂不更新 |
| 用户提示 | 共识与分歧更新失败，稍后重试 |
| 后端处理 | 保留上一版 insights，记录错误日志 |
| 是否允许重试 | 是 |

## 12.11 总结生成失败

| 项目 | 内容 |
|---|---|
| 异常原因 | 主持人总结模型调用失败 |
| 系统表现 | 后端有限内部重试；仍失败则 discussion 进入 failed |
| 用户提示 | 总结生成失败，本场讨论已停止 |
| 后端处理 | 记录错误日志，保存 failed 状态和可展示错误摘要 |
| 是否允许重试 | 否，不在 failed discussion 上恢复 |

## 12.12 网络请求失败

| 项目 | 内容 |
|---|---|
| 异常原因 | 前后端网络异常 |
| 系统表现 | 前端接口请求失败 |
| 用户提示 | 网络连接异常，请稍后重试 |
| 后端处理 | 无特殊处理，日志记录 |
| 是否允许重试 | 是 |

## 12.13 SSE 连接中断

| 项目 | 内容 |
|---|---|
| 异常原因 | 浏览器断开、服务重启、网络不稳定 |
| 系统表现 | 前端停止收到实时事件 |
| 用户提示 | 实时连接已断开，正在重连 |
| 后端处理 | 客户端重连后可通过详情接口恢复当前状态 |
| 是否允许重试 | 是 |

## 12.14 前后端状态不一致

| 项目 | 内容 |
|---|---|
| 异常原因 | SSE 丢事件、请求缓存、重复启动 |
| 系统表现 | 前端状态与数据库不一致 |
| 用户提示 | 状态已刷新 |
| 后端处理 | 以数据库状态为准 |
| 是否允许重试 | 是 |

## 12.15 多讨论数据串台

| 项目 | 内容 |
|---|---|
| 异常原因 | 查询未带 discussionId、全局变量混用、事件广播未隔离 |
| 系统表现 | A 讨论出现 B 讨论消息 |
| 用户提示 | 讨论数据异常，请刷新 |
| 后端处理 | 记录严重错误，修复查询条件和事件分组 |
| 是否允许重试 | 否，属于严重缺陷 |

---

# 13. 非功能需求

## 13.1 性能要求

1. 首页讨论列表接口应在本地环境下快速返回。
2. 创建讨论涉及 LLM 调用，可以展示 loading。
3. 发言生成属于异步推进过程，应通过 SSE / WebSocket 增量更新。
4. 前端 transcript 区域应支持持续追加消息，不应因消息增多导致页面整体滚动失控。
5. MVP 阶段不要求高并发，但必须支持多个 discussion 的逻辑隔离。

## 13.2 可维护性

1. 前后端应分离。
2. Schema 应集中管理，建议放在 shared 包中。
3. LLM Prompt 应集中管理，不应散落在业务代码中。
4. Orchestrator、Insight Extractor、LLM Client 应拆分为独立模块。
5. 数据库访问应封装，不应在页面或路由中直接拼接复杂 SQL。
6. 关键业务规则应有测试覆盖。

## 13.3 可扩展性

1. 后续可扩展更多讨论模式，但第一版不实现。
2. 后续可扩展账号系统，但第一版不实现。
3. 后续可扩展多模型路由，但第一版不实现。
4. 后续可将 SQLite 替换为其他数据库，但第一版明确使用 SQLite。
5. SSE 可在后续替换为 WebSocket，但第一版推荐 SSE。
6. Insight 可从聚合快照扩展为历史版本记录。

## 13.4 日志记录

后端应记录以下日志：

1. discussion 创建日志；
2. 嘉宾生成请求与结果摘要；
3. Schema 校验失败原因；
4. Orchestrator 决策摘要；
5. message 创建日志；
6. insights 更新日志；
7. SSE 连接与断开日志；
8. LLM 调用失败日志；
9. 多讨论隔离相关错误日志。

日志不得记录：

1. API Key；
2. 完整敏感请求头；
3. 用户本地环境敏感信息；
4. 模型隐藏 chain-of-thought。

## 13.5 错误处理

1. 所有 API 应返回结构化错误。
2. 前端应展示用户可理解的中文错误提示。
3. LLM 输出异常不得直接暴露给用户。
4. failed 状态应保存 errorMessage。
5. 输入类错误允许用户修改输入后重试。
6. 一旦 discussion 进入 `failed`，V1 不做原 discussion 恢复；前端应提示用户返回首页或重新创建讨论。

建议错误格式：

```ts
interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
```

## 13.6 数据安全

1. API Key 只能保存在后端 `.env` 中。
2. 前端不得使用 `VITE_DEEPSEEK_API_KEY`。
3. 前端不得直接调用 Deepseek API。
4. 后端错误响应不得包含 API Key。
5. 本地 SQLite 数据文件应放在后端可控目录中。
6. 如果后续加入账号系统，再设计用户权限；第一版暂不实现复杂权限。

## 13.7 前后端解耦

1. 前端通过 API 获取数据。
2. 前端不直接访问 SQLite。
3. 前端不直接调用 LLM。
4. 前端不决定下一位发言者。
5. 后端通过 API 和事件流向前端提供状态。
6. shared Schema 用于统一前后端类型。

## 13.8 AI 输出可控性

1. 嘉宾阵容生成必须使用 JSON Schema。
2. Orchestrator 决策必须使用结构化输出。
3. Insight 提炼必须使用结构化输出。
4. 发言和总结必须是自然语言。
5. 模型输出必须经过后端校验。
6. 不合法输出必须重试或拒绝。
7. 不得将模型原始 JSON 直接展示给用户。

## 13.9 Prompt 可管理性

建议建立 Prompt 文件：

```text
prompts/
├── lineup-generation.prompt.md
├── orchestrator-decision.prompt.md
├── speaker-message.prompt.md
├── insight-extraction.prompt.md
└── host-summary.prompt.md
```

每个 Prompt 应说明：

- 输入变量；
- 输出格式；
- 禁止事项；
- Schema 要求；
- 示例输出。

## 13.10 测试可覆盖性

第一版至少应覆盖：

1. 嘉宾生成 Schema 校验；
2. discussion 状态流转；
3. participants 完整性检查；
4. Orchestrator 避免机械轮流；
5. 同一专家不连续发言超过 2 次；
6. message 保存与查询隔离；
7. insights 更新；
8. SSE 事件类型；
9. 多 discussion 数据隔离；
10. 完整 E2E 创建到总结流程。

---

# 14. 验收标准

## 14.1 创建讨论

Given 用户已输入合法讨论主题和专家人数  
When 用户点击“生成嘉宾阵容”  
Then 系统应创建 DiscussionSession，并返回 discussionId、status 和 participants。

## 14.2 默认专家人数

Given 用户打开新建讨论表单  
When 用户未手动修改专家人数  
Then expertCount 应默认为 4。

## 14.3 专家人数范围

Given 用户将 expertCount 设置为 1 或 7  
When 用户提交新建 discussion  
Then 系统不得创建可启动的 discussion，并应提示“请选择 2 到 6 位专家”。

## 14.4 话题为空

Given 用户未输入讨论话题  
When 用户点击“生成嘉宾阵容”  
Then 系统不得创建 discussion，并应提示“请输入讨论话题”。

## 14.5 嘉宾数量正确

Given 用户设置 expertCount 为 4  
When 系统生成嘉宾阵容  
Then 系统应生成 1 位 host 和 4 位 expert。

## 14.6 嘉宾字段完整

Given 系统生成嘉宾阵容  
When 后端校验模型输出  
Then 每位嘉宾必须包含 name、profession、title、stance 和 color。

## 14.7 嘉宾颜色合法

Given 系统生成嘉宾阵容  
When 后端执行 Schema 校验  
Then 每位嘉宾的 color 必须是合法十六进制颜色。

## 14.8 不展示 JSON 原文

Given 模型返回嘉宾 JSON  
When 前端展示嘉宾确认页  
Then 页面应展示解析后的卡片，不应展示 JSON 原文。

## 14.9 确认阵容进入演播厅

Given 系统已经生成完整嘉宾阵容  
When 用户点击“确认阵容，进入演播厅”  
Then discussion status 应更新为 running，并进入 opening phase。

## 14.10 主持人开场

Given discussion 已进入 running 状态  
When Orchestrator 启动  
Then 系统应生成主持人开场 message，并推送到 transcript。

## 14.11 专家动态发言

Given 主持人开场已完成  
When Orchestrator 选择下一位专家  
Then 系统应生成该专家的 1 到 2 句自然语言发言。

## 14.12 避免机械轮流

Given 一场讨论已产生多条专家发言  
When 检查发言序列  
Then 不应出现严格按专家列表顺序循环的固定发言模式。

## 14.13 限制同一专家连续发言

Given 最近两条专家发言均来自同一专家  
When Orchestrator 选择下一位发言者  
Then 不应继续选择同一专家，除非进入主持人串联或总结。

## 14.14 专家状态更新

Given Orchestrator 选择某专家发言  
When 发言生成过程中  
Then 前端应依次收到 preparing、speaking、idle 状态更新。

## 14.15 不展示隐藏思维链

Given 专家状态小窗展示 focusSummary  
When 用户查看专家状态  
Then focusSummary 只能是公开关注点，不得展示隐藏 chain-of-thought。

## 14.16 transcript 追加

Given 后端保存一条新 message  
When 前端收到 message_created 事件  
Then transcript 区域应追加显示该发言。

## 14.17 共识分歧实时更新

Given 后端保存一条新 message  
When Insight Extractor 执行完成  
Then 前端应收到 insights_updated，并更新共识与分歧区域。

## 14.18 共识基于 transcript

Given 系统生成 consensus  
When 检查 consensus 内容  
Then 每条 consensus 应能在 transcript 中找到语义依据。

## 14.19 分歧基于观点冲突

Given 系统生成 disagreements  
When 检查 disagreement 内容  
Then 每条 disagreement 应来自不同专家观点之间的冲突。

## 14.20 自动总结

Given 讨论达到最大发言数量或信息充分  
When Orchestrator 执行下一步判断  
Then 系统应进入 closing，并生成主持人自然语言总结。

## 14.21 手动结束

Given discussion 正在 running  
When 用户点击“结束讨论”  
Then 系统应停止继续专家发言，并生成主持人总结。

## 14.22 讨论结束状态

Given 主持人总结已保存  
When 后端更新 discussion  
Then discussion status 应为 ended，phase 应为 ended。

## 14.23 多讨论 transcript 隔离

Given 系统存在 discussion A 和 discussion B  
When 用户查看 discussion A  
Then 页面不得显示 discussion B 的 message。

## 14.24 多讨论事件隔离

Given 两个页面分别监听 discussion A 和 discussion B  
When discussion A 产生 message_created  
Then 只有 discussion A 页面收到该事件。

## 14.25 API Key 安全

Given 前端项目已构建  
When 检查前端源码和构建产物  
Then 不应出现 Deepseek API Key。

## 14.26 中文 UI

Given 用户打开任意核心页面  
When 查看页面按钮、标题、提示信息  
Then 页面应使用中文展示。

## 14.27 响应式布局

Given 用户在桌面宽屏、普通桌面和窄屏下打开演播厅  
When 查看页面布局  
Then 专家状态、transcript、共识分歧区域应合理排列并支持独立滚动。

## 14.28 E2E 完整流程

Given 用户从首页开始使用系统  
When 用户创建讨论、确认阵容、进入演播厅并等待总结  
Then 系统应完成从首页到最终主持人总结的完整闭环。

---

# 15. 第一版范围

## 15.1 第一版必须实现的功能

1. 首页展示正在进行的讨论列表。
2. 新建讨论。
3. 输入讨论话题。
4. 设置专家人数，默认 4。
5. 调用 Deepseek V4 Pro 生成主持人和专家。
6. 使用 Schema 校验嘉宾阵容。
7. 展示嘉宾确认页。
8. 用户确认阵容后进入演播厅。
9. 后端 Orchestrator 推进讨论。
10. 主持人开场。
11. 专家基于 transcript 动态发言。
12. 避免机械轮流。
13. 每次发言控制在 1 到 2 句。
14. 专家状态小窗实时更新。
15. transcript 实时追加。
16. 共识与分歧实时更新。
17. 主持人自然语言总结。
18. 用户可手动结束讨论。
19. 多 discussion 数据隔离。
20. SSE 或 WebSocket 实时更新，推荐 SSE。
21. SQLite 持久化。
22. API Key 后端环境变量读取。
23. 中文 UI。
24. 响应式布局。
25. 核心单元测试。
26. E2E 测试。
27. 开发过程体现 SDD + DDD + TDD。

## 15.2 第一版必须实现的数据模型

1. DiscussionSession；
2. Participant；
3. Message；
4. DiscussionInsight；
5. DiscussionEvent。

## 15.3 第一版必须实现的 API

1. `GET /api/discussions`
2. `POST /api/discussions`
3. `GET /api/discussions/:id`
4. `POST /api/discussions/:id/start`
5. `GET /api/discussions/:id/events`
6. `GET /api/discussions/:id/messages`
7. `GET /api/discussions/:id/insights`
8. `POST /api/discussions/:id/end`

## 15.4 第一版必须实现的页面

1. 首页 / 讨论控制台；
2. 新建讨论页面或弹窗；
3. 嘉宾阵容确认页；
4. 演播厅页面。

## 15.5 第一版必须实现的测试范围

### 单元测试

1. topic 校验；
2. expertCount 默认值；
3. expertCount 合法性；
4. LineupGenerationResult Schema 校验；
5. participants 完整性检查；
6. OrchestratorDecision Schema 校验；
7. 同一专家连续发言限制；
8. 避免机械轮流的基础规则；
9. InsightExtractionResult Schema 校验；
10. discussion 状态流转。

### 集成测试

1. 创建 discussion 并保存 participants；
2. 确认阵容后进入 running；
3. 保存 message 后更新 messageCount；
4. 新 message 后更新 insights；
5. 多 discussion 查询隔离；
6. SSE 事件按 discussionId 推送。

### E2E 测试

1. 用户打开首页；
2. 点击发起新讨论；
3. 输入话题；
4. 设置专家人数；
5. 生成嘉宾阵容；
6. 确认阵容；
7. 进入演播厅；
8. 看到主持人开场；
9. 看到专家状态变化；
10. 看到 transcript 追加；
11. 看到共识分歧更新；
12. 点击结束或等待自动结束；
13. 看到主持人总结。

---

# 16. 暂不实现内容

以下内容第一版暂不实现，避免 MVP 范围过大。

## 16.1 多用户账号系统

资料中提到本项目是本地运行 MVP，未要求账号系统。

第一版不实现：

- 注册；
- 登录；
- 用户权限；
- 用户个人中心；
- 多用户数据归属。

## 16.2 复杂权限系统

第一版不实现：

- 管理员后台；
- 角色权限；
- 讨论访问权限；
- 私有 / 公开讨论权限。

## 16.3 真实音视频直播

本项目是 Web App 演播厅模拟，不是音视频会议系统。

第一版不实现：

- 摄像头；
- 麦克风；
- 语音合成；
- 实时视频；
- WebRTC。

## 16.4 真实人类嘉宾参与

第一版嘉宾均为 AI 生成角色。

不实现：

- 真人加入发言；
- 人类嘉宾抢答；
- 观众弹幕参与讨论。

## 16.5 多模型自动路由

资料要求使用 Deepseek V4 Pro。

第一版不实现：

- OpenAI / Claude / Gemini 多模型切换；
- 自动模型路由；
- 模型效果对比；
- 负载均衡。

## 16.6 商业化后台

第一版不实现：

- 数据大屏；
- 运营后台；
- 计费；
- 订单；
- 审核系统。

## 16.7 移动端专项适配

资料要求响应式布局，但未要求完整移动端 App。

第一版只保证窄屏可用，不实现：

- 原生 iOS；
- 原生 Android；
- 小程序；
- 移动端专属交互。

## 16.8 高级讨论配置

资料未明确要求用户配置复杂讨论参数。

第一版暂不实现：

- 多讨论模式；
- 自定义每位专家身份；
- 自定义主持人风格；
- 自定义反驳开关；
- 自定义总结格式；
- 自定义讨论阶段。

## 16.9 历史版本化 Insight

第一版只保存最新共识分歧快照。

暂不实现：

- 每轮 insight 历史版本；
- insight 来源可视化；
- insight diff 对比。

## 16.10 重新生成阵容

资料只要求用户确认阵容后进入演播厅，未要求重新生成。V1 明确不实现 FR-012，避免引入 participants 覆盖、版本化、局部替换和幂等复杂度。

第一版不实现：

- 重新生成嘉宾；
- 局部替换某位专家；
- 手动编辑专家资料。

如果用户触达旧入口或异常路径，应展示固定提示语：“当前版本暂不支持重新生成阵容，请返回重新创建讨论。”

---

# 17. 对后续 DDD 和 TDD 的衔接说明

## 17.1 对 DDD 阶段的作用

这里的 DDD 指 Design-Driven Development，即设计驱动开发。

本 SPEC.md 会直接影响后续 UI / UX、页面结构、组件拆分和前端状态管理。

### 17.1.1 页面结构依据

根据本文档，前端至少拆分为：

1. 首页 / DiscussionList 页面；
2. CreateDiscussionDialog 或 CreateDiscussionPage；
3. LineupPreview 页面；
4. Studio 页面。

### 17.1.2 组件拆分依据

根据实体和业务流程，建议拆分组件：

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

### 17.1.3 状态管理依据

前端核心状态应围绕以下数据组织：

1. discussion；
2. participants；
3. messages；
4. insights；
5. connectionStatus；
6. error。

### 17.1.4 交互设计依据

DDD 阶段需要重点设计：

1. 首页讨论控制台；
2. 新建讨论表单；
3. 嘉宾确认页；
4. 演播厅三栏布局；
5. 专家状态小窗；
6. transcript 发言气泡；
7. 共识与分歧实时面板；
8. 总结展示；
9. 错误提示；
10. SSE 重连状态提示。

### 17.1.5 响应式布局依据

根据规格，演播厅页面需要保证：

1. 桌面端三栏布局；
2. 窄屏下 transcript 优先；
3. 专家状态和共识分歧可放入 Tab 或上下布局；
4. body 不承担主要滚动；
5. panel 内部独立滚动。

## 17.2 对 TDD 阶段的作用

TDD 阶段应将本文档中的业务规则、API 契约、状态流转和异常场景转化为测试用例。

### 17.2.1 可转化为单元测试的内容

1. topic 不能为空；
2. expertCount 默认 4；
3. expertCount 合法范围；
4. 嘉宾生成 Schema；
5. host 数量必须为 1；
6. experts.length 必须等于 expertCount；
7. color 必须为十六进制；
8. OrchestratorDecision 必须合法；
9. shouldEnd 和 nextSpeakerId 组合必须合法；
10. 同一专家不得连续发言超过 2 次；
11. InsightExtractionResult 必须合法；
12. discussion 状态流转是否合法。

### 17.2.2 可转化为集成测试的内容

1. `POST /api/discussions` 创建 discussion；
2. LLM mock 返回嘉宾后保存 participants；
3. Schema 失败时返回 422；
4. `POST /api/discussions/:id/start` 启动讨论；
5. participants 不完整时返回 409；
6. message 保存后 transcript 可查询；
7. 新 message 触发 insights 更新；
8. SSE 推送 message_created；
9. discussionId 隔离查询；
10. 手动结束后生成 summary。

### 17.2.3 可转化为 E2E 测试的内容

完整 E2E 应覆盖：

```text
首页
→ 发起新讨论
→ 输入话题
→ 设置专家人数
→ 生成嘉宾阵容
→ 展示主持人与专家
→ 用户确认阵容
→ 进入演播厅
→ 主持人开场
→ 专家状态变化
→ transcript 追加
→ 共识与分歧更新
→ 主持人总结
→ discussion ended
```

### 17.2.4 Mock 策略

TDD 阶段建议对 LLM 调用进行 mock：

1. mock 嘉宾生成；
2. mock OrchestratorDecision；
3. mock 专家发言；
4. mock InsightExtractionResult；
5. mock 主持人总结。

这样可以保证测试稳定，不依赖真实大模型响应。

---

# 18. 推荐项目结构

基于资料中前后端分离、本地运行、SQLite、Schema 统一管理的要求，推荐结构如下：

```text
ai-panel-studio/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── api/
│   │   │   ├── hooks/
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
│       │   ├── application/
│       │   │   └── discussion/
│       │   │       ├── dto/
│       │   │       ├── ports/
│       │   │       ├── use_cases/
│       │   │       └── orchestrator/
│       │   ├── infrastructure/
│       │   │   ├── persistence/sqlite/
│       │   │   ├── llm/deepseek/
│       │   │   ├── events/sse/
│       │   │   ├── schema/
│       │   │   ├── config/
│       │   │   ├── logging/
│       │   │   ├── clock/
│       │   │   └── id/
│       │   ├── interfaces/
│       │   │   ├── http/
│       │   │   │   ├── routes/
│       │   │   │   ├── controllers/
│       │   │   │   └── presenters/
│       │   │   └── sse/
│       │   └── main.ts
│       └── package.json
│
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── schemas.ts
│       │   ├── types.ts
│       │   └── constants.ts
│       └── package.json
│
├── docs/
│   ├── SPEC.md
│   ├── DOMAIN_MODEL.md
│   ├── TEST_PLAN.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── PROMPT_LOG.md
│
├── data/
│   └── app.db
│
├── .env.example
├── README.md
└── package.json
```

---

# 19. Prompt 契约说明

## 19.1 嘉宾阵容生成 Prompt 输出契约

输出必须是：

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

禁止：

1. 输出解释文字；
2. 输出 Markdown；
3. 输出 JSON 之外的文本；
4. 缺失字段；
5. experts 数量与 expertCount 不一致。

## 19.2 Orchestrator 决策 Prompt 输出契约

输出必须是：

```json
{
  "nextSpeakerId": "expert_002",
  "action": "expert_refute",
  "reasonPublic": "他与上一位专家在岗位替代问题上存在明显分歧",
  "shouldEnd": false
}
```

禁止：

1. 输出隐藏推理链；
2. 输出不存在的 speakerId；
3. 在 shouldEnd 为 false 时 nextSpeakerId 为空；
4. 直接输出自然语言段落。

## 19.3 专家发言 Prompt 输出契约

输出必须是自然语言。

要求：

1. 只输出发言内容；
2. 控制在 1 到 2 句；
3. 保持专家立场；
4. 不输出 JSON；
5. 不展示隐藏思维链；
6. 不说“我举手”；
7. 不描述内部调度。

## 19.4 Insight 提炼 Prompt 输出契约

输出必须是：

```json
{
  "consensus": [
    "string"
  ],
  "disagreements": [
    "string"
  ]
}
```

要求：

1. 只基于 transcript；
2. 每条控制在一句话；
3. 不引入外部信息；
4. 不输出解释文字；
5. 不输出 Markdown。

## 19.5 主持人总结 Prompt 输出契约

输出必须是自然语言总结。

要求：

1. 语气像主持人收尾；
2. 总结共识；
3. 总结分歧；
4. 给出启发；
5. 基于完整 transcript；
6. 不输出 JSON；
7. 不展示内部调度；
8. 不展示隐藏 chain-of-thought。

---

# 20. 数据库表建议

## 20.1 discussions

```sql
CREATE TABLE discussions (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  expert_count INTEGER NOT NULL,
  status TEXT NOT NULL,
  phase TEXT,
  message_count INTEGER NOT NULL DEFAULT 0,
  max_messages INTEGER,
  error_message TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

## 20.2 participants

```sql
CREATE TABLE participants (
  id TEXT PRIMARY KEY,
  discussion_id TEXT NOT NULL,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  profession TEXT NOT NULL,
  title TEXT NOT NULL,
  stance TEXT NOT NULL,
  color TEXT NOT NULL,
  status TEXT NOT NULL,
  focus_summary TEXT,
  sort_order INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  FOREIGN KEY (discussion_id) REFERENCES discussions(id)
);
```

## 20.3 messages

```sql
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  discussion_id TEXT NOT NULL,
  participant_id TEXT NOT NULL,
  speaker_role TEXT NOT NULL,
  speaker_name TEXT NOT NULL,
  speaker_title TEXT NOT NULL,
  speaker_profession TEXT,
  color TEXT NOT NULL,
  content TEXT NOT NULL,
  action TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (discussion_id) REFERENCES discussions(id),
  FOREIGN KEY (participant_id) REFERENCES participants(id)
);
```

## 20.4 discussion_insights

```sql
CREATE TABLE discussion_insights (
  id TEXT PRIMARY KEY,
  discussion_id TEXT NOT NULL UNIQUE,
  consensus_json TEXT NOT NULL,
  disagreements_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (discussion_id) REFERENCES discussions(id)
);
```

## 20.5 discussion_events

```sql
CREATE TABLE discussion_events (
  id TEXT PRIMARY KEY,
  discussion_id TEXT NOT NULL,
  type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (discussion_id) REFERENCES discussions(id)
);
```

---

# 21. 自检清单

## 21.1 是否覆盖了核心业务流程？

已覆盖。

本文档覆盖了：

- 首页查看讨论；
- 新建讨论；
- 嘉宾生成；
- 阵容确认；
- 演播厅实时讨论；
- 专家状态更新；
- transcript 追加；
- 共识分歧更新；
- 主持人总结；
- 多讨论隔离。

## 21.2 是否定义了核心实体模型？

已定义。

包括：

- DiscussionSession；
- Participant；
- Message；
- DiscussionInsight；
- DiscussionEvent；
- LineupGenerationResult；
- OrchestratorDecision；
- InsightExtractionResult。

## 21.3 是否定义了 API 输入输出契约？

已定义。

包括：

- `GET /api/discussions`
- `POST /api/discussions`
- `GET /api/discussions/:id`
- `POST /api/discussions/:id/start`
- `GET /api/discussions/:id/events`
- `GET /api/discussions/:id/messages`
- `GET /api/discussions/:id/insights`
- `POST /api/discussions/:id/end`

## 21.4 是否定义了状态流转？

已定义。

包括：

- Discussion status；
- Discussion phase；
- Participant status；
- Mermaid 状态图。

## 21.5 是否包含异常场景？

已包含。

覆盖：

- 输入为空；
- 主题过短；
- 专家人数不合法；
- AI 生成失败；
- Schema 不符合；
- participants 不完整；
- Orchestrator 决策失败；
- 发言超时；
- insight 失败；
- 总结失败；
- SSE 中断；
- 前后端状态不一致；
- 多讨论串台。

## 21.6 是否包含可验证的验收标准？

已包含。

采用 Given / When / Then 格式定义了核心验收标准。

## 21.7 是否明确第一版范围？

已明确。

第一版聚焦 MVP 核心闭环：

```text
创建讨论
→ 生成阵容
→ 确认阵容
→ 实时讨论
→ 实时共识分歧
→ 主持人总结
```

## 21.8 是否明确暂不实现内容？

已明确。

包括：

- 账号系统；
- 复杂权限；
- 真实音视频；
- 真人嘉宾；
- 多模型路由；
- 商业后台；
- 移动端专项；
- 高级讨论配置；
- insight 历史版本；
- 重新生成阵容。

## 21.9 是否能指导后续 AI 编码？

可以。

本文档已经定义：

- 数据模型；
- API 契约；
- 状态流转；
- 业务规则；
- Prompt 输出契约；
- 异常处理；
- 数据库表建议；
- 测试范围。

AI 编码工具可以基于本文档拆分任务并逐步实现。

## 21.10 是否能指导后续测试用例设计？

可以。

本文档中的以下内容可直接转为测试用例：

- 功能需求；
- 核心业务规则；
- API 状态码；
- Schema 校验规则；
- 状态流转；
- 异常场景；
- Given / When / Then 验收标准；
- 第一版测试范围。

---

# 22. 结论

本文档定义了 AI 圆桌讨论 Web App MVP 的核心规格和数据契约。

后续开发应遵循以下顺序：

```text
SPEC.md
→ shared schemas
→ API contract
→ database schema
→ Prompt contract
→ unit tests
→ backend services
→ frontend pages
→ SSE integration
→ E2E tests
```

第一版不要贪多，重点完成一个稳定、可展示、可测试、可解释的核心闭环：

```text
用户输入话题
→ 系统生成主持人与专家
→ 用户确认阵容
→ 后端 Orchestrator 自动推进讨论
→ 前端实时展示 transcript、专家状态、共识分歧
→ 主持人自然语言总结
```
