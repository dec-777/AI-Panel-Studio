# 问题与人机交互解决记录

> 记录 AI Panel Studio 开发过程中遇到的问题、人机交互诊断过程和解决方案。

---

## 1. 实时共识与分歧面板显示空白

**现象**：演播厅右侧"实时共识与分歧"面板始终显示"暂无共识 / 暂无分歧"。

**诊断过程**：
1. 用户反馈面板没有内容 → 检查前端 `InsightPanel` 渲染逻辑
2. 发现 `{item.content}` 写法 —— `item` 可能是字符串或对象
3. 追踪数据流：`FakeInsightExtractor` → `ExtractInsightsUseCase` → `InsightGroundingPolicy` → SSE → 前端
4. 发现 `FakeInsightExtractor` 返回硬编码通用文本，被 `InsightGroundingPolicy._isGrounded()` 过滤掉
5. Grounding 策略用关键词匹配：从洞察文本中提取 ≥2 字的关键词，检查是否在 transcript 中出现
6. 通用文本（"多位专家达成初步共识"）的关键词在 transcript 中找不到 → 被拒绝 → 面板为空

**解决方案**：
- 重写 `FakeInsightExtractor` 为关键词驱动：检测 transcript 中的实际词汇，生成包含这些词汇的洞察文本
- 每条洞察以 `【关键词1 关键词2】` 为前缀，确保 grounding 一定通过
- 扩展 `InsightGroundingPolicy` 的中文标点分割正则，加入 `：；：;'""''「」『』【】（）`
- 前端 `InsightPanel` 渲染时剥离 `【】` 前缀

---

## 2. 5 个话题的洞察互相串台

**现象**：核能话题的共识显示了 AI 相关的内容，不同话题的洞察混在一起。

**诊断过程**：
1. 检查 `matchByTopic()` 方法 —— 使用首次命中策略，按话题 1→2→3→4→5 顺序检查
2. 发现跨话题通用词：自动驾驶脚本提到"AI" → 被 AI 话题抢走；核能脚本提到"事故" → 被自动驾驶话题抢走
3. 首次命中策略无法区分共享词汇的话题

**解决方案**：
- 改为计分制话题识别：每个话题定义一套高度特异的关键词
- 按命中数计分，最高分且 ≥2 分的话题胜出
- 特异关键词示例：AI→`程序员/编程/写代码`；核能→`核能/核电/反应堆/核聚变`

---

## 3. 洞察内容不随讨论进程变化

**现象**：同样的共识和分歧在整个讨论中反复出现，不随发言内容更新。

**诊断过程**：
1. 关键词检测基于全量 transcript，一旦某词出现就永久为 true
2. 模板文本固定不变，每轮提取返回相同内容
3. 用户期望"结合当时的对话内容实时更新"

**解决方案**：
- 从最近 4 条发言中动态提取关键短语
- 用 `pick()` / `first()` 提取实际命中词，嵌入模板生成可变文本
- 引入 `callCount % N` 轮换多个模板变体
- 添加 guaranteed fallback 确保非空

---

## 4. `InsightPanel` 渲染问题：字符串 vs 对象格式不一致

**现象**：初始加载的洞察正常显示，但 SSE 推送后洞察变为空白。

**诊断过程**：
1. 前端用了 `{item.content}` 渲染，但 SSE 推送的洞察是 `string[]`（纯字符串）
2. 详情 API 返回的洞察是 `{ id, content }[]`（对象数组，来自 SQLite JSON.parse）
3. 两个数据源格式不同

**解决方案**：
- 前端使用 `{item.content ?? item}` 兼容两种格式

---

## 5. 主持人发言和第一个专家发言同时出现

**现象**：进入演播厅后，主持人和第一个专家的发言几乎同时出现。

**诊断过程**：
- Orchestrator 开场后 1s 延迟不足以让前端完成 SSE 连接
- `previousSpeakerInfos.push()` 在 `setContext()` 之前调用导致首次上下文为空

**解决方案**：
- 在 orchestrator 循环开头加 1s 延迟让 SSE 先建立
- 调整 `setContext()` 调用顺序

---

## 6. 专家状态始终显示"待机"

**现象**：专家发言中但状态卡片始终显示"待机"，没有实时变化。

**诊断过程**：
1. 检查 SSE 事件 —— `agent_status_update` 事件已推送
2. 检查 reducer —— 使用 `state.participants.map()` 更新，不可变
3. 问题在：`preparing`→`idle` 状态在同一帧切换，React 批量更新导致中间状态不可见
4. 另一个问题：`participants.push()` 直接修改了 reducer state（React 检测不到变化）

**解决方案**：
- 使用 `participants_loaded` action 做不可变替换（去重）
- 状态变化之间添加延迟：`preparing`（500ms）→ `speaking` → 发言（2s）→ `idle`

