/**
 * EndDiscussionManuallyUseCase — 用户手动结束讨论
 *
 * 对应 SPEC FR-024, TEST_PLAN Step 19
 */

import { DiscussionEndingPolicy } from "../../../domain/discussion/services/discussion_ending_policy.js";
import type { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import type { Participant } from "../../../domain/discussion/entities/participant.js";
import type { Message } from "../../../domain/discussion/entities/message.js";
import type { ClockPort } from "../ports/clock_port.js";
import type { IdGeneratorPort } from "../ports/id_generator_port.js";
import type { SummaryGeneratorPort } from "../ports/summary_generator_port.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";
import type { OrchestratorRunnerPort } from "../ports/orchestrator_runner_port.js";
import { GenerateSummaryAndEndDiscussionUseCase } from "./generate_summary_and_end_discussion_use_case.js";

export class EndDiscussionManuallyUseCase {
  constructor(
    private readonly discussionRepo: { findById(id: string): Promise<DiscussionSession | null> },
    private readonly endingPolicy: DiscussionEndingPolicy,
    private readonly orchestratorRunner: OrchestratorRunnerPort,
    private readonly participantRepo: { findByDiscussionId(id: string): Promise<Participant[]> },
    private readonly messageRepo: { findByDiscussionId(id: string): Promise<Message[]>; append(m: Message): Promise<void> },
    private readonly summaryGenerator: SummaryGeneratorPort,
    private readonly eventPublisher: EventPublisherPort,
    private readonly clock: ClockPort,
    private readonly idGen: IdGeneratorPort,
  ) {}

  async execute(discussionId: string): Promise<{ discussionId: string; status: string; summaryMessageId: string }> {
    const discussion = await this.discussionRepo.findById(discussionId);
    if (!discussion) throw new Error("讨论不存在");

    const check = this.endingPolicy.check(discussion, "manual");
    if (!check.shouldClose) throw new Error(check.reason ?? "当前状态不允许手动结束");

    // Stop orchestrator
    this.orchestratorRunner.stop(discussionId);

    // Delegate to summary+end
    const summaryUC = new GenerateSummaryAndEndDiscussionUseCase(
      this.discussionRepo as any, this.participantRepo, this.messageRepo,
      this.summaryGenerator, this.eventPublisher, this.endingPolicy, this.clock, this.idGen,
    );
    return summaryUC.execute(discussionId);
  }
}
