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