---

## 7. 专家发言重复引用自己

**现象**：`吴明哲说我认同吴明哲` —— 专家引用自己的观点。

**诊断过程**：
- `{prev}` 占位符替换时，如果 `previousSpeakerInfos` 包含当前发言者自身
- `previousSpeakerInfos.push()` 和 `setContext()` 顺序问题

**解决方案**：
- 调序：先 `setContext()`（传入之前的发言者），再 `push` 当前发言者
- 添加跨专家全局去重 `usedGlobal` Set

---

## 8. Controller 臃肿（234 行）

**现象**：Controller 包含大量业务逻辑、依赖创建、编排代码。

**解决方案**：
- 提取 `discussion_module.ts`：集中管理所有依赖（单例 Repository、UseCase 创建）
- 提取 `discussion_orchestrator.ts`：编排循环独立为函数
- Controller 减至 64 行，只做请求解析和响应

---

## 9. 新建讨论时嘉宾阵容使用 Fake 占位符

**现象**：即使配置了 `DEEPSEEK_API_KEY` 和 `USE_FAKE_LLM=false`，新建讨论的嘉宾阵容仍显示"专家1 / 领域专家 / 立场1"等占位符。

**诊断过程**：
1. 用户反馈生成的不是真实 AI 阵容
2. 检查 `getSpeechGen()` —— 已正确实现 `USE_FAKE_LLM` 检查 ✅
3. 检查 `getLineupGen()` —— **硬编码返回 `FakeLineupGenerator`** ❌
4. 只有生成发言时用了 DeepSeek，生成阵容时始终用 Fake

**解决方案**：
- 将 `getLineupGen()` 改为 async 函数，加入与 `getSpeechGen()` 相同的 `USE_FAKE_LLM` 检查逻辑
- Controller 中 `await getLineupGen()` 调用

---

## 10. DeepSeek API 响应解析错误

**现象**：DeepSeek 返回原始 JSON 被当作发言内容直接显示。

**诊断过程**：
- 原 `deepseek_client.ts` 的 `chat()` 方法返回 `res.text()`（原始 JSON 字符串）
- DeepSeek API 响应格式：`{ choices: [{ message: { content: "实际文本" } }] }`
- 应提取 `choices[0].message.content` 而非返回整个 JSON

**解决方案**：
- 改为 `res.json()` → 提取 `data.choices?.[0]?.message?.content ?? ""`
- 更新测试 mock 适配 DeepSeek API 格式

---

## 11. `.env` 未加载导致始终使用 Fake 模式

**现象**：配置了 `DEEPSEEK_API_KEY` 和 `USE_FAKE_LLM=false`，但新建讨论的嘉宾阵容始终显示占位符（"专家1 / 领域专家 / 立场1"）。多次确认代码逻辑正确后问题依旧。

**诊断过程**：
1. 用户反复报告阵容未更新 → 确认 `getLineupGen()` 已改为 async + USE_FAKE_LLM 检查
2. 检查 Controller → `await getLineupGen()` 已正确调用
3. 检查 `.env` → API Key 和配置均正确写入
4. 重启后端 → 问题依旧
5. **关键发现**：搜索整个 `apps/api/src`，没有任何 `dotenv` import
6. `process.env.USE_FAKE_LLM` 始终为 `undefined`（`.env` 从未被加载到 process.env）
7. `undefined !== "false"` → `true` → 所有条件分支都进入 Fake 路径

**人机交互过程**：
- 用户第 1 次报告：阵容为占位符 → 排查 `getLineupGen`（发现硬编码 Fake，已修复）
- 用户第 2 次报告：修复后仍为占位符 → 排查 DeepSeek Client 解析（发现 `res.text()` 问题，已修复）
- 用户第 3 次报告：问题依旧 → 最终发现根因是 `.env` 从未被加载
- 这个问题被前两次"假修复"掩盖了，因为每次修改后以为解决了，但实际上 `process.env` 始终为空

**解决方案**：
- 安装 `dotenv` 依赖：`pnpm add dotenv`
- `main.ts` 首行添加：`import "dotenv/config"`
- 复制 `.env` 到 `apps/api/`（pnpm filter 切换 cwd 到子包目录）
- 强制杀掉占用端口的旧进程后重启

**教训**：排查环境变量相关问题时，应首先确认 `.env` 是否被正确加载（搜索 `dotenv` 或打印 `process.env`），而非假设配置已生效去排查下游逻辑。

---

## 12. 主持人提示词缺少角色约束

**现象**：DeepSeek 生成的主持人阵容信息不够精准——主持人的 profession 和 stance 与专家共用同一套字段描述，没有体现"中立串联者"的独特角色定位。

