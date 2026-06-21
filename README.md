# AI Panel Studio — AI 圆桌讨论演播厅

> 一个本地运行的 AI 多角色圆桌讨论 Web App MVP

用户输入讨论话题和专家人数 → 后端调用 AI 模型生成主持人与专家阵容 → 前端展示嘉宾卡片 → 确认后进入演播厅 → AI 自动推进多轮讨论 → 实时展示 transcript、专家状态、共识与分歧 → 主持人总结结束。

---

## V1 功能范围

### ✅ 已实现

- **首页讨论列表**：展示所有进行中的讨论，支持加入观察和发起新讨论
- **新建讨论**：输入话题 + 专家人数（默认 4 人，V1 范围 2-6 人）
- **嘉宾阵容生成**：调用 Deepseek V4 Pro 生成 1 位主持人 + N 位专家（姓名、职业、Title、立场、颜色）
- **阵容确认页**：以卡片形式展示嘉宾，不显示原始 JSON
- **演播厅实时讨论**：
  - 主持人开场 → 专家多轮发言 → 主持人追问 → 过渡性总结
  - 18 轮智能发言（非机械轮流，同一专家不连续 3 次）
  - 专家状态实时更新（idle → preparing → speaking → idle）
  - Transcript 实时追加
- **实时共识与分歧**：每 3 轮从 transcript 提炼共识和分歧
- **讨论结束**：支持自动结束和手动结束，主持人自然语言总结
- **SQLite 持久化**：discussions、participants、messages、insights、events 五张核心表
- **SSE 实时推送**：按 discussionId 隔离的事件流
- **5 个预设讨论话题**：AI 取代程序员、远程办公、自动驾驶、社交媒体、核能
- **API Key 安全**：仅在后端环境变量读取，不进入前端
- **中文 UI + 响应式布局**：三栏布局，各区域独立滚动

### ❌ V1 不做

账号系统、权限系统、私有讨论、音视频直播、WebRTC、多模型路由、插件市场、重新生成阵容、手动编辑专家、Insight 历史版本化、微服务拆分、消息队列。

---

## 技术栈

| 层级 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite |
| 后端 | Express + TypeScript (Clean Architecture / DDD) |
| 数据库 | SQLite (better-sqlite3) |
| 实时推送 | SSE (Server-Sent Events) |
| AI 模型 | Deepseek V4 Pro |
| 测试 | Vitest + Supertest |
| 包管理 | pnpm monorepo |
| Schema 校验 | Zod |

---

## 本地启动

### 环境要求

- Node.js >= 18
- pnpm >= 8

### 1. 克隆与安装

```bash
git clone <repo-url>
cd "AI Panel Studio"
pnpm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# Deepseek API Key（使用真实模型时必填）
DEEPSEEK_API_KEY=sk-your-api-key

# 开发模式使用 Fake LLM（无需 API Key）
USE_FAKE_LLM=true

# 服务端口
API_PORT=3000
WEB_PORT=5173

# 数据库路径
DATABASE_PATH=../../data/app.db
```

### 3. 初始化数据库

首次运行后端会自动创建 SQLite 数据库并插入 5 个预设讨论话题。

### 4. 启动开发服务

```bash
# 终端 1：启动后端（端口 3000）
pnpm dev:api

# 终端 2：启动前端（端口 5173）
pnpm dev:web
```

### 5. 打开浏览器

访问 `http://localhost:5173`

---

## 测试命令

```bash
# 运行全部测试
pnpm test

# 单元测试
pnpm test:unit

# 集成测试
pnpm test:integration

# 安全扫描
pnpm test:security

# 类型检查
pnpm typecheck

# 完整质量门禁
pnpm quality
```

当前测试状态：**254 个测试全部通过**（33 个测试文件），覆盖 unit / integration / contract / security。

---

## 目录结构

```
AI Panel Studio/
├── apps/
│   ├── web/                          # 前端 React 应用
│   │   └── src/
│   │       ├── api/                  # HTTP 客户端
│   │       ├── components/           # UI 组件
│   │       ├── hooks/                # 自定义 Hooks
│   │       ├── pages/                # 页面组件
│   │       ├── state/                # 状态管理
│   │       └── styles/               # 样式文件
│   │
│   └── api/                          # 后端 Express 应用
│       ├── scripts/
│       │   └── security-scan.mjs     # API Key 安全扫描
│       ├── src/
│       │   ├── domain/discussion/    # 领域层
│       │   │   ├── entities/         # 实体
│       │   │   ├── value_objects/    # 值对象
│       │   │   ├── services/         # 领域服务
│       │   │   └── errors/           # 领域异常
│       │   ├── application/discussion/
│       │   │   ├── use_cases/        # 用例
│       │   │   ├── ports/            # 端口接口
│       │   │   ├── orchestrator/      # 讨论编排器
│       │   │   └── dto/
│       │   ├── infrastructure/
│       │   │   ├── persistence/sqlite/ # SQLite 仓储
│       │   │   ├── llm/deepseek/     # Deepseek 适配器
│       │   │   ├── events/sse/       # SSE 连接管理
│       │   │   ├── clock/            # 系统时钟
│       │   │   ├── id/               # UUID 生成
│       │   │   ├── config/           # 配置
│       │   │   └── composition/      # DI 模块
│       │   ├── interfaces/
│       │   │   ├── http/             # 路由/控制器/中间件
│       │   │   └── sse/              # SSE 端点
│       │   └── main.ts               # 应用入口
│       └── tests/
│           ├── unit/
│           ├── integration/
│           ├── contract/
│           └── fakes/
│
├── packages/shared/                  # 共享类型与 Schema
│   └── src/
│       ├── constants.ts
│       ├── types.ts
│       └── schemas.ts
│
├── docs/                             # 开发文档
│   ├── SPEC.md                       # 功能规格
│   ├── DOMAIN_MODEL.md               # 领域模型
│   ├── TEST_PLAN.md                  # 测试计划
│   ├── IMPLEMENTATION_PLAN.md        # 实现计划
│   └── 项目功能实现分析.md             # 功能实现分析
│
├── data/                             # SQLite 数据库
├── .env.example                      # 环境变量模板
├── AGENTS.md                         # AI 编码规范
└── package.json
```

