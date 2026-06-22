import type { Request, Response } from "express";
import { DiscussionPresenter } from "../presenters/discussion_presenter.js";
import { CreateDiscussionAndGenerateLineupUseCase } from "../../../application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.js";
import { StartDiscussionUseCase } from "../../../application/discussion/use_cases/start_discussion_use_case.js";
import { EndDiscussionManuallyUseCase } from "../../../application/discussion/use_cases/end_discussion_manually_use_case.js";
import { sseManager } from "../../../infrastructure/events/sse/sse_connection_manager.js";
import { runOrchestrator } from "../../../application/discussion/orchestrator/discussion_orchestrator.js";
import {
  discRepo, partRepo, msgRepo, insRepo,
  getClock, getIdGen, getLineupGen, getSchemaVal, getSummaryGen, getEventPub, getRunner,
  getLineupVal, startPolicy, endPolicy, getSpeechGen,
} from "../../../infrastructure/composition/discussion_module.js";

export { discRepo, partRepo } from "../../../infrastructure/composition/discussion_module.js";

export class DiscussionController {
  async list(_req: Request, res: Response) {
    res.json(await discRepo.list());
  }
  async create(req: Request, res: Response) {
    const lineupGen = await getLineupGen();
    const uc = new CreateDiscussionAndGenerateLineupUseCase(discRepo, partRepo, lineupGen, getSchemaVal(), getLineupVal(), getClock(), getIdGen());
    const result = await uc.execute(req.body);
    sseManager.publish(result.discussion.id, { type: "discussion_started", payload: { discussionId: result.discussion.id, status: result.discussion.status } });
    res.status(201).json(DiscussionPresenter.toCreateResponse(result));
  }
  async getDetail(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    const [p, m, i] = await Promise.all([partRepo.findByDiscussionId(req.params.id), msgRepo.findByDiscussionId(req.params.id), insRepo.findByDiscussionId(req.params.id)]);
    res.json(DiscussionPresenter.toDetailResponse(d as any, p, m as any, i));
  }
  // 防止同一讨论同时运行多个编排器
  private runningOrchestrators = new Set<string>();

  async start(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });

    // 如果讨论已经在运行中（编排器崩溃后恢复），直接重启编排器
    if (d.status === "running") {
      if (this.runningOrchestrators.has(req.params.id)) {
        return res.json({ discussionId: req.params.id, status: "running", phase: d.phase, recovered: false, note: "编排器已在运行中" });
      }
      const participants = await partRepo.findByDiscussionId(req.params.id);
      for (const p of participants) { if (p.status !== "idle") { p.status = "idle"; await partRepo.save(p); } }
      const speechGen = await getSpeechGen();
      this.runningOrchestrators.add(req.params.id);
      runOrchestrator(req.params.id, speechGen).catch(e => {
        console.error(`[ORCHESTRATOR] ${req.params.id} 崩溃:`, e.message);
        discRepo.findById(req.params.id).then(d => { if (d && d.status === "running") { d.markFailed(e.message, getClock()); discRepo.save(d); } }).catch(() => {});
      }).finally(() => this.runningOrchestrators.delete(req.params.id));
      return res.json({ discussionId: req.params.id, status: "running", phase: d.phase, recovered: true });
    }

    const uc = new StartDiscussionUseCase(discRepo, partRepo, startPolicy, getEventPub(), getRunner(), getClock());
    const result = await uc.execute(req.params.id);
    sseManager.publish(req.params.id, { type: "discussion_started", payload: result });
    res.json(result);
    const speechGen = await getSpeechGen();
    this.runningOrchestrators.add(req.params.id);
    runOrchestrator(req.params.id, speechGen).catch(e => {
      console.error(`[ORCHESTRATOR] ${req.params.id} 崩溃:`, e.message);
      discRepo.findById(req.params.id).then(d => { if (d && d.status === "running") { d.markFailed(e.message, getClock()); discRepo.save(d); } }).catch(() => {});
    }).finally(() => this.runningOrchestrators.delete(req.params.id));
  }
  async events(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write(`data: ${JSON.stringify({ type: "connected", payload: { discussionId: req.params.id } })}\n\n`);
    sseManager.addClient(req.params.id, res);
  }
  async getMessages(req: Request, res: Response) {
    res.json({ items: await msgRepo.findByDiscussionId(req.params.id) });
  }
  async getInsights(req: Request, res: Response) {
    const insight = await insRepo.findByDiscussionId(req.params.id);
    res.json(insight ?? { discussionId: req.params.id, consensus: [], disagreements: [] });
  }
  async delete(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    await discRepo.delete(req.params.id);
    res.json({ success: true });
  }
  async end(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    const uc = new EndDiscussionManuallyUseCase(discRepo, endPolicy, getRunner(), partRepo, msgRepo, getSummaryGen(), getEventPub(), getClock(), getIdGen());
    res.json(await uc.execute(req.params.id));
  }
}
