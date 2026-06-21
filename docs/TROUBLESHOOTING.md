# 故障排查记录

## 1. pnpm dev:api 启动报错 — main.ts 缺失

### 报错时间

2026-06-21

### 报错信息

```
$ pnpm dev:api
$ pnpm --filter @ai-panel/api dev
$ tsx watch src/main.ts

Error [ERR_MODULE_NOT_FOUND]: Cannot find module
'E:\du\AI\ai_coding\claude\AI Panel Studio\apps\api\src\main.ts'
```

### 原因

Task 24（HTTP API 接口层）创建了 routes、controller、presenter，但遗漏了 Express 入口文件 `main.ts`，导致 `tsx` 找不到启动模块。

### 修复

在 `apps/api/src/main.ts` 创建 Express 应用入口：

```ts
import express from "express";
import cors from "cors";
import { createDiscussionRoutes } from "./interfaces/http/routes/discussion_routes.js";

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api", createDiscussionRoutes());

app.listen(PORT, () => {
  console.log(`🎙️  AI Panel Studio API running at http://localhost:${PORT}`);
});
```

### 修复 Commit

```
fix(api): add missing main.ts entry point
```

---

## 2. EADDRINUSE 端口占用

### 报错信息

```
Error: listen EADDRINUSE: address already in use :::3000
```

### 原因

上一个 `tsx watch` 进程未完全退出，端口 3000 仍被占用。

### 修复

```powershell
# 查找占用进程
netstat -ano | findstr :3000

# 杀掉占用进程（替换 PID）
Stop-Process -Id <PID> -Force
```

---

## 3. 前端点击"生成嘉宾阵容"报 Failed to fetch

### 报错信息

```
Failed to fetch
```

### 原因

前端 `apps/web/src/api/discussionApi.ts` 中硬编码了后端地址：

```ts
const BASE = "http://localhost:3000/api";
```

前端运行在 `http://localhost:5173`，向后端 `http://localhost:3000` 发请求属于**跨域请求**。以下任一情况都会导致 `Failed to fetch`：

| 原因 | 说明 |
|------|------|
| **后端未启动** | `pnpm dev:api` 没有运行，端口 3000 无服务监听 |
| **端口不一致** | 后端启动了但不在 3000 端口（检查 `.env` 中 `API_PORT`） |
| **CORS 未生效** | 虽然 `main.ts` 中已配置 `app.use(cors())`，但若后端重启后未生效需检查 |

### 修复

1. **确保后端已启动**：新开终端运行 `pnpm dev:api`，确认输出 `🎙️ AI Panel Studio API running at http://localhost:3000`
2. **确保前端也已启动**：新开终端运行 `pnpm dev:web`
3. **验证后端可用**：浏览器直接访问 `http://localhost:3000/api/discussions`，应返回 JSON（空列表 `{"items":[],"total":0}` 即为正常）

### 根本原理

```
浏览器 localhost:5173 ──fetch──> localhost:3000/api/discussions
                    ↑ 跨域请求
                    
需要后端配置 CORS 允许前端域名 → main.ts 中 app.use(cors()) 已处理
但如果后端没启动，fetch 无法连接 → Failed to fetch
```

---

## 4. 进入演播厅后无实时发言，讨论不推进

### 现象

阵容确认后进入演播厅，页面停留在初始状态，没有主持人开场，没有专家发言。

### 原因

**Orchestrator 循环未实现。** 当前系统中：

| 组件 | 状态 | 说明 |
|------|:--:|------|
| `RunDiscussionTurnUseCase.executeOpening()` | ✅ 已实现 | 生成主持人开场发言 |
| `RunDiscussionTurnUseCase.executeExpertTurn()` | ✅ 已实现 | 生成专家发言 |
| `FakeOrchestratorRunner` | ⚠️ 仅记录状态 | 不会自动调用 turn |
| 真实 Orchestrator 循环 | ❌ 未实现 | 无人调用 executeOpening/executeExpertTurn |

`StartDiscussionUseCase` 启动讨论后调用了 `orchestratorRunner.start(discussionId)`，但 `FakeOrchestratorRunner` 只是设置了一个 running 标记，**不会自动循环推进讨论**。因此演播厅页面虽然能连接 SSE，但永远等不到 `message_created` 事件。

### 修复方向

需要在 `StartDiscussionUseCase` 启动讨论后，由 `OrchestratorRunnerPort` 的真实实现负责循环调用 turn：

```ts
// 伪代码：真实 OrchestratorRunner 应该做的事
async run(discussionId) {
  await executeOpening();     // 主持人开场
  while (!shouldEnd) {
    await executeExpertTurn(); // 专家发言
    await extractInsights();   // 提炼共识分歧
  }
  await generateSummary();     // 总结结束
}
```

或者在 Controller 中 `start` 之后手动触发一轮 opening（临时方案）。

---

