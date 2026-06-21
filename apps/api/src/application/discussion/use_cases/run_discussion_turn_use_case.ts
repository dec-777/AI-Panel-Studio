/**
 * RunDiscussionTurnUseCase — 执行一轮讨论推进（opening + expert 分支）
 *
 * 对应 SPEC FR-015/016/017/018/019, DOMAIN_MODEL §9, TEST_PLAN Step 15/16
 */

import { DiscussionPhase, ParticipantRole, ParticipantStatus } from "@ai-panel/shared";
import { Message } from "../../../domain/discussion/entities/message.js";
import { SpeakerSelectionPolicy } from "../../../domain/discussion/services/speaker_selection_policy.js";
import type { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import type { Participant } from "../../../domain/discussion/entities/participant.js";
import type { ClockPort } from "../ports/clock_port.js";
import type { IdGeneratorPort } from "../ports/id_generator_port.js";
import type { SpeechGeneratorPort } from "../ports/speech_generator_port.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";
import type { OrchestratorDecisionPort } from "../ports/orchestrator_decision_port.js";

export class RunDiscussionTurnUseCase {
  constructor(
    private readonly discussionRepo: { findById(id: string): Promise<DiscussionSession | null>; save(d: DiscussionSession): Promise<void> },
    private readonly participantRepo: { findByDiscussionId(id: string): Promise<Participant[]>; save(p: Participant): Promise<void> },
    private readonly messageRepo: { append(m: Message): Promise<void>; findByDiscussionId(id: string): Promise<Message[]> },
    private readonly speechGenerator: SpeechGeneratorPort,
    private readonly eventPublisher: EventPublisherPort,
    private readonly clock: ClockPort,
    private readonly idGen: IdGeneratorPort,
    private readonly orchestratorDecision?: OrchestratorDecisionPort,
    private readonly speakerPolicy: SpeakerSelectionPolicy = new SpeakerSelectionPolicy(),
  ) {}

  async executeOpening(discussionId: string): Promise<{ message: Message | null; shouldContinue: boolean }> {
    const running = await this.discussionRepo.findById(discussionId);
    if (!running || running.status !== "running") return { message: null, shouldContinue: false };

    const participants = await this.participantRepo.findByDiscussionId(discussionId);
    const host = participants.find(p => p.role === ParticipantRole.host);
    if (!host) return { message: null, shouldContinue: false };

    const content = await this.speechGenerator.generateHostOpening({
      topic: running.topic, hostName: host.name,
    });

    const msg = this._createMessage(running.id, host, content);
    await this.messageRepo.append(msg);
    running.incrementMessageCount();
    running.changePhase(DiscussionPhase.exploration, this.clock);
    await this.discussionRepo.save(running);
    await this._publishEvent(running.id, "message_created", { message: msg });

    return { message: msg, shouldContinue: true };
  }

  async executeExpertTurn(discussionId: string): Promise<{ message: Message | null; shouldContinue: boolean }> {
    const running = await this.discussionRepo.findById(discussionId);
    if (!running || running.status !== "running" || !this.orchestratorDecision) return { message: null, shouldContinue: false };

    const participants = await this.participantRepo.findByDiscussionId(discussionId);
    const experts = participants.filter(p => p.role === ParticipantRole.expert);
    const recentMessages = await this.messageRepo.findByDiscussionId(running.id);
    const recentExpertIds = recentMessages
      .filter(m => m.speakerRole === ParticipantRole.expert)
      .map(m => m.participantId);

    // Get decision
    const decision = await this.orchestratorDecision.decide({
      topic: running.topic,
      transcript: recentMessages.map(m => ({ participantId: m.participantId, speakerRole: m.speakerRole, content: m.content })),
      participants: experts.map(e => ({ id: e.id, role: e.role, stance: e.stance })),
      phase: running.phase ?? "exploration",
    });

    // Validate via policy
    const check = this.speakerPolicy.check(
      experts.map(e => e.id), recentExpertIds, decision.nextSpeakerId,
    );
    if (!check.allowed) return { message: null, shouldContinue: true };

    const speaker = participants.find(p => p.id === decision.nextSpeakerId);
    if (!speaker) return { message: null, shouldContinue: true };

    // Status: preparing
    speaker.markPreparing(this.clock);
    await this.participantRepo.save(speaker);
    await this._publishEvent(running.id, "agent_status_update", { participantId: speaker.id, status: ParticipantStatus.preparing });

    // Generate speech
    const content = await this.speechGenerator.generateExpertSpeech({
      expertName: speaker.name, stance: speaker.stance, topic: running.topic, action: decision.action,
    });

    // Status: speaking → idle
    speaker.markSpeaking(this.clock);
    await this.participantRepo.save(speaker);

    const msg = this._createMessage(running.id, speaker, content);
    await this.messageRepo.append(msg);
    running.incrementMessageCount();
    await this.discussionRepo.save(running);

    speaker.markIdle(this.clock);
    await this.participantRepo.save(speaker);

    await this._publishEvent(running.id, "message_created", { message: msg });

    return { message: msg, shouldContinue: !decision.shouldEnd };
  }

  private _createMessage(discussionId: string, p: Participant, content: string): Message {
    return Message.create({
      discussionId, participantId: p.id,
      speakerRole: p.role as any, speakerName: p.name,
      speakerTitle: p.title, speakerProfession: p.profession,
      color: p.color, content, clock: this.clock, idGen: this.idGen,
    });
  }

  private async _findRunningDiscussion(phase: DiscussionPhase): Promise<DiscussionSession | null> {
    const discussions = await (this.discussionRepo as any).list?.() ?? { items: [] };
    return discussions.items?.find?.((d: DiscussionSession) =>
      d.status === "running" && d.phase === phase
    ) ?? null;
  }

  private async _publishEvent(discussionId: string, type: string, payload: unknown): Promise<void> {
    await this.eventPublisher.publish(discussionId, {
      id: `evt_${discussionId}_${Date.now()}`, discussionId, type, payload,
      createdAt: this.clock.now().toISOString(),
    });
  }
}
