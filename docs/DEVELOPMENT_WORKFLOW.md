# DEVELOPMENT_WORKFLOW.md — 开发过程思路与工作流说明

## 1. 整体开发思路

AI Panel Studio 是一个本地运行的 AI 圆桌讨论 Web App MVP。项目目标不是做一个普通聊天机器人，而是实现“用户输入话题 → 生成主持人与专家阵容 → 用户确认 → 演播厅实时讨论 → 共识分歧提炼 → 主持人总结”的完整闭环。

在开发过程中，我没有采用单一 Prompt 直接生成整个项目代码，而是采用“文档驱动 + 任务拆解 + 测试验证 + 持续提交”的工程化 AI 开发流程。

第一步是使用 GPT 辅助整理工程文档，包括 `SPEC.md`、`DOMAIN_MODEL.md` 和 `TEST_PLAN.md`。其中，`SPEC.md` 用来明确系统应该做什么、API 如何约定、AI 输出如何被 Schema 约束；`DOMAIN_MODEL.md` 用来明确领域对象、分层架构、Port/Adapter 和业务规则边界；`TEST_PLAN.md` 用来把功能需求转化为可执行的测试顺序。

第二步是基于这三份文档生成 `IMPLEMENTATION_PLAN.md`，把项目拆解为多个可以独立执行的 Task并进行人工审核查。每个 Task 都包含对应文档依据、目标、测试用例、最小实现范围、通过标准和建议 Git Commit。实际编码时，我不会让 AI 一次性完成整个项目，而是每次只选择一个 Task，让 Claude Code 在明确边界内完成测试、实现、验证和修复。

每个 Task 的执行流程是：

```text
选择当前 Task
→ 阅读 SPEC / DOMAIN_MODEL / TEST_PLAN / IMPLEMENTATION_PLAN
→ 先写测试 Red
→ 运行测试并确认失败
→ 编写最小实现 Green
→ 再次运行测试确认通过
→ 小范围重构 Refactor
→ 记录修改内容、测试命令和结果
→ Git Commit
→ 进入下一个 Task
```

这种流程的重点是控制 AI 的输出范围。AI 可以辅助写测试、写代码、运行命令和排查错误，但需求边界、任务顺序、测试验收和提交节奏由我控制。

---

## 2. Claude Code 与 DeepSeek V4 Pro 的协作方式

本项目中，Claude Code 主要作为代码协作工具使用。它负责读取项目文件、理解当前目录结构、修改代码、运行测试命令、定位报错和给出修改说明。每次调用 Claude Code 时，我会提供当前 Task 编号，并要求它严格阅读 `AGENTS.md`、`SPEC.md`、`DOMAIN_MODEL.md`、`TEST_PLAN.md` 和 `IMPLEMENTATION_PLAN.md`，只完成当前 Task，不提前实现后续功能。

DeepSeek V4 Pro 在项目中有两类作用。第一，它作为业务侧大模型能力，负责生成主持人和专家阵容、专家发言、主持人追问、共识分歧提炼和主持人总结。第二，在开发协作中，它也可以辅助分析代码实现方案和修复思路，但不能绕过项目的 Schema 校验、业务规则和测试流程。

为了保证测试稳定，本项目自动化测试不直接依赖真实 DeepSeek API，而是通过 Fake LLM、Fake Repository、FixedClock、DeterministicIdGenerator 等测试替身隔离外部不确定性。真实 DeepSeek Adapter 只在开发环境或手动 smoke 验证中使用，不作为单元测试和集成测试的强依赖。这样可以避免真实网络、API Key、模型随机输出和费用因素影响测试结果。

在真实模型接入阶段，我重点检查了三类问题：一是模型输出是否为可解析 JSON；二是是否正确从 DeepSeek API 响应中提取 `choices[0].message.content`；三是 `.env` 是否真正加载到后端进程，避免 `USE_FAKE_LLM=false` 配置无效导致系统仍然走 Fake 模式。

---

## 3. 与 AI 协同开发中遇到的问题与解决路径

### 问题一：AI 容易扩大任务范围，导致代码变动失控

在早期开发中，如果只给 AI 一个宽泛目标，例如“根据计划实现功能”，AI 容易一次性修改多个模块，甚至提前实现后续 Task 的内容。这会导致代码变动范围过大，也不利于检查测试是否真的对应当前需求。

解决方式是固定使用 Task 执行 Prompt，明确要求“现在只执行 Task XX，不要提前实现后续 Task”。同时要求 AI 完成后必须报告修改文件、新增测试、运行命令、测试结果、待确认问题和建议 Git Commit。这样每次开发都能对应到一个清晰的任务边界。

### 问题二：实时共识与分歧容易为空、重复或串台

在演播厅中，右侧 insight 面板曾出现“暂无共识 / 暂无分歧”的问题。排查后发现，FakeInsightExtractor 返回的是通用文本，而 InsightGroundingPolicy 会检查洞察内容是否能在 transcript 中找到依据，所以通用洞察被过滤掉了。后来改为关键词驱动：从 transcript 中提取实际词汇，生成带有关键词依据的洞察文本，并扩展中文标点分割规则。

另一个问题是多个预设话题之间出现 insight 串台。原因是早期采用首次命中策略识别话题，自动驾驶脚本中出现 “AI”、核能脚本中出现 “事故” 时容易被其他话题抢走。解决方式是改为计分制话题识别，为每个话题设置高度特异关键词，并要求命中分数达到阈值后再判定话题。

### 问题三：演播厅实时状态更新容易出现前端状态错乱

演播厅需要同时处理 transcript、专家状态、insights、summary 和 discussion status。开发过程中出现过主持人和第一个专家几乎同时发言、专家状态始终显示“待机”、summary 卡片位置异常等问题。

对于主持人与专家发言同时出现的问题，根因是 Orchestrator 开场后延迟不足，前端 SSE 连接还没完全建立，同时上下文 setContext 和 previousSpeakerInfos.push 顺序也会影响第一轮引用。修复时在 Orchestrator 循环开头增加延迟，并调整上下文更新顺序。

对于专家状态始终显示“待机”的问题，根因是 preparing → idle 在同一帧内快速切换，被 React 批量更新合并，用户看不到中间状态；同时部分 reducer 逻辑存在直接修改数组的问题。修复方式是使用不可变替换 participants，并在状态之间增加可感知延迟，让 preparing、speaking、idle 状态都能被前端真实展示。

---

## 4. 对工程化 AI 开发的理解

我理解的“工程化 AI 开发”，不是让 AI 用一个 Prompt 直接生成完整项目，而是把 AI 放进一个受控的软件工程流程中。AI 的优势是生成速度快、能快速解释问题、能辅助重构，但它也容易出现需求漂移、上下文遗漏、过度实现和模型幻觉。因此，开发者不能只做“提问者”，还需要承担需求约束者、架构审查者、测试设计者和质量负责人。
在本项目中，SDD 用来明确“系统应该做什么”和“API / Schema 如何约定”；DDD 用来明确“代码如何组织”和“业务规则放在哪一层”；TDD 用来明确“如何证明当前 Task 做对了”；E2E 用来验证“完整用户链路是否可用”。Claude Code 和 DeepSeek V4 Pro 是开发助手，而不是项目的完全控制者。
工程化的关键不是让 AI 写了多少代码，而是每一步是否有依据：功能来自 SPEC，结构来自 DOMAIN_MODEL，测试来自 TEST_PLAN，执行来自 IMPLEMENTATION_PLAN，问题来自运行和排查记录，提交来自具体 Task。只有这样，AI 生成的代码才不是一次性拼凑，而是可以被验证、维护和解释的工程结果。
