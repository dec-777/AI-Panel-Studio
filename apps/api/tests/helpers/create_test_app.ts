import express from "express";
import { createDiscussionRoutes } from "../../src/interfaces/http/routes/discussion_routes.js";

export function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", createDiscussionRoutes());
  return app;
}