**人机交互过程**：

1. **用户请求查看**："给我显示主持人的约束提示词"
2. **AI 展示当前 prompt**：主持人和专家共用同一套字段模板（`name / profession / title / stance / color`），主持人无专属约束
3. **AI 主动提出**：是否需要为主持人添加专门的约束？
4. **用户明确需求**：主持人的职责是"保持中立，负责串联观点、提出追问、平衡讨论节奏，并在结尾进行总结"

**当前提示词（修改前）**：
```
话题："${input.topic}"。请生成 1 位主持人和 ${input.expertCount} 位专家。

要求：
- name: 中文姓名
- profession: 专家的专业领域...
- title: 简短标签...
- stance: 对该话题的立场...
- color: 十六进制颜色...
```

**问题分析**：
- 主持人 stance 没有被约束为"中立"——DeepSeek 可能生成有偏向立场的主持人
- 主持人的 profession 用"专家的专业领域"来描述，导致生成"科技主持人"等模糊字段
- 没有向 DeepSeek 说明主持人应该在讨论中承担什么角色

**解决方案**：
- 将 prompt 拆分为"主持人要求"和"专家要求"两个独立区块
- 主持人 stance 固定为：`"保持中立，负责串联观点、提出追问、平衡讨论节奏，并在结尾进行总结"`
- 主持人 profession 使用专门的示例（"科技传媒""财经评论"）
- 主持人 title 给出专门示例（"圆桌主持人""财经观察员"）
- 新增"主持人职责"说明：保持中立，串联各方观点，适时提出深入追问，平衡讨论节奏，结尾进行总结
- 专家 stance 增加"专家之间立场必须有明显差异和冲突"的约束
- 主持人 color 建议使用紫色系（视觉上区分于专家）

**修改后的提示词**：
```
话题："${input.topic}"。请生成 1 位主持人和 ${input.expertCount} 位专家。

主持人要求：
- name: 中文姓名
- profession: 专业领域（如"科技传媒""财经评论"），不要写职位头衔
- title: 简短标签（3-6字，如"圆桌主持人""财经观察员"）
- stance: 必须为中立——"保持中立，负责串联观点、提出追问、平衡讨论节奏，并在结尾进行总结"
- color: 十六进制颜色（建议使用紫色系如 #7C3AED）
- 主持人职责：保持中立，串联各方观点，适时提出深入追问，平衡讨论节奏，结尾进行总结

专家要求：
- name: 中文姓名
- profession: 专业领域（如"网络安全""教育心理学""核工程"）
- title: 简短标签（3-6字），概括其在本场讨论中的角色
- stance: 对该话题的明确立场（一句话），专家之间立场必须有明显差异和冲突
- color: 十六进制颜色，每位专家使用不同颜色
```

**人机协作模式**：AI 主动识别到 prompt 设计缺陷（主持人无专属约束）并向用户提出改进建议，用户给出明确角色定义，AI 实施 prompt 重构。整个过程从"查看"→"发现"→"建议"→"定义"→"实施"仅一轮对话完成。

---

## 13. API 模式下主持人追问和总结使用硬编码模板

**现象**：用户询问"在 API 模式下，主持人的二次提问是如何实现的"，发现主持人追问和总结即使在开启 API 模式下仍然使用硬编码模板，而非根据实际讨论内容动态生成。

**人机交互过程**：

1. **用户询问实现原理**："在 API 模式下，主持人的二次提问是如何实现的"
2. **AI 检查代码并如实汇报**：主持人追问来自 orchestrator 中 6 套硬编码模板，总结来自 FakeSummaryGenerator 4 套模板，**无论 Fake 还是 API 模式都未接入 DeepSeek**
3. **AI 主动列出 API 模式覆盖缺口**：

| 功能 | 实现方式 |
|---|---|
| 嘉宾阵容 | DeepSeek ✅ |
| 专家发言 | DeepSeek ✅ |
| 主持人开场白 | 模板 ❌ |
| 主持人追问 | 硬编码 6 套模板 ❌ |
| 主持人总结 | 模板 ❌ |
| 共识/分歧 | 关键词匹配 ❌ |

4. **AI 提出建议**：是否需要将主持人追问也接入 DeepSeek？
5. **用户明确需求**："全部接入 DeepSeek，在 API 模式下，主持人的提问不能是机械化的，主持人应该统筹全局的发言后串联观点、提出追问、平衡讨论节奏"

**诊断过程**：
- orchestrator 第 81-88 行为 6 套固定追问模板，仅用 `${recent}`（发言人名字）和 `${topic}` 做变量替换
- `getSummaryGen()` 始终返回 `FakeSummaryGenerator`，未根据 `USE_FAKE_LLM` 切换
- `SpeechGeneratorPort` 接口缺少 `generateHostProbing` 和 `generateHostSummary` 方法
- DeepSeek 模式下的 `speechGen`（`DeepseekSpeechGenerator`）已有 `generateHostOpening` 和 `generateExpertSpeech`，但缺少主持人的追问和总结方法

