import type { Request, Response } from "express";
import { DiscussionPresenter } from "../presenters/discussion_presenter.js";
import { CreateDiscussionAndGenerateLineupUseCase } from "../../../application/discussion/use_cases/create_discussion_and_generate_lineup_use_case.js";
import { StartDiscussionUseCase } from "../../../application/discussion/use_cases/start_discussion_use_case.js";
import { EndDiscussionManuallyUseCase } from "../../../application/discussion/use_cases/end_discussion_manually_use_case.js";
import { Message } from "../../../domain/discussion/entities/message.js";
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

// Shared instances — published for seed loading
export const c = new FixedClock(new Date("2026-06-21T12:00:00.000Z"));
export const ig = new DeterministicIdGenerator("api");
export const discRepo = new InMemoryDiscussionRepository();
export const partRepo = new InMemoryParticipantRepository();
export const msgRepo = new InMemoryMessageRepository();
export const insRepo = new InMemoryInsightRepository();
const eventPub = new FakeEventPublisher();
const runner = new FakeOrchestratorRunner();
const lineupGen = new FakeLineupGenerator();
const schemaVal = new FakeSchemaValidator();
const summaryGen = new FakeSummaryGenerator();
const lineupVal = new LineupValidationService();
const startPolicy = new DiscussionStartPolicy();
const endPolicy = new DiscussionEndingPolicy();

// 根据 USE_FAKE_LLM 选择语音生成器
async function getSpeechGenerator() {
  const useFake = process.env.USE_FAKE_LLM !== "false";
  if (useFake) {
    const { FakeSpeechGenerator } = await import("../../../application/discussion/ports/speech_generator_port.js");
    return new FakeSpeechGenerator();
  }
  const { DeepseekClient } = await import("../../../infrastructure/llm/deepseek/deepseek_client.js");
  const { DeepseekSpeechGenerator } = await import("../../../infrastructure/llm/deepseek/deepseek_speech_generator.js");
  const apiKey = process.env.DEEPSEEK_API_KEY || "";
  if (!apiKey) { console.warn("⚠️  DEEPSEEK_API_KEY not set, falling back to Fake"); const { FakeSpeechGenerator } = await import("../../../application/discussion/ports/speech_generator_port.js"); return new FakeSpeechGenerator(); }
  return new DeepseekSpeechGenerator(new DeepseekClient(apiKey, 30000));
}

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

      // 先返回 200，后续在后台推进讨论
      res.json(result);

      // 后台异步推进讨论
      const discussionId = req.params.id;
      const { RunDiscussionTurnUseCase } = await import("../../../application/discussion/use_cases/run_discussion_turn_use_case.js");
      const { FakeOrchestratorDecision } = await import("../../../application/discussion/ports/orchestrator_decision_port.js");
      const { SpeakerSelectionPolicy } = await import("../../../domain/discussion/services/speaker_selection_policy.js");
      const ig2 = new DeterministicIdGenerator("msg");
      const speechGen = await getSpeechGenerator();
      const turnUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, ig2);

      // 等待 1s 让前端完成 SSE 连接
      await new Promise(r => setTimeout(r, 1000));

      // Step 1: 主持人开场（含状态更新）
      const participants = await partRepo.findByDiscussionId(discussionId);
      const host = participants.find((p: any) => p.role === "host");
      if (host) {
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
        await new Promise(r => setTimeout(r, 500));
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
      }

      const opening = await turnUC.executeOpening(discussionId);
      if (opening.message) {
        sseManager.publish(discussionId, { type: "message_created", payload: { message: opening.message } });
      }
      if (host) {
        await new Promise(r => setTimeout(r, 2000));
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } });
      }

      // Step 2: 专家多轮发言（18 轮，智能选择避免机械顺序）
      const experts = participants.filter((p: any) => p.role === "expert");
      const expertIds = experts.map((p: any) => p.id);
      const policy = new SpeakerSelectionPolicy();
      const recentSpeakers: string[] = [];
      const previousSpeakerInfos: { name: string; stance: string }[] = [];

      for (let turn = 0; turn < 18; turn++) {
        await new Promise(r => setTimeout(r, 1000));

        // 智能选择：优先选最近未发言的专家，避免机械轮流
        const eligible = expertIds.filter(id => {
          const last2 = recentSpeakers.slice(-2);
          return !last2.includes(id); // 最近 2 轮未发言
        });
        // 如果所有专家都被过滤（只有 1-2 个专家），放宽限制
        const pool = eligible.length > 0 ? eligible : expertIds;
        // 随机选择 + SpeakerSelectionPolicy 校验
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        let candidateId = shuffled[0];
        for (const id of shuffled) {
          const check = policy.check(expertIds, recentSpeakers, id);
          if (check.allowed) { candidateId = id; break; }
        }

        const speaker = experts.find((p: any) => p.id === candidateId);
        if (!speaker) continue;
        recentSpeakers.push(candidateId);
        // setContext 先于 push：上下文只含之前发言者，不含当前专家
        if (typeof (speechGen as any).setContext === "function") {
          (speechGen as any).setContext({ previousSpeakers: [...previousSpeakerInfos], turnNumber: turn });
        }
        previousSpeakerInfos.push({ name: speaker.name, stance: speaker.stance });

        // ① 准备中
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "preparing" } });
        await new Promise(r => setTimeout(r, 500));

        // ② 发言中
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "speaking" } });

        const decision = new FakeOrchestratorDecision({
          nextSpeakerId: candidateId,
          action: "expert_reply",
          reasonPublic: `第 ${turn + 1} 轮发言`,
          shouldEnd: false,
        });
        const expertUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, new DeterministicIdGenerator(`et${turn}`), decision, policy);
        const result = await expertUC.executeExpertTurn(discussionId);
        if (result.message) {
          sseManager.publish(discussionId, { type: "message_created", payload: { message: result.message } });
        }
        // ③ 显示 2s 后恢复待机
        await new Promise(r => setTimeout(r, 2000));
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "idle" } });
      }

      // Step 3: 主持人总结 + 结束讨论
      await new Promise(r => setTimeout(r, 1500));
      if (host) {
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
        await new Promise(r => setTimeout(r, 500));
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
      }
      const disc = await discRepo.findById(discussionId);
      const allMsgs = await msgRepo.findByDiscussionId(discussionId);
      const summaryText = await summaryGen.generateSummary({
        topic: (disc as any)?.topic ?? "",
        transcript: allMsgs.map((m: any) => ({ speakerName: m.speakerName, speakerRole: m.speakerRole, content: m.content })),
        consensus: [],
        disagreements: [],
      });
      const summaryMsg = Message.create({
        discussionId, participantId: host?.id ?? "host",
        speakerRole: "host" as any, speakerName: host?.name ?? "主持人",
        speakerTitle: host?.title ?? "", speakerProfession: host?.profession ?? "",
        color: host?.color ?? "#7C3AED", content: summaryText,
        clock: c, idGen: new DeterministicIdGenerator("sum"),
      });
      await msgRepo.append(summaryMsg);
      sseManager.publish(discussionId, { type: "discussion_summary", payload: { message: summaryMsg } });
      sseManager.publish(discussionId, { type: "discussion_ended", payload: { discussionId, status: "ended" } });
      if (host) {
        await new Promise(r => setTimeout(r, 2000));
        sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } });
      }
    } catch (e: any) {
      if (e.message?.includes("不存在")) return res.status(404).json({ error: e.message });
      if (!res.headersSent) res.status(400).json({ error: e.message });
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
