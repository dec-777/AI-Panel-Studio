/**
 * RunDiscussionTurnUseCase — 执行一轮讨论推进（opening + expert 分支）
 *
 * 对应 SPEC FR-015/016/019, DOMAIN_MODEL §9, TEST_PLAN Step 15/16
 * 本 Task 仅实现 opening 分支。
 */

import { DiscussionPhase, ParticipantRole } from "@ai-panel/shared";
import { Message } from "../../../domain/discussion/entities/message.js";
import type { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import type { Participant } from "../../../domain/discussion/entities/participant.js";
import type { ClockPort } from "../ports/clock_port.js";
import type { IdGeneratorPort } from "../ports/id_generator_port.js";
import type { SpeechGeneratorPort } from "../ports/speech_generator_port.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";

export class RunDiscussionTurnUseCase {
  constructor(
    private readonly discussionRepo: { findById(id: string): Promise<DiscussionSession | null>; save(d: DiscussionSession): Promise<void> },
    private readonly participantRepo: { findByDiscussionId(id: string): Promise<Participant[]>; save(p: Participant): Promise<void> },
    private readonly messageRepo: { append(m: Message): Promise<void> },
    private readonly speechGenerator: SpeechGeneratorPort,
    private readonly eventPublisher: EventPublisherPort,
    private readonly clock: ClockPort,
    private readonly idGen: IdGeneratorPort,
  ) {}

  async executeOpening(discussionId?: string): Promise<{ message: Message | null; shouldContinue: boolean }> {
    // Find first running discussion with opening phase (simplified for opening branch)
    const discussions = await (this.discussionRepo as any).list?.() ?? { items: [] };
    const running = discussions.items?.find?.((d: DiscussionSession) =>
      d.status === "running" && d.phase === DiscussionPhase.opening
    );

    if (!running) return { message: null, shouldContinue: false };

    const participants = await this.participantRepo.findByDiscussionId(running.id);
    const host = participants.find(p => p.role === ParticipantRole.host);
    if (!host) return { message: null, shouldContinue: false };

    // Generate opening
    const content = await this.speechGenerator.generateHostOpening({
      topic: running.topic, hostName: host.name,
    });

    // Create message
    const msg = Message.create({
      discussionId: running.id, participantId: host.id,
      speakerRole: ParticipantRole.host, speakerName: host.name,
      speakerTitle: host.title, speakerProfession: host.profession,
      color: host.color, content, clock: this.clock, idGen: this.idGen,
    });
    await this.messageRepo.append(msg);

    // Update discussion
    running.incrementMessageCount();
    running.changePhase(DiscussionPhase.exploration, this.clock);
    await this.discussionRepo.save(running);

    // Publish event
    await this.eventPublisher.publish(running.id, {
      id: `evt_${running.id}_msg`, discussionId: running.id,
      type: "message_created", payload: { message: msg }, createdAt: this.clock.now().toISOString(),
    });

    return { message: msg, shouldContinue: true };
  }
}
