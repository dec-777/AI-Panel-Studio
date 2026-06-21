/**
 * StartDiscussionUseCase — 确认阵容并启动讨论
 *
 * 对应 SPEC FR-011/014/015, DOMAIN_MODEL §9, TEST_PLAN Step 14
 */

import { DiscussionStartPolicy } from "../../../domain/discussion/services/discussion_start_policy.js";
import { DiscussionStatus, DiscussionPhase } from "@ai-panel/shared";
import type { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import type { Participant } from "../../../domain/discussion/entities/participant.js";
import type { ClockPort } from "../ports/clock_port.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";
import type { OrchestratorRunnerPort } from "../ports/orchestrator_runner_port.js";

export interface StartDiscussionOutput {
  discussionId: string;
  status: DiscussionStatus;
  phase: DiscussionPhase;
}

export class StartDiscussionUseCase {
  constructor(
    private readonly discussionRepo: { findById(id: string): Promise<DiscussionSession | null>; save(d: DiscussionSession): Promise<void> },
    private readonly participantRepo: { findByDiscussionId(id: string): Promise<Participant[]> },
    private readonly startPolicy: DiscussionStartPolicy,
    private readonly eventPublisher: EventPublisherPort,
    private readonly orchestratorRunner: OrchestratorRunnerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(discussionId: string): Promise<StartDiscussionOutput> {
    const discussion = await this.discussionRepo.findById(discussionId);
    if (!discussion) throw new Error("讨论不存在");

    const participants = await this.participantRepo.findByDiscussionId(discussionId);
    const check = this.startPolicy.check(discussion, participants);
    if (!check.allowed) throw new Error(check.reason ?? "阵容不完整，无法启动讨论");

    discussion.start(this.clock);
    await this.discussionRepo.save(discussion);

    const event = {
      id: `evt_${discussionId}_start`,
      discussionId,
      type: "discussion_started",
      payload: { discussionId, status: discussion.status, phase: discussion.phase },
      createdAt: this.clock.now().toISOString(),
    };
    await this.eventPublisher.publish(discussionId, event);

    this.orchestratorRunner.start(discussionId);

    return { discussionId, status: discussion.status, phase: discussion.phase! };
  }
}