## 5. 嘉宾阵容生成两次 / 重复创建

### 现象

点击"生成嘉宾阵容"后，偶尔出现两次讨论创建。

### 原因

可能原因（按概率排序）：

| # | 原因 | 说明 |
|:--|------|------|
| 1 | **React StrictMode 双重挂载** | `main.tsx` 中 `<React.StrictMode>` 在开发模式下会故意挂载→卸载→再挂载组件，导致某些 effect 执行两次 |
| 2 | **按钮未防重复点击** | `CreateDiscussionForm` 中 `loading` 状态控制 `disabled`，但异步操作期间用户可能快速双击 |
| 3 | **浏览器扩展 / 网络重试** | 部分浏览器会在请求失败时自动重试 |

### 修复建议

1. 在 `CreateDiscussionForm` 的 `handleSubmit` 中增加防抖锁：

```ts
const [submitting, setSubmitting] = useState(false);
async function handleSubmit(e) {
  e.preventDefault();
  if (submitting) return;          // 防止重复提交
  setSubmitting(true);
  // ... existing logic
}
```

2. 或移除 `React.StrictMode`（仅影响开发环境，生产环境无此问题）

---

## 6. 主持人开场白说了两次 /消息重复显示

### 现象

进入演播厅后，主持人开场白在 transcript 中出现两次。

### 原因

消息被双重写入 transcript：

1. `StudioPage` 初始化时通过 `fetchDiscussionDetail()` 获取已有 messages，逐一 `dispatch(message_created)` 写入
2. 同时 SSE 连接接收 `message_created` 事件，又写入一次同一消息

两条路径的 message 具有相同 `id`，但 `studioReducer` 没有去重逻辑。

### 修复

在 `studioReducer.ts` 的 `message_created` 处理中增加去重：

```ts
case "message_created": {
  const msg = event.payload?.message ?? event.payload;
  if (state.messages.some((m: any) => m.id === msg.id)) return state; // 去重
  return { ...state, messages: [...state.messages, msg] };
}
```

---

## 7. 点击"加入观察"报"启动讨论失败"

### 报错时间

2026-06-21

### 报错信息

前端显示：`启动讨论失败`

后端直接调用 API 返回：
```json
{"error":"discussion.start is not a function"}
```

### 原因

`apps/api/scripts/seed.ts` 中的 `preloadIntoMemory()` 使用普通 JavaScript 对象向 InMemory 仓库保存预设讨论：

```ts
// ❌ 普通对象 — 没有 .start() 方法
discRepo.save({ id: disc.id, topic: disc.topic, status: "preparing", ... });
```

`StartDiscussionUseCase` 取出对象后调用 `discussion.start(this.clock)` 时报错。只有 `DiscussionSession` 实体实例才有 `.start()`、`.incrementMessageCount()` 等方法。

### 数据流

```
seed.ts (普通对象) → InMemoryRepo.save() → UseCase.findById()
  → discussion.start(clock) ❌ TypeError: discussion.start is not a function
```

### 修复

改用领域实体工厂方法创建，并且 `main.ts` 需 `await` 等待异步加载完成后才启动服务器：

```ts
// ✅ 实体实例 — 含 .start() / .markPreparing() 等方法
const ds = DiscussionSession.create({ topic, expertCount, clock, idGen: { next: () => disc.id } });
const host = Participant.createHost({ discussionId: disc.id, ...disc.host, sortOrder: 0, clock, idGen: ... });
```

### 修复 Commit

```
fix: create proper DiscussionSession entities for seed data
```

### 影响范围

仅影响预设讨论（seed-001 ~ seed-005）。用户通过表单新建的讨论始终创建实体实例，不受影响。

---

## 8. 主持人和第二个专家同时发言

### 报错时间

2026-06-21

### 现象

进入演播厅后，主持人开场白和第一位专家的发言几乎同时出现，没有间隔。

### 原因

Controller `start()` 中的时序：

```
主持人开场 → （无延迟）→ 专家1 → 1s延迟 → 专家2 → ...
```

`setTimeout` 放在每轮循环的**末尾**，导致第一轮没有前置延迟。主持人开场和专家1之间缺少间隔。

### 修复

将延迟移到每轮循环的**开头**：

```ts
// 修复前 — 延迟在末尾
for (let turn = 0; turn < 5; turn++) {
  const result = await expertUC.executeExpertTurn(discussionId);
  sseManager.publish(...);
  await new Promise(r => setTimeout(r, 1000));  // ❌ 末尾延迟
}

// 修复后 — 延迟在开头
for (let turn = 0; turn < 5; turn++) {
  await new Promise(r => setTimeout(r, 1000));  // ✅ 前置延迟
  const result = await expertUC.executeExpertTurn(discussionId);
  sseManager.publish(...);
}
```

### 最终时序

