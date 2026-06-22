# AI Panel Studio — AI 圆桌讨论演播厅

一个本地运行的 AI 多角色圆桌讨论 Web App MVP。输入任意话题，系统自动召集一支"虚拟智库"进行深度碰撞——主持人负责开场、追问、串联和总结，多位专家基于不同立场展开辩论，讨论过程中持续提炼共识与分歧。

## 功能演示

```
用户输入话题 + 专家人数
       ↓
AI 生成 1 位主持人 + N 位专家（姓名、职业、Title、立场、专属颜色）
       ↓
用户确认嘉宾阵容
       ↓
进入演播厅 → AI 后台自动推进 18 轮专家讨论
       ↓
实时展示：专家状态、打字机发言、共识/分歧提炼、主持人总结
```

## 核心功能

| 功能 | 说明 |
|------|------|
| 讨论列表 | 5 条预设 DEMO + 用户创建，每 3 秒自动刷新，按状态和创建时间排序 |
| 嘉宾生成 | Fake 模式本地生成 / API 模式调用 DeepSeek 动态生成 |
| 演播厅 | 三栏布局：嘉宾状态 | 实时发言记录 | 共识与分歧 |
| 专家发言 | 18 轮智能调度（非机械轮流），1-2 句精炼观点 |
| 主持人 | 开场白、每 5 轮深度追问、过渡串联、最终总结 |
| 实时共识分歧 | 每 3 轮提炼一次，去重累积展示，退出再进入可恢复 |
| 打字机效果 | DeepSeek 风格逐字渐入，50ms/字 |
| SSE 实时推送 | Server-Sent Events，专家状态和发言实时更新 |
| SQLite 持久化 | 所有数据实时写入数据库，重启不丢失（用户讨论保留） |
| 编排器恢复 | 讨论意外中断后，重新进入自动恢复编排器 |

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 18 + TypeScript + Vite |
| 后端 | Express + TypeScript |
| 数据库 | SQLite (better-sqlite3) |
| 实时通信 | SSE (Server-Sent Events) |
| AI 模型 | DeepSeek API（支持 Fake 模式离线运行） |
| 包管理 | pnpm monorepo |
| 测试 | Vitest + Supertest |
| 校验 | Zod |

## 项目架构

```
apps/api/          # 后端 API（Express + SQLite + SSE）
  src/
    domain/         # DDD 领域实体、值对象、领域服务
    application/    # 应用层用例（创建讨论、启动编排器等）
    infrastructure/ # SQLite 仓库、SSE 管理器、LLM 适配器
    interfaces/     # HTTP 控制器、路由、中间件
  tests/
    unit/           # 228 个单元测试
    integration/    # 32 个集成测试（含多讨论隔离）
    contract/       # 契约测试
    fakes/          # Fake 实现（测试用）

apps/web/          # 前端（React + TypeScript）
  src/
    pages/          # 页面组件（列表、创建、阵容、演播厅）
    components/     # UI 组件（发言面板、状态面板、洞察面板等）
    api/            # HTTP 客户端 + SSE Hook
    state/          # Reducer 状态管理
    styles/         # 设计令牌

packages/shared/   # 共享类型、Schema、常量
docs/              # 项目文档（SPEC、领域模型、测试计划、实施计划等）
```

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/discussions` | 获取讨论列表 |
| POST | `/api/discussions` | 创建新讨论（含 AI 生成嘉宾阵容） |
| GET | `/api/discussions/:id` | 获取讨论详情（含嘉宾、发言、洞察） |
| POST | `/api/discussions/:id/start` | 启动/恢复讨论编排器 |
| GET | `/api/discussions/:id/messages` | 获取发言记录 |
| GET | `/api/discussions/:id/insights` | 获取共识与分歧 |
| POST | `/api/discussions/:id/end` | 手动结束讨论 |
| DELETE | `/api/discussions/:id` | 删除讨论及关联数据 |
| GET | `/api/discussions/:id/events` | SSE 事件流 |

## 快速开始

### 环境要求

- Node.js >= 18
- pnpm（`npm install -g pnpm`）

### 1. 克隆并安装

```bash
git clone https://github.com/dec-777/AI-Panel-Studio.git
cd AI-Panel-Studio
pnpm install
```

### 2. 配置环境变量

```bash
cp .env.example apps/api/.env
```

编辑 `apps/api/.env`：

```env
# DeepSeek API Key（可选：不填则使用 Fake 模式）
DEEPSEEK_API_KEY=

# 是否使用 Fake LLM（true=离线模拟，false=调用真实 API）
USE_FAKE_LLM=true

# 服务端口
API_PORT=3000
WEB_PORT=5173

# 数据库路径
DATABASE_PATH=../../data/app.db
```

**默认使用 Fake 模式**，无需 API Key 即可运行全部功能。要使用真实 AI 生成嘉宾和发言，设置 `USE_FAKE_LLM=false` 并填入 DeepSeek API Key。

### 3. 启动项目

```bash
# 启动 API 服务（端口 3000）
pnpm dev:api

# 启动前端（端口 5173）
pnpm dev:web
```

打开浏览器访问 `http://localhost:5173`。

### 4. 运行测试

```bash
pnpm test:unit          # 单元测试（228 个）
pnpm test:integration    # 集成测试（32 个）
pnpm typecheck           # TypeScript 类型检查
pnpm test:security       # API Key 安全检查
```

## DEMO 讨论

项目内置 5 条预设讨论，重启自动重置：

| ID | 话题 | 专家人数 |
|----|------|----------|
| seed-001 | AI 是否会取代初级程序员 | 4 |
| seed-002 | 远程办公是否应该成为常态 | 4 |
| seed-003 | 自动驾驶事故责任应由谁承担 | 5 |
| seed-004 | 社交媒体对青少年心理健康的影响 | 3 |
| seed-005 | 核能是人类未来能源的终极答案吗 | 4 |

每条 DEMO 有完整的 Fake 发言剧本（~18 条），点击"加入观察"即可进入演播厅观看。

## 安全

- API Key 仅在后端环境变量读取，前端构建产物中不含 Key
- `.env` 在 `.gitignore` 中，不会提交到仓库
- 运行 `pnpm test:security` 可自动扫描 Key 泄露

## 文档

| 文档 | 说明 |
|------|------|
| [SPEC.md](docs/SPEC.md) | 完整功能规格 |
| [DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md) | 领域模型与架构 |
| [TEST_PLAN.md](docs/TEST_PLAN.md) | 测试计划 |
| [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | 实施计划（34 个 Task） |
| [API.md](docs/API.md) | API 文档 |
| [ER_DIAGRAM.md](docs/ER_DIAGRAM.md) | 数据库 ER 图 |
| [PRD.md](docs/PRD.md) | 产品需求文档 |
| [DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md) | 开发工作流说明 |
| [PROMPT_LOG.md](docs/PROMPT_LOG.md) | 核心 Prompt 记录 |
