import express from "express";
import { createDiscussionRoutes } from "../../src/interfaces/http/routes/discussion_routes.js";
import { errorHandler } from "../../src/interfaces/http/middleware/error_handler.js";

export function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", createDiscussionRoutes());
  app.use(errorHandler);
  return app;
}
