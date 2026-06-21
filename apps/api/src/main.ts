import "dotenv/config";
import express from "express";
import cors from "cors";
import { createDiscussionRoutes } from "./interfaces/http/routes/discussion_routes.js";
import { getDb } from "./infrastructure/persistence/sqlite/sqlite_connection.js";
import { seedSqlite, preloadIntoMemory } from "../scripts/seed.js";
import { discRepo, partRepo } from "./infrastructure/composition/discussion_module.js";
import { requestLogger } from "./interfaces/http/middleware/request_logger.js";
import { errorHandler } from "./interfaces/http/middleware/error_handler.js";

const app = express();
const PORT = process.env.API_PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(requestLogger);

getDb();
seedSqlite();
preloadIntoMemory(discRepo as any, partRepo as any).then(() => {
  app.use("/api", createDiscussionRoutes());
  app.use(errorHandler);
  app.listen(PORT, () => console.log(`🎙️  AI Panel Studio API running at http://localhost:${PORT}`));
});
