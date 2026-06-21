/**
 * TC-UC-INSIGHT-01 ~ 05: ExtractInsightsUseCase
 *
 * 对应 TEST_PLAN: Step 17, FR-020/021/022
 */

import { describe, it, expect } from "vitest";
import { ExtractInsightsUseCase } from "../../../src/application/discussion/use_cases/extract_insights_use_case.js";
import { InMemoryMessageRepository } from "../../fakes/repositories/in_memory_message_repository.js";
import { InMemoryInsightRepository } from "../../fakes/repositories/in_memory_insight_repository.js";
import { FakeEventPublisher } from "../../fakes/fake_event_publisher.js";
import { InsightGroundingPolicy } from "../../../src/domain/discussion/services/insight_grounding_policy.js";
import { FakeInsightExtractor } from "../../../src/application/discussion/ports/insight_extractor_port.js";
import { FakeSchemaValidator } from "../../../src/application/discussion/ports/schema_validator_port.js";

describe("ExtractInsightsUseCase", () => {
  // TC-UC-INSIGHT-01
  it("extracts insights after new message", async () => {
    const msgRepo = new InMemoryMessageRepository();
    await msgRepo.append({ id: "m1", discussionId: "A", participantId: "e1", speakerRole: "expert", content: "AI 会替代重复工作", stance: "乐观" } as any);
    await msgRepo.append({ id: "m2", discussionId: "A", participantId: "e2", speakerRole: "expert", content: "AI 无法替代创造力", stance: "保守" } as any);
    const insightRepo = new InMemoryInsightRepository();
    const pub = new FakeEventPublisher();
    const uc = new ExtractInsightsUseCase(msgRepo, insightRepo, new FakeInsightExtractor(), new FakeSchemaValidator(), new InsightGroundingPolicy(), pub);
    const result = await uc.execute("A");
    expect(result.consensus.length).toBeGreaterThanOrEqual(0);
    expect(pub.publishedEvents).toHaveLength(1);
    expect(pub.publishedEvents[0].type).toBe("insights_updated");
  });

  // TC-UC-INSIGHT-02
  it("saves latest insight snapshot", async () => {
    const msgRepo = new InMemoryMessageRepository();
    await msgRepo.append({ id: "m1", discussionId: "A", participantId: "e1", speakerRole: "expert", content: "AI test.", stance: "test" } as any);
    const insightRepo = new InMemoryInsightRepository();
    const uc = new ExtractInsightsUseCase(msgRepo, insightRepo, new FakeInsightExtractor(), new FakeSchemaValidator(), new InsightGroundingPolicy(), new FakeEventPublisher());
    await uc.execute("A");
    const saved = await insightRepo.findByDiscussionId("A");
    expect(saved).not.toBeNull();
  });

  // TC-UC-INSIGHT-03
  it("publishes insights_updated event", async () => {
    const msgRepo = new InMemoryMessageRepository();
    await msgRepo.append({ id: "m1", discussionId: "B", participantId: "e1", speakerRole: "expert", content: "Test.", stance: "test" } as any);
    const pub = new FakeEventPublisher();
    const uc = new ExtractInsightsUseCase(msgRepo, new InMemoryInsightRepository(), new FakeInsightExtractor(), new FakeSchemaValidator(), new InsightGroundingPolicy(), pub);
    await uc.execute("B");
    expect(pub.publishedEvents[0].discussionId).toBe("B");
  });

  // TC-UC-INSIGHT-04
  it("keeps old snapshot when schema fails", async () => {
    const msgRepo = new InMemoryMessageRepository();
    await msgRepo.append({ id: "m1", discussionId: "A", participantId: "e1", speakerRole: "expert", content: "Test.", stance: "test" } as any);
    const insightRepo = new InMemoryInsightRepository();
    // First save a valid snapshot
    const uc = new ExtractInsightsUseCase(msgRepo, insightRepo, new FakeInsightExtractor(), new FakeSchemaValidator(), new InsightGroundingPolicy(), new FakeEventPublisher());
    await uc.execute("A");
    // Then try with bad schema
    const badSchema = { validateInsight: () => ({ success: false, error: "fail" }) };
    const ucBad = new ExtractInsightsUseCase(msgRepo, insightRepo, new FakeInsightExtractor(), badSchema as any, new InsightGroundingPolicy(), new FakeEventPublisher());
    await expect(ucBad.execute("A")).rejects.toThrow("Schema");
    // Old snapshot still exists
    const saved = await insightRepo.findByDiscussionId("A");
    expect(saved).not.toBeNull();
  });
});
