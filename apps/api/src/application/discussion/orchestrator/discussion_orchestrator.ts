/** DiscussionOrchestrator — 后台推进讨论：主持人开场 → 专家多轮 → 总结结束 */
import { RunDiscussionTurnUseCase } from "../use_cases/run_discussion_turn_use_case.js";
import { FakeOrchestratorDecision } from "../ports/orchestrator_decision_port.js";
import { SpeakerSelectionPolicy } from "../../../domain/discussion/services/speaker_selection_policy.js";
import { Message } from "../../../domain/discussion/entities/message.js";
import { DeterministicIdGenerator } from "../../../../tests/fakes/deterministic_id_generator.js";
import { sseManager } from "../../../infrastructure/events/sse/sse_connection_manager.js";
import type { SpeechGeneratorPort } from "../ports/speech_generator_port.js";
import {
  discRepo, partRepo, msgRepo, insRepo, getEventPub, getClock, getSummaryGen,
} from "../../../infrastructure/composition/discussion_module.js";
import { ExtractInsightsUseCase } from "../use_cases/extract_insights_use_case.js";
import { FakeInsightExtractor } from "../ports/insight_extractor_port.js";
import { DeepseekInsightExtractor } from "../../../infrastructure/llm/deepseek/deepseek_insight_extractor.js";
import { DeepseekClient } from "../../../infrastructure/llm/deepseek/deepseek_client.js";
import { FakeSchemaValidator } from "../ports/schema_validator_port.js";

