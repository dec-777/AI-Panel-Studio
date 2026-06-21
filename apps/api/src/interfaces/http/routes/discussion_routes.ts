import { Router } from "express";
import { DiscussionController } from "../controllers/discussion_controller.js";

export function createDiscussionRoutes(): Router {
  const router = Router();
  const ctrl = new DiscussionController();

  router.get("/discussions", (req, res) => ctrl.list(req, res));
  router.post("/discussions", (req, res) => ctrl.create(req, res));
  router.get("/discussions/:id", (req, res) => ctrl.getDetail(req, res));
  router.post("/discussions/:id/start", (req, res) => ctrl.start(req, res));
  router.get("/discussions/:id/messages", (req, res) => ctrl.getMessages(req, res));
  router.get("/discussions/:id/insights", (req, res) => ctrl.getInsights(req, res));
  router.post("/discussions/:id/end", (req, res) => ctrl.end(req, res));
  router.get("/discussions/:id/events", (req, res) => ctrl.events(req, res));

  return router;
}
