/**
 * GenerateSummaryAndEndDiscussionUseCase — 生成主持人总结并结束讨论
 *
 * 对应 SPEC FR-023/024, TEST_PLAN Step 19
 */

import { DiscussionStatus, DiscussionPhase, ParticipantRole } from "@ai-panel/shared";
import { Message } from "../../../domain/discussion/entities/message.js";
import { MessageContent } from "../../../domain/discussion/value_objects/message_content.js";
import { DiscussionEndingPolicy } from "../../../domain/discussion/services/discussion_ending_policy.js";
import type { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import type { Participant } from "../../../domain/discussion/entities/participant.js";
import type { ClockPort } from "../ports/clock_port.js";
import type { IdGeneratorPort } from "../ports/id_generator_port.js";
import type { SummaryGeneratorPort } from "../ports/summary_generator_port.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";

export class GenerateSummaryAndEndDiscussionUseCase {
  constructor(
    private readonly discussionRepo: { findById(id: string): Promise<DiscussionSession | null>; save(d: DiscussionSession): Promise<void> },
    private readonly participantRepo: { findByDiscussionId(id: string): Promise<Participant[]> },
    private readonly messageRepo: { findByDiscussionId(id: string): Promise<Message[]>; append(m: Message): Promise<void> },
    private readonly summaryGenerator: SummaryGeneratorPort,
    private readonly eventPublisher: EventPublisherPort,
    private readonly endingPolicy: DiscussionEndingPolicy,
    private readonly clock: ClockPort,
    private readonly idGen: IdGeneratorPort,
  ) {}

  async execute(discussionId: string): Promise<{ discussionId: string; status: DiscussionStatus; summaryMessageId: string }> {
    const discussion = await this.discussionRepo.findById(discussionId);
    if (!discussion) throw new Error("讨论不存在");

    const participants = await this.participantRepo.findByDiscussionId(discussionId);
    const host = participants.find(p => p.role === ParticipantRole.host);
    if (!host) throw new Error("主持人不存在");

    const messages = await this.messageRepo.findByDiscussionId(discussionId);
    const transcript = messages.map(m => ({ speakerName: m.speakerName, speakerRole: m.speakerRole, content: m.content }));
    const consensus: string[] = []; // simplified — in real use case would load from insight repo
    const disagreements: string[] = [];

    const raw = await this.summaryGenerator.generateSummary({ topic: discussion.topic, transcript, consensus, disagreements });

    // Validate natural language
    try {
      MessageContent.create(raw);
    } catch {
      throw new Error("总结必须是自然语言，不能是 JSON 格式");
    }

    const summaryMsg = Message.create({
      discussionId, participantId: host.id,
      speakerRole: ParticipantRole.host, speakerName: host.name,
      speakerTitle: host.title, speakerProfession: host.profession,
      color: host.color, content: raw, clock: this.clock, idGen: this.idGen,
    });
    await this.messageRepo.append(summaryMsg);

    discussion.markEnded(this.clock);
    await this.discussionRepo.save(discussion);

    await this.eventPublisher.publish(discussionId, {
      id: `evt_${discussionId}_summary`, discussionId,
      type: "discussion_summary", payload: { message: summaryMsg }, createdAt: this.clock.now().toISOString(),
    });
    await this.eventPublisher.publish(discussionId, {
      id: `evt_${discussionId}_ended`, discussionId,
      type: "discussion_ended", payload: { discussionId, status: discussion.status }, createdAt: this.clock.now().toISOString(),
    });

    return { discussionId, status: discussion.status, summaryMessageId: summaryMsg.id };
  }
}