export async function runOrchestrator(discussionId: string, speechGen: SpeechGeneratorPort) {
  const c = getClock();
  const eventPub = getEventPub();
  try {

  // 讨论专属消息 ID 生成器，跳过已有消息防止碰撞
  const msgIdGen = new DeterministicIdGenerator(`msg_${discussionId}`);
  const existingMsgs = await msgRepo.findByDiscussionId(discussionId);
  existingMsgs.forEach((m: any) => msgIdGen.advancePast(m.id));

  // 等待 1s 让前端完成 SSE 连接
  await new Promise(r => setTimeout(r, 1000));

  const participants = await partRepo.findByDiscussionId(discussionId);
  const host = participants.find((p: any) => p.role === "host");

  // Step 1: 主持人开场（如果已有消息则跳过，说明是恢复）
  const isRecovery = existingMsgs.length > 0;
  if (!isRecovery) {
    if (host) {
      sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
      await new Promise(r => setTimeout(r, 500));
      sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
    }
    const turnUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, msgIdGen);
    const opening = await turnUC.executeOpening(discussionId);
    if (opening.message) sseManager.publish(discussionId, { type: "message_created", payload: { message: opening.message } });
    if (host) { await new Promise(r => setTimeout(r, 2000)); sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } }); }
  }

  // Step 2: 专家 18 轮发言
  const disc = await discRepo.findById(discussionId);
  const topic = (disc as any)?.topic ?? "这个话题";
  const experts = participants.filter((p: any) => p.role === "expert");
  const expertIds = experts.map((p: any) => p.id);
  const policy = new SpeakerSelectionPolicy();
  const recentSpeakers: string[] = [];
  const previousSpeakerInfos: { name: string; stance: string }[] = [];

  for (let turn = 0; turn < 18; turn++) {
    await new Promise(r => setTimeout(r, 1000));
    const eligible = expertIds.filter(id => !recentSpeakers.slice(-2).includes(id));
    const pool = eligible.length > 0 ? eligible : expertIds;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    let candidateId = shuffled[0];
    for (const id of shuffled) { if (policy.check(expertIds, recentSpeakers, id).allowed) { candidateId = id; break; } }
    const speaker = experts.find((p: any) => p.id === candidateId);
    if (!speaker) continue;
    recentSpeakers.push(candidateId);
    if (typeof (speechGen as any).setContext === "function") (speechGen as any).setContext({ previousSpeakers: [...previousSpeakerInfos], turnNumber: turn });
    previousSpeakerInfos.push({ name: speaker.name, stance: speaker.stance });

    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "preparing" } });
    await new Promise(r => setTimeout(r, 500));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "speaking" } });
    const decision = new FakeOrchestratorDecision({ nextSpeakerId: candidateId, action: "expert_reply", reasonPublic: `第 ${turn + 1} 轮发言`, shouldEnd: false });
    const expertUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, msgIdGen, decision, policy);
    const result = await expertUC.executeExpertTurn(discussionId);
    if (result.message) sseManager.publish(discussionId, { type: "message_created", payload: { message: result.message } });
    await new Promise(r => setTimeout(r, 2000));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "idle" } });

    // 每 3 轮发言后提取共识分歧，基于全部发言，与前次对比去重
    if ((turn + 1) % 3 === 0) {
      const isApiMode = typeof speechGen.generateHostProbing === "function";
      const extractor = isApiMode
        ? new DeepseekInsightExtractor(new DeepseekClient(process.env.DEEPSEEK_API_KEY || "", 15000))
        : new FakeInsightExtractor();

      // 先读取前一次的共识/分歧用于对比
      const prev = await insRepo.findByDiscussionId(discussionId);
      const prevConsensus: string[] = prev?.consensus?.map((c: any) => c.content ?? c) ?? [];
      const prevDisagreements: string[] = prev?.disagreements?.map((d: any) => d.content ?? d) ?? [];

      const insightUC = new ExtractInsightsUseCase(msgRepo, insRepo, extractor, new FakeSchemaValidator(), { check: (_t: any, i: any) => ({ accepted: [...i.consensus, ...i.disagreements], rejected: [] }) } as any, eventPub);
      const insights = await insightUC.execute(discussionId);

      // 对比去重：只保留前次没有的
      const newConsensus = insights.consensus.filter((c: string) => !prevConsensus.includes(c));
      const newDisagreements = insights.disagreements.filter((d: string) => !prevDisagreements.includes(d));

      // 合并保存：旧 + 新
      const mergedConsensus = [...prevConsensus.map(c => ({ content: c })), ...newConsensus.map(c => ({ content: c }))];
      const mergedDisagreements = [...prevDisagreements.map(d => ({ content: d })), ...newDisagreements.map(d => ({ content: d }))];
      try { await insRepo.replaceForDiscussion(discussionId, mergedConsensus, mergedDisagreements); } catch { break; }

      if (newConsensus.length > 0 || newDisagreements.length > 0) {
        sseManager.publish(discussionId, { type: "insights_updated", payload: { consensus: newConsensus, disagreements: newDisagreements } });
      }
    }

    // 每 5 轮主持人深度追问（问题多样化，结合上下文）
    if ((turn + 1) % 5 === 0 && host && previousSpeakerInfos.length >= 2) {
      await new Promise(r => setTimeout(r, 1500));
      const recent = previousSpeakerInfos.slice(-3).map(p => p.name).join("、");
      let question: string;
      // API 模式：DeepSeek 根据 transcript 动态生成追问；Fake 模式：硬编码模板
      if (typeof speechGen.generateHostProbing === "function") {
        const msgs = await msgRepo.findByDiscussionId(discussionId);
        const transcript = msgs.map((m: any) => `[${m.speakerName}] ${m.content}`).join("\n");
        question = await speechGen.generateHostProbing({ topic, transcript, recentSpeakers: recent });
      } else {
        const questions = [
          `好的，刚才${recent}的发言非常精彩，让我想到一个更深入的问题：各位觉得${topic}在未来三到五年内，最容易被忽视的风险是什么？`,
          `感谢几位的观点碰撞。顺着刚才${recent}的讨论，我想追问：如果让各位用一个词来概括${topic}的核心矛盾，你们会选择什么？为什么？`,
          `很有意思的讨论。${recent}从不同维度分析了这个问题，但我想反问：在${topic}上，我们是否过于关注'技术'本身而忽略了'人'的因素？`,
          `我注意到${recent}的观点之间存在一种有趣的张力。我想请各位进一步思考：在${topic}这个问题上，有没有哪些底层假设是我们都默认接受、但其实值得质疑的？`,
          `刚才的讨论让我深受启发。${recent}都提出了很有说服力的论点，但如果我们把时间线拉到十年后，各位对${topic}的看法会有什么不同？`,
          `精彩的观点交流。${recent}分别从自己的领域给出了独特视角。我想问一个更根本的问题：${topic}真的是一个需要解决的问题，还是一个需要适应的变化？`,
        ];
        question = questions[Math.floor(turn / 5) % questions.length];
      }
      const qMsg = Message.create({ discussionId, participantId: host.id, speakerRole: "host" as any, speakerName: host.name, speakerTitle: host.title ?? "", speakerProfession: host.profession ?? "", color: host.color, content: question, clock: c, idGen: msgIdGen });
      await msgRepo.append(qMsg);
      sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
      await new Promise(r => setTimeout(r, 500));
      sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
      sseManager.publish(discussionId, { type: "message_created", payload: { message: qMsg } });
      await new Promise(r => setTimeout(r, 2000));
      sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } });
    }
  }

  // Step 3: 过渡性总结 + 结束
  await new Promise(r => setTimeout(r, 2000));
  if (host) {
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
    await new Promise(r => setTimeout(r, 500));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
    const transition = `好的，非常感谢各位专家今天围绕"${topic}"展开的深入讨论。我们听到了来自不同视角的真知灼见，现在让我来做最后的总结。`;
    const tMsg = Message.create({ discussionId, participantId: host.id, speakerRole: "host" as any, speakerName: host.name, speakerTitle: host.title ?? "", speakerProfession: host.profession ?? "", color: host.color, content: transition, clock: c, idGen: msgIdGen });
    await msgRepo.append(tMsg);
    sseManager.publish(discussionId, { type: "message_created", payload: { message: tMsg } });
    await new Promise(r => setTimeout(r, 2000));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } });
  }
  const allMsgs = await msgRepo.findByDiscussionId(discussionId);
  let summaryText: string;
  // API 模式：用 DeepSeek 根据完整 transcript 生成自然语言总结
  if (typeof speechGen.generateHostSummary === "function") {
    const transcript = allMsgs.map((m: any) => `[${m.speakerName}] ${m.content}`).join("\n");
    summaryText = await speechGen.generateHostSummary({ topic, transcript });
  } else {
    // Fake 模式：模板总结
    summaryText = await (await getSummaryGen()).generateSummary({ topic, transcript: allMsgs.map((m: any) => ({ speakerName: m.speakerName, speakerRole: m.speakerRole, content: m.content })), consensus: [], disagreements: [] });
  }
  const summaryMsg = Message.create({ discussionId, participantId: host?.id ?? "host", speakerRole: "host" as any, speakerName: host?.name ?? "主持人", speakerTitle: host?.title ?? "", speakerProfession: host?.profession ?? "", color: host?.color ?? "#7C3AED", content: summaryText, clock: c, idGen: msgIdGen });
  await msgRepo.append(summaryMsg);
  const discussion = await discRepo.findById(discussionId);
  if (discussion) { discussion.markEnded(c); await discRepo.save(discussion); }
  sseManager.publish(discussionId, { type: "discussion_summary", payload: { message: summaryMsg } });
  sseManager.publish(discussionId, { type: "discussion_ended", payload: { discussionId, status: "ended" } });
  if (host) { await new Promise(r => setTimeout(r, 2000)); sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } }); }
  } catch (e: any) {
    console.error(`[ORCHESTRATOR] ${discussionId} 异常:`, e.message);
    try {
      const d = await discRepo.findById(discussionId);
      if (d && d.status === "running") { d.markFailed(e.message, c); await discRepo.save(d); }
      sseManager.publish(discussionId, { type: "discussion_ended", payload: { discussionId, status: "failed", error: e.message } });
    } catch {}
  }
}
