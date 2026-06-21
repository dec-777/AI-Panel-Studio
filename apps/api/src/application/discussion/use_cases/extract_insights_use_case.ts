/**
 * ExtractInsightsUseCase — 从 transcript 提炼共识与分歧
 *
 * 对应 SPEC FR-020/021/022, DOMAIN_MODEL §9, TEST_PLAN Step 17
 */

import { InsightGroundingPolicy } from "../../../domain/discussion/services/insight_grounding_policy.js";
import type { Message } from "../../../domain/discussion/entities/message.js";
import type { EventPublisherPort } from "../ports/event_publisher_port.js";
import type { InsightExtractorPort } from "../ports/insight_extractor_port.js";
import type { SchemaValidatorPort } from "../ports/schema_validator_port.js";

export class ExtractInsightsUseCase {
  constructor(
    private readonly messageRepo: { findByDiscussionId(id: string): Promise<Message[]> },
    private readonly insightRepo: { replaceForDiscussion(did: string, consensus: any[], disagreements: any[]): Promise<void>; findByDiscussionId(did: string): Promise<any> },
    private readonly insightExtractor: InsightExtractorPort,
    private readonly schemaValidator: SchemaValidatorPort & { validateInsight?(data: unknown): { success: boolean; error?: string } },
    private readonly groundingPolicy: InsightGroundingPolicy,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(discussionId: string): Promise<{ consensus: string[]; disagreements: string[] }> {
    const messages = await this.messageRepo.findByDiscussionId(discussionId);
    const transcript = messages.map(m => ({
      id: m.id, participantId: m.participantId, speakerRole: m.speakerRole, speakerName: (m as any).speakerName ?? "", content: m.content, stance: (m as any).stance ?? "",
    }));

    const raw = await this.insightExtractor.extract(transcript);

    // Schema validation
    const schemaFn = this.schemaValidator.validateInsight ?? (() => ({ success: true }));
    const schemaResult = schemaFn(raw);
    if (!schemaResult.success) throw new Error(`Schema 校验失败：${schemaResult.error}`);

    // Grounding check
    const grounded = this.groundingPolicy.check(transcript, {
      consensus: raw.consensus.map(c => ({ content: c })),
      disagreements: raw.disagreements.map(d => ({ content: d })),
    });

    const consensus = grounded.accepted.filter(a => raw.consensus.includes(a.content)).map(a => a.content);
    const disagreements = grounded.accepted.filter(a => raw.disagreements.includes(a.content)).map(a => a.content);

    // Save latest snapshot
    await this.insightRepo.replaceForDiscussion(discussionId,
      consensus.map((c, i) => ({ id: `${discussionId}_cons_${i}`, content: c })),
      disagreements.map((d, i) => ({ id: `${discussionId}_dis_${i}`, content: d })),
    );

    // Publish event
    await this.eventPublisher.publish(discussionId, {
      id: `evt_${discussionId}_insight`, discussionId,
      type: "insights_updated", payload: { consensus, disagreements },
      createdAt: new Date().toISOString(),
    });

    return { consensus, disagreements };
  }
}
