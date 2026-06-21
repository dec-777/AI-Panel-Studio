/** DiscussionOrchestrator — 后台推进讨论：主持人开场 → 专家多轮 → 总结结束 */
import { RunDiscussionTurnUseCase } from "../use_cases/run_discussion_turn_use_case.js";
import { FakeOrchestratorDecision } from "../ports/orchestrator_decision_port.js";
import { SpeakerSelectionPolicy } from "../../../domain/discussion/services/speaker_selection_policy.js";
import { Message } from "../../../domain/discussion/entities/message.js";
import { DeterministicIdGenerator } from "../../../../tests/fakes/deterministic_id_generator.js";
import { sseManager } from "../../../infrastructure/events/sse/sse_connection_manager.js";
import type { SpeechGeneratorPort } from "../ports/speech_generator_port.js";
import {
  discRepo, partRepo, msgRepo, getEventPub, getClock, getIdGen, getSummaryGen,
} from "../../../infrastructure/composition/discussion_module.js";

export async function runOrchestrator(discussionId: string, speechGen: SpeechGeneratorPort) {
  const c = getClock();
  const eventPub = getEventPub();

  // 等待 1s 让前端完成 SSE 连接
  await new Promise(r => setTimeout(r, 1000));

  const participants = await partRepo.findByDiscussionId(discussionId);
  const host = participants.find((p: any) => p.role === "host");

  // Step 1: 主持人开场
  if (host) {
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } });
    await new Promise(r => setTimeout(r, 500));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } });
  }
  const turnUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, getIdGen());
  const opening = await turnUC.executeOpening(discussionId);
  if (opening.message) sseManager.publish(discussionId, { type: "message_created", payload: { message: opening.message } });
  if (host) { await new Promise(r => setTimeout(r, 2000)); sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } }); }

  // Step 2: 专家 18 轮发言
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
    const expertUC = new RunDiscussionTurnUseCase(discRepo, partRepo, msgRepo, speechGen, eventPub, c, new DeterministicIdGenerator(`et${turn}`), decision, policy);
    const result = await expertUC.executeExpertTurn(discussionId);
    if (result.message) sseManager.publish(discussionId, { type: "message_created", payload: { message: result.message } });
    await new Promise(r => setTimeout(r, 2000));
    sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: candidateId, status: "idle" } });
  }

  // Step 3: 总结 + 结束
  await new Promise(r => setTimeout(r, 1500));
  if (host) { sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "preparing" } }); await new Promise(r => setTimeout(r, 500)); sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "speaking" } }); }
  const disc = await discRepo.findById(discussionId);
  const allMsgs = await msgRepo.findByDiscussionId(discussionId);
  const summaryText = await getSummaryGen().generateSummary({ topic: (disc as any)?.topic ?? "", transcript: allMsgs.map((m: any) => ({ speakerName: m.speakerName, speakerRole: m.speakerRole, content: m.content })), consensus: [], disagreements: [] });
  const summaryMsg = Message.create({ discussionId, participantId: host?.id ?? "host", speakerRole: "host" as any, speakerName: host?.name ?? "主持人", speakerTitle: host?.title ?? "", speakerProfession: host?.profession ?? "", color: host?.color ?? "#7C3AED", content: summaryText, clock: c, idGen: getIdGen() });
  await msgRepo.append(summaryMsg);
  sseManager.publish(discussionId, { type: "discussion_summary", payload: { message: summaryMsg } });
  sseManager.publish(discussionId, { type: "discussion_ended", payload: { discussionId, status: "ended" } });
  if (host) { await new Promise(r => setTimeout(r, 2000)); sseManager.publish(discussionId, { type: "agent_status_update", payload: { participantId: host.id, status: "idle" } }); }
}
