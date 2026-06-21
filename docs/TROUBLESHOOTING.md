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
