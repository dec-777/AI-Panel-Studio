# 🎙️ AI Panel Studio — AI 圆桌讨论演播厅

本地运行的 AI 多角色圆桌讨论 Web App MVP。用户输入话题和专家人数，系统自动生成主持人与专家阵容，由后端 Orchestrator 推进一场多角色、多立场的实时讨论。

## V1 功能范围

- ✅ 首页展示正在进行的讨论列表
- ✅ 创建新讨论（输入话题 + 选择专家人数 2-6，默认 4）
- ✅ 调用 Deepseek V4 Pro 生成 1 位主持人 + N 位专家
- ✅ 嘉宾阵容确认页（卡片展示，不展示 JSON 原文）
- ✅ 演播厅实时讨论：主持人开场 → 专家动态发言 → 实时更新
- ✅ 实时共识与分歧提炼（基于 transcript）
- ✅ 主持人自然语言总结
- ✅ 手动结束讨论
- ✅ 多讨论数据与事件流完全隔离
- ✅ SQLite 持久化
- ✅ SSE 实时推送
- ✅ API Key 仅后端保存

## 暂不实现（V1 范围外）

- 账号系统 / 权限系统
- 真实音视频直播
- 多模型路由
- 重新生成阵容（FR-012）
- Insight 历史版本化
- 移动端专项适配

## 技术栈

| 层级 | 技术 |
|------|------|
| 语言 | TypeScript（全栈） |
| 包管理 | pnpm workspace monorepo |
| 前端 | React 18 + Vite |
| 后端 | Node.js + Express |
| 数据库 | SQLite（better-sqlite3） |
| 实时通信 | SSE（Server-Sent Events） |
| LLM | Deepseek V4 Pro |
| 测试 | Vitest + Supertest |
| Schema | Zod |

## 项目结构

```
ai-panel-studio/
├── apps/
│   ├── web/               # React 前端
│   │   └── src/
│   │       ├── pages/      # DiscussionList, CreateDiscussionForm, LineupPreview, StudioPage
│   │       ├── components/ # ParticipantStatusPanel, TranscriptPanel, InsightPanel, etc.
│   │       ├── hooks/      # useDiscussionEvents (SSE)
│   │       ├── state/      # studioReducer
│   │       └── api/        # discussionApi (fetch wrapper)
│   └── api/                # Express 后端
│       └── src/
│           ├── domain/     # 实体、值对象、领域服务、仓储接口
│           ├── application/# Use Cases、Ports、Orchestrator
│           ├── infrastructure/ # SQLite、Deepseek、SSE、Config
│           └── interfaces/ # HTTP routes、controllers、presenters
├── packages/
│   └── shared/             # Zod Schemas、共享类型、常量枚举
├── docs/                   # SPEC、DOMAIN_MODEL、TEST_PLAN、IMPLEMENTATION_PLAN
├── data/                   # SQLite 数据库文件（app.db）
└── .env.example            # 环境变量模板
```

## 快速开始

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY（可选，默认使用 Fake LLM）

# 启动后端（http://localhost:3000）
pnpm dev:api

# 启动前端（http://localhost:5173）
pnpm dev:web
```

## 测试

```bash
# 一键质量门禁（typecheck + unit + integration + security）
pnpm quality

# 单独运行
pnpm typecheck          # TypeScript 类型检查
pnpm test:unit          # 单元测试 + 契约测试（226 tests）
pnpm test:integration   # 集成测试（28 tests）
pnpm test:security      # API Key 安全扫描
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DEEPSEEK_API_KEY` | Deepseek API 密钥 | 无（使用 Fake LLM） |
| `USE_FAKE_LLM` | 是否使用 Fake LLM | true |
| `API_PORT` | 后端端口 | 3000 |
| `WEB_PORT` | 前端端口 | 5173 |

## 架构原则

本项目采用 **SDD（规格驱动）+ DDD（领域驱动设计）+ TDD（测试驱动开发）**：

- **Domain 层**：纯业务规则，零外部依赖（不依赖 SQLite、Deepseek SDK、SSE、Express）
- **Application 层**：Use Case 编排，通过 Port 接口隔离基础设施
- **Infrastructure 层**：Port 接口的真实实现（SQLite、Deepseek HTTP、SSE）
- **Interfaces 层**：HTTP 路由和 Controller（不写业务规则）
- **前端**：仅负责展示和用户交互，不决定发言调度

## 安全说明

- API Key 仅在后端 `.env` 读取，前端不可访问
- 前端仅请求本地后端 API（`http://localhost:3000/api`）
- `.env` 已加入 `.gitignore`
- 安全扫描命令：`pnpm test:security`

## 开发方法

- 每次只执行一个 Task，遵循 Red → Green → Refactor
- 测试中使用 Fake LLM + InMemory Repositories，不调用真实 Deepseek
- 所有业务规则必须先写测试，再写实现
- Git 提交按 Task 独立提交

## 验收清单

✅ 226 unit tests + 28 integration tests + 4 security checks = **254 tests all pass**