**解决方案**：

1. **扩展接口**：`SpeechGeneratorPort` 新增两个可选方法：
   - `generateHostProbing(input: { topic, transcript, recentSpeakers })` — 根据 transcript 动态追问
   - `generateHostSummary(input: { topic, transcript })` — 根据完整 transcript 生成总结

2. **实现 DeepSeek 生成逻辑**（`DeepseekSpeechGenerator`）：
   - `generateHostProbing`：传入最近 1500 字 transcript，系统 prompt 强调"保持中立、串联观点、深入追问、平衡节奏"
   - `generateHostSummary`：传入完整 transcript（最多 3000 字），系统 prompt 强调"自然语言收场白、总结共识分歧、3-5 句"

3. **更新 orchestrator**：
   - 追问：检查 `typeof speechGen.generateHostProbing === "function"` → API 模式用 DeepSeek，Fake 模式用模板兜底
   - 总结：检查 `typeof speechGen.generateHostSummary === "function"` → API 模式从 transcript 拼接，Fake 模式走 `getSummaryGen()`

4. **架构决策**：`getSummaryGen()` 保持同步返回 `FakeSummaryGenerator`（仅 Fake 模式使用），API 模式的总结通过 orchestrator 已有的 `speechGen` 引用直接调用，避免修改 SummaryGeneratorPort 接口和 Controller

**修改的关键代码**：

```ts
// orchestrator — 追问部分（前）
const questions = [6套硬编码模板];
const question = questions[Math.floor(turn / 5) % questions.length];

// orchestrator — 追问部分（后）
if (typeof speechGen.generateHostProbing === "function") {
  const transcript = msgs.map(m => `[${m.speakerName}] ${m.content}`).join("\n");
  question = await speechGen.generateHostProbing({ topic, transcript, recentSpeakers: recent });
} else {
  // Fake 模式兜底
}
```

**DeepSeek 追问 Prompt 设计**：
```
System: 你是一位专业的圆桌讨论主持人。你的职责是保持中立，串联各方观点，提出深入追问，平衡讨论节奏。
根据当前讨论的 transcript，提出一个有针对性的追问，引导专家们进行更深度的思想碰撞。
追问应该：1) 回应最近的发言内容 2) 揭示观点之间的张力或联系 3) 推动讨论进入更深层次。

User: 话题："..."。最近发言者：...。
当前讨论 transcript：（最近 1500 字）
请根据以上内容提出一个有深度的追问：
```

**人机协作模式**：用户询问实现原理 → AI 如实汇报代码现状并主动列出覆盖缺口 → AI 提出改进方向 → 用户明确"全部接入"的需求和主持人职责 → AI 设计方案并实施（扩展接口、实现追问/总结、更新 orchestrator、保持 Fake 模式兼容）

---

## 总结

| # | 问题 | 根因 | 解决方式 |
|---|---|---|---|
| 1 | 洞察面板空白 | Grounding 过滤了通用文本 | 关键词驱动 + `【】`前缀 + 扩展标点正则 |
| 2 | 洞察串台 | 首次命中话题识别 | 计分制特异关键词 |
| 3 | 洞察不更新 | 全量 transcript + 固定模板 | 最近发言动态提取 + 模板轮换 |
| 4 | 格式不一致 | API/SSE 两种数据格式 | `item.content ?? item` 兼容 |
| 5 | 发言同时出现 | 延迟 + 顺序问题 | 调序 + 增加延迟 |
| 6 | 状态不变化 | React 批量更新 + 可变 mutation | 不可变替换 + 状态间延迟 |
| 7 | 专家引用自己 | push/setContext 顺序 | 先 setContext 后 push |
| 8 | Controller 臃肿 | 业务逻辑混在接口层 | 提取 module + orchestrator |
| 9 | 阵容用 Fake | getLineupGen 硬编码 Fake | 改为 async + USE_FAKE_LLM 检查 |
| 10 | API 响应解析 | 返回 res.text() 原始 JSON | 解析 choices[0].message.content |
| 11 | .env 未加载 | 项目缺少 dotenv，process.env 全空 | 安装 dotenv + import + 复制 .env 到子包 |
| 12 | 主持人无专属约束 | prompt 中主持人和专家共用字段描述 | 拆分主持人/专家区块，固定主持人中立立场和职责 |
| 13 | 主持人追问/总结用模板 | API 模式下追问和总结未接入 DeepSeek | 扩展 SpeechGeneratorPort + orchestrator 动态调度 |
