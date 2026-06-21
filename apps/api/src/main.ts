import express from "express";
import cors from "cors";
import { createDiscussionRoutes } from "./interfaces/http/routes/discussion_routes.js";
import { getDb } from "./infrastructure/persistence/sqlite/sqlite_connection.js";
import { seedSqlite, preloadIntoMemory } from "../scripts/seed.js";
import { discRepo, partRepo } from "./interfaces/http/controllers/discussion_controller.js";
import { requestLogger } from "./interfaces/http/middleware/request_logger.js";
import { errorHandler } from "./interfaces/http/middleware/error_handler.js";

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// 启动时初始化 SQLite + 种子数据 + 预加载到 InMemory（必须 await 等待实体创建完成）
getDb();
seedSqlite();
preloadIntoMemory(discRepo as any, partRepo as any).then(() => {
  app.use("/api", createDiscussionRoutes());
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`🎙️  AI Panel Studio API running at http://localhost:${PORT}`);
  });
});
