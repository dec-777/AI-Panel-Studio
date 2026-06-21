import type { Request, Response } from "express";
import { DiscussionPresenter } from "../presenters/discussion_presenter.js";
import { CreateDiscussionAndGenerateLineupUseCase } from "../../../application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.js";
import { StartDiscussionUseCase } from "../../../application/discussion/use_cases/start_discussion_use_case.js";
import { EndDiscussionManuallyUseCase } from "../../../application/discussion/use_cases/end_discussion_manually_use_case.js";
import { InMemoryDiscussionRepository } from "../../../../tests/fakes/repositories/in_memory_discussion_repository.js";
import { InMemoryParticipantRepository } from "../../../../tests/fakes/repositories/in_memory_participant_repository.js";
import { InMemoryMessageRepository } from "../../../../tests/fakes/repositories/in_memory_message_repository.js";
import { InMemoryInsightRepository } from "../../../../tests/fakes/repositories/in_memory_insight_repository.js";
import { FakeLineupGenerator } from "../../../../tests/fakes/fake_lineup_generator.js";
import { FakeSchemaValidator } from "../../../application/discussion/ports/schema_validator_port.js";
import { FakeEventPublisher } from "../../../../tests/fakes/fake_event_publisher.js";
import { FakeOrchestratorRunner } from "../../../../tests/fakes/fake_orchestrator_runner.js";
import { FakeSummaryGenerator } from "../../../application/discussion/ports/summary_generator_port.js";
import { LineupValidationService } from "../../../domain/discussion/services/lineup_validation_service.js";
import { DiscussionStartPolicy } from "../../../domain/discussion/services/discussion_start_policy.js";
import { DiscussionEndingPolicy } from "../../../domain/discussion/services/discussion_ending_policy.js";
import { FixedClock } from "../../../../tests/fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../../../../tests/fakes/deterministic_id_generator.js";
import { sseManager } from "../../../infrastructure/events/sse/sse_connection_manager.js";

// Shared instances — all requests use the same in-memory store
const c = new FixedClock(new Date("2026-06-21T12:00:00.000Z"));
const ig = new DeterministicIdGenerator("api");
const discRepo = new InMemoryDiscussionRepository();
const partRepo = new InMemoryParticipantRepository();
const msgRepo = new InMemoryMessageRepository();
const insRepo = new InMemoryInsightRepository();
const eventPub = new FakeEventPublisher();
const runner = new FakeOrchestratorRunner();
const lineupGen = new FakeLineupGenerator();
const schemaVal = new FakeSchemaValidator();
const summaryGen = new FakeSummaryGenerator();
const lineupVal = new LineupValidationService();
const startPolicy = new DiscussionStartPolicy();
const endPolicy = new DiscussionEndingPolicy();

export class DiscussionController {
  async list(req: Request, res: Response) {
    const r = await discRepo.list();
    res.json(r);
  }
  async create(req: Request, res: Response) {
    try {
      const uc = new CreateDiscussionAndGenerateLineupUseCase(discRepo, partRepo, lineupGen, schemaVal, lineupVal, c, ig);
      const result = await uc.execute(req.body);
      sseManager.publish(result.discussion.id, { type: "discussion_started", payload: { discussionId: result.discussion.id, status: result.discussion.status } });
      res.status(201).json(DiscussionPresenter.toCreateResponse(result));
    } catch (e: any) {
      if (e.message?.includes("话题")) return res.status(400).json({ error: e.message });
      if (e.message?.includes("专家")) return res.status(400).json({ error: e.message });
      res.status(500).json({ error: e.message });
    }
  }
  async getDetail(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    const [p, m, i] = await Promise.all([partRepo.findByDiscussionId(req.params.id), msgRepo.findByDiscussionId(req.params.id), insRepo.findByDiscussionId(req.params.id)]);
    res.json(DiscussionPresenter.toDetailResponse(d as any, p, m as any, i));
  }
  async start(req: Request, res: Response) {
    try {
      const uc = new StartDiscussionUseCase(discRepo, partRepo, startPolicy, eventPub, runner, c);
      const result = await uc.execute(req.params.id);
      sseManager.publish(req.params.id, { type: "discussion_started", payload: result });

      // 自动运行 opening turn，生成主持人开场
      const { RunDiscussionTurnUseCase } = await import("../../../application/discussion/use_cases/run_discussion_turn_use_case.js");
      const { FakeSpeechGenerator } = await import("../../../application/discussion/ports/speech_generator_port.js");
      const ig2 = new DeterministicIdGenerator("msg");
      const turnUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, new FakeSpeechGenerator(), eventPub, c, ig2);
      const opening = await turnUC.executeOpening();
      if (opening.message) {
        sseManager.publish(req.params.id, { type: "message_created", payload: { message: opening.message } });
      }

      res.json(result);
    } catch (e: any) {
      if (e.message?.includes("不存在")) return res.status(404).json({ error: e.message });
      res.status(400).json({ error: e.message });
    }
  }
  async events(req: Request, res: Response) {
    const d = await discRepo.findById(req.params.id);
    if (!d) return res.status(404).json({ error: "讨论不存在" });
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(`data: ${JSON.stringify({ type: "connected", payload: { discussionId: req.params.id } })}\n\n`);
    sseManager.addClient(req.params.id, res);
  }
  async getMessages(req: Request, res: Response) {
    const items = await msgRepo.findByDiscussionId(req.params.id);
    res.json({ items });
  }
  async getInsights(req: Request, res: Response) {
    const insight = await insRepo.findByDiscussionId(req.params.id);
    res.json(insight ?? { discussionId: req.params.id, consensus: [], disagreements: [] });
  }
  async end(req: Request, res: Response) {
    try {
      const d = await discRepo.findById(req.params.id);
      if (!d) return res.status(404).json({ error: "讨论不存在" });
      const uc = new EndDiscussionManuallyUseCase(discRepo, endPolicy, runner, partRepo, msgRepo, summaryGen, eventPub, c, ig);
      const result = await uc.execute(req.params.id);
      res.json(result);
    } catch (e: any) { res.status(400).json({ error: e.message }); }
  }
}