```
点击加入观察 → 1s → 主持人开场 → 1s → 专家1 → 1s → 专家2 → ...

---

## 9. 嘉宾状态不实时更新（始终显示"待机"）

### 报错时间

2026-06-21

### 现象

专家发言时，左侧嘉宾状态小窗始终显示"待机"，不会变为"准备中"或"发言中"。

### 原因

**两层问题：**

**① 后端 SSE 推送缺失**：Controller `start()` 中的 `executeExpertTurn()` 内部通过 `FakeEventPublisher` 发布 `agent_status_update`，但 `FakeEventPublisher` 只存数组，不推 SSE。Controller 只手动推送了 `message_created`，没有推送 `agent_status_update`。

**② 前端状态变异**：`StudioPage` 用 `state.participants.push(p)` 直接变异 reducer 状态数组，React 无法检测变化。后续 SSE 事件通过 `dispatch` → reducer 创建新 state 时，`state.participants.map()` 正确更新了对象，但因为 React 未感知到 participants 数组本身的引用变化，组件不重渲染。

### 数据流

```
executeExpertTurn()
  → _publishEvent("agent_status_update") → FakeEventPublisher.publish() → 仅存数组 ❌
  → 不经过 sseManager.publish() → SSE 客户端收不到状态事件
```

```
StudioPage 初始加载
  → state.participants.push(p) → 变异原数组 ❌
  → React 不触发重渲染
  → SSE agent_status_update → reducer map → 新对象 → 但组件已陈旧
```

### 修复

**① 后端**：Controller 循环中手动通过 `sseManager.publish()` 推送 `agent_status_update`：

```ts
// 发言前：准备中
sseManager.publish(discussionId, { type: "agent_status_update", 
  payload: { participantId: candidateId, status: "preparing" } });
// 发言后：恢复待机  
sseManager.publish(discussionId, { type: "agent_status_update",
  payload: { participantId: candidateId, status: "idle" } });
```

**② 前端**：改用 `dispatch` 不可变方式加载参与者：

```ts
// 修复前 — 直接变异
state.participants.push(p);

// 修复后 — 不可变 dispatch
dispatch({ type: "participants_loaded", payload: data.participants || [] });

// reducer
case "participants_loaded":
  return { ...state, participants: [...existing, ...filteredNew] };
```

### 调试过程（人机交互）

**第一轮**：添加 `console.log` 到 `useDiscussionEvents` hook：
```
[SSE] agent_status_update {participantId: 'seed-001-exp-1', status: 'preparing', ...}
[SSE] agent_status_update {participantId: 'seed-001-exp-1', status: 'idle'}
```
→ 确认 SSE 事件**已到达前端**，排除网络/服务端问题。

**第二轮**：添加 `[REDUCER]` 日志到 `studioReducer`：
```
[REDUCER] status_update {participantId: 'seed-001-exp-1', status: 'preparing', found: true, total: 5}
[REDUCER] status_update {participantId: 'seed-001-exp-1', status: 'idle', found: true, total: 5}
```
→ 确认 reducer **正常匹配参与者**并创建新 state。

**第三轮**：添加 `[PANEL]` 日志到 `ParticipantStatusPanel`：
```
[PANEL] render (5) [{…}, {…}, {…}, {…}, {…}]
```
→ 确认组件**正常重渲染**，但对象被浏览器折叠，看不到 status 具体值。

**第四轮**：展开日志显示实际 status：
```
[PANEL] seed-002-exp-1 → idle
[PANEL] seed-002-exp-1 → preparing    ← 更新成功！
[PANEL] seed-002-exp-1 → idle         ← 瞬间恢复
```
→ 真相大白：状态**确实在更新**，但 `preparing → idle` 在同一帧内完成（无延迟），人眼看不到"准备中"的瞬间。

### 根因总结

三层问题：

| 层 | 问题 | 修复 |
|:--|------|------|
| 后端 | `agent_status_update` 未通过 `sseManager` 推送 | Controller 手动调用 `sseManager.publish()` |
| 前端 | `state.participants.push()` 直接变异 reducer 状态 | 改用 `dispatch({ type: "participants_loaded" })` 不可变加载 |
| 交互 | `preparing → idle` 在同一帧完成，肉眼不可见 | 添加 `speaking` 状态 + 500ms/2s 延迟，形成可见的状态流转 |

### 修复 Commit

```
fix: push agent_status_update via SSE for real-time participant status
fix: use immutable dispatch for participant loading to fix real-time status updates
fix: add visible speaking status with delays between state transitions
```

### 关键教训

调试实时 UI 问题时，**不要在不确定的地方猜测**。正确的做法是逐层添加日志（网络层 → reducer → 组件），用数据说话，直到找到真正的瓶颈。本次从 SSE 连接 → reducer 匹配 → 组件重渲染 → 状态值确认，四步定位到根因是"交互可见性"而非"代码逻辑错误"。