---

## 架构说明

本项目遵循 **Clean Architecture + DDD（Domain-Driven Design）**：

```
Interfaces (HTTP/SSE)
    ↓ 调用
Application (Use Cases / Orchestrator)
    ↓ 依赖 Port 接口
Domain (Entities / Value Objects / Services)
    ↑ 实现 Port
Infrastructure (SQLite / Deepseek / SSE / Clock)
```

### 分层规则

- ✅ interfaces → application → domain
- ✅ infrastructure → application ports
- ❌ domain → infrastructure（不依赖框架和外部服务）
- ❌ application → infrastructure 具体实现

### Port/Adapter 模式

所有外部依赖通过 Port（接口）隔离：

| Port | 生产实现 | 测试 Fake |
|---|---|---|
| LineupGeneratorPort | DeepseekLineupGenerator | FakeLineupGenerator |
| SpeechGeneratorPort | DeepseekSpeechGenerator | FakeSpeechGenerator |
| InsightExtractorPort | DeepseekInsightExtractor | FakeInsightExtractor |
| SummaryGeneratorPort | DeepseekSummaryGenerator | FakeSummaryGenerator |
| EventPublisherPort | SseEventPublisher | FakeEventPublisher |
| ClockPort | SystemClock | FixedClock |
| IdGeneratorPort | UuidIdGenerator | DeterministicIdGenerator |

---

## 开发方法论

本项目实践 **SDD + DDD + TDD**：

- **SDD**：先定义 SPEC → DOMAIN_MODEL → TEST_PLAN → IMPLEMENTATION_PLAN
- **DDD**：先设计演播厅 UI 和交互，再实现功能
- **TDD**：每个 Task 遵循 Red → Green → Refactor → Commit

74 个 Git 提交，每个对应独立功能增量。

---

## 安全说明

- 🔒 API Key 仅在后端 `.env` 读取，前端不含 `DEEPSEEK_API_KEY`
- 🔒 `.env` 已加入 `.gitignore`，不会被提交
- 🔒 `.env.example` 仅含占位符
- 🔒 LLM 原始错误不直接暴露给用户
- 🔒 运行 `pnpm test:security` 进行安全扫描

---

## API 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/discussions` | 获取讨论列表 |
| POST | `/api/discussions` | 创建讨论并生成嘉宾阵容 |
| GET | `/api/discussions/:id` | 获取讨论详情 |
| POST | `/api/discussions/:id/start` | 确认阵容并开始讨论 |
| GET | `/api/discussions/:id/events` | SSE 实时事件流 |
| GET | `/api/discussions/:id/messages` | 获取 transcript |
| GET | `/api/discussions/:id/insights` | 获取实时共识与分歧 |
| POST | `/api/discussions/:id/end` | 手动结束讨论 |

### 状态码

| 场景 | 状态码 |
|---|---|
| 创建成功 | 201 |
| 查询成功 | 200 |
| 输入不合法 | 400 |
| discussion 不存在 | 404 |
| participants 不完整 | 409 |
| LLM Schema 失败 | 422 |
| 模型调用失败 | 502 |
| 服务端异常 | 500 |

---

## SSE 事件类型

| 事件 | 说明 |
|---|---|
| `discussion_started` | 讨论开始 |
| `agent_status_update` | 专家状态更新 |
| `message_created` | 新发言追加 |
| `insights_updated` | 共识与分歧更新 |
| `discussion_summary` | 主持人总结 |
| `discussion_ended` | 讨论结束 |
| `error` | 错误事件 |

---

## 已知限制

1. **Fake LLM 模式**：默认使用预设脚本模拟发言，需 `USE_FAKE_LLM=false` + API Key 切换真实模型
2. **单数据库文件**：SQLite 不适合高并发生产
3. **无账号系统**：V1 所有讨论公开可见
4. **前端无路由**：单页应用，页面切换通过状态管理
5. **发言轮数固定**：硬编码 18 轮专家发言
6. **专家人数限制**：V1 范围 2-6 人
7. **无浏览器 E2E**：使用 Supertest 模拟，未接入 Playwright

---

## License

Private — AI Panel Studio MVP
