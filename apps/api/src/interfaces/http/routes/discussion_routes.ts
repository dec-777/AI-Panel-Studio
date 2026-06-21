import { Router } from "express";
import { DiscussionController } from "../controllers/discussion_controller.js";
import { asyncHandler } from "../middleware/async_handler.js";
import { validateRequestBody } from "../middleware/validate_request.js";
import { CreateDiscussionSchema } from "@ai-panel/shared";

export function createDiscussionRoutes(): Router {
  const router = Router();
  const ctrl = new DiscussionController();

  router.get("/discussions", asyncHandler((req, res) => ctrl.list(req, res)));
  router.post("/discussions", validateRequestBody(CreateDiscussionSchema), asyncHandler((req, res) => ctrl.create(req, res)));
  router.get("/discussions/:id", asyncHandler((req, res) => ctrl.getDetail(req, res)));
  router.post("/discussions/:id/start", asyncHandler((req, res) => ctrl.start(req, res)));
  router.get("/discussions/:id/messages", asyncHandler((req, res) => ctrl.getMessages(req, res)));
  router.get("/discussions/:id/insights", asyncHandler((req, res) => ctrl.getInsights(req, res)));
  router.post("/discussions/:id/end", asyncHandler((req, res) => ctrl.end(req, res)));
  router.delete("/discussions/:id", asyncHandler((req, res) => ctrl.delete(req, res)));
  router.get("/discussions/:id/events", (req, res) => ctrl.events(req, res));

  return router;
}
