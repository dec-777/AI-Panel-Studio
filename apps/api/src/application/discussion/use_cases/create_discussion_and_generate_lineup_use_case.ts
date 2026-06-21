/**
 * CreateDiscussionAndGenerateLineupUseCase
 *
 * 对应 SPEC FR-003~009, DOMAIN_MODEL §9, TEST_PLAN Step 13
 * 创建 discussion 并调用 LLM 生成主持人+专家阵容。
 */

import { Topic } from "../../../domain/discussion/value_objects/topic.js";
import { ExpertCount } from "../../../domain/discussion/value_objects/expert_count.js";
import { DiscussionSession } from "../../../domain/discussion/entities/discussion_session.js";
import { Participant } from "../../../domain/discussion/entities/participant.js";
import { LineupValidationService } from "../../../domain/discussion/services/lineup_validation_service.js";
import { DiscussionStatus } from "@ai-panel/shared";
import type { ClockPort } from "../ports/clock_port.js";
import type { IdGeneratorPort } from "../ports/id_generator_port.js";
import type { LineupGeneratorPort, LineupGenerateResult } from "../ports/lineup_generator_port.js";
import type { SchemaValidatorPort } from "../ports/schema_validator_port.js";

export interface CreateDiscussionInput {
  topic: string;
  expertCount?: number;
}

export interface CreateDiscussionOutput {
  discussion: DiscussionSession;
  participants: Participant[];
}

export class CreateDiscussionAndGenerateLineupUseCase {
  constructor(
    private readonly discussionRepo: { save: (d: DiscussionSession) => Promise<void> },
    private readonly participantRepo: { saveMany: (p: Participant[]) => Promise<void>; findByDiscussionId: (id: string) => Promise<Participant[]> },
    private readonly lineupGenerator: LineupGeneratorPort,
    private readonly schemaValidator: SchemaValidatorPort,
    private readonly lineupValidation: LineupValidationService,
    private readonly clock: ClockPort,
    private readonly idGen: IdGeneratorPort,
  ) {}

  async execute(input: CreateDiscussionInput): Promise<CreateDiscussionOutput> {
    // 1. 校验输入
    const topic = Topic.create(input.topic);
    const expertCount = ExpertCount.create(input.expertCount);

    // 2. 创建 discussion（preparing）
    const discussion = DiscussionSession.create({
      topic: topic.value, expertCount: expertCount.value,
      clock: this.clock, idGen: this.idGen,
    });
    await this.discussionRepo.save(discussion);

    // 3. 调用 LLM 生成阵容
    let lineup: LineupGenerateResult;
    try {
      lineup = await this.lineupGenerator.generate({
        topic: discussion.topic, expertCount: discussion.expertCount,
      });
    } catch (e) {
      discussion.markFailed("嘉宾阵容生成失败，请重新创建讨论", this.clock);
      await this.discussionRepo.save(discussion);
      throw new Error("LLM 调用失败：嘉宾阵容生成失败，请重新创建讨论");
    }

    // 4. Schema 校验
    const schemaResult = this.schemaValidator.validateLineup(lineup);
    if (!schemaResult.success) {
      discussion.markFailed(schemaResult.error ?? "Schema 校验失败", this.clock);
      await this.discussionRepo.save(discussion);
      throw new Error(`Schema 校验失败：${schemaResult.error}`);
    }

    // 5. 领域校验
    const validation = this.lineupValidation.validate(
      lineup.host, lineup.experts, expertCount,
    );
    if (!validation.ok) {
      discussion.markFailed(validation.error ?? "阵容校验失败", this.clock);
      await this.discussionRepo.save(discussion);
      throw new Error(`阵容校验失败：${validation.error}`);
    }

    // 6. 创建 participants
    const host = Participant.createHost({
      discussionId: discussion.id,
      ...lineup.host, sortOrder: 0, clock: this.clock, idGen: this.idGen,
    });
    const experts = lineup.experts.map((e: LineupGenerateResult["experts"][number], i: number) =>
      Participant.createExpert({
        discussionId: discussion.id,
        ...e, sortOrder: i + 1, clock: this.clock, idGen: this.idGen,
      }),
    );
    const participants = [host, ...experts];
    await this.participantRepo.saveMany(participants);

    return { discussion, participants };
  }
}
