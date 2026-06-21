# AI Panel Studio

AI 圆桌讨论演播厅 — 本地运行的 AI 多角色圆桌讨论 Web App MVP。

## V1 功能范围

- 首页展示正在进行的讨论列表
- 创建新讨论（输入话题 + 选择专家人数）
- 调用 Deepseek V4 Pro 生成 1 位主持人 + N 位专家
- 嘉宾阵容确认页（卡片展示，不展示 JSON 原文）
- 演播厅实时讨论（主持人开场 → 专家动态发言 → 实时更新）
- 实时共识与分歧提炼
- 主持人自然语言总结
- 手动/自动结束讨论
- 多讨论数据与事件流隔离
- SQLite 持久化

## 技术栈

| 层级 | 技术 |
|------|------|
| 语言 | TypeScript |
| 包管理 | pnpm (workspace monorepo) |
| 前端 | React + Vite |
| 后端 | Node.js + Express |
| 数据库 | SQLite |
| 实时通信 | SSE (Server-Sent Events) |
| LLM | Deepseek V4 Pro |
| 测试 | Vitest + Playwright |

## 项目结构

```
ai-panel-studio/
├── apps/
│   ├── web/          # 前端 React 应用
│   └── api/          # 后端 API 服务
├── packages/
│   └── shared/       # 共享类型、Schema、常量
├── docs/             # 项目文档
│   ├── SPEC.md
│   ├── DOMAIN_MODEL.md
│   ├── TEST_PLAN.md
│   └── IMPLEMENTATION_PLAN.md
├── data/             # SQLite 数据库文件
└── .env.example      # 环境变量模板
```

## 本地启动

```bash
# 安装依赖
pnpm install

# 复制并配置环境变量
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY

# 开发模式启动
pnpm dev:api   # 后端 http://localhost:3000
pnpm dev:web   # 前端 http://localhost:5173
```

## 测试

```bash
pnpm test:unit         # 单元测试
pnpm test:integration  # 集成测试
pnpm test:e2e          # E2E 测试
pnpm test:security     # 安全扫描
pnpm typecheck         # 类型检查
pnpm lint              # 代码规范检查
```

## 环境变量

参见 `.env.example`。关键变量：

- `DEEPSEEK_API_KEY` — Deepseek API 密钥（只存后端，不进入前端）
- `USE_FAKE_LLM` — 测试模式，设为 `true` 时不请求真实 Deepseek

## 开发方法

本项目采用 SDD（规格驱动）+ DDD（领域驱动设计）+ TDD（测试驱动开发）。

## 安全说明

- API Key 只在后端 `.env` 读取，前端不可访问
- 浏览器通过本地后端 API 间接调用 LLM
- `.env` 已加入 `.gitignore`
