/**
 * InsightGroundingPolicy — 共识分歧 grounding 领域服务
 *
 * 对应 SPEC FR-020/021/022, DOMAIN_MODEL §7, TEST_PLAN Step 11 + §5.5.2
 *
 * 校验共识和分歧是否基于 transcript，不引入外部事实。
 * V1 使用简单关键词匹配 + 参与者计数，不做复杂 NLP。
 */

export interface TranscriptMessage {
  id: string;
  participantId: string;
  speakerRole: string;
  content: string;
  stance: string;
}

export interface CandidateInsight {
  content: string;
  relatedMessageIds?: string[];
}

export interface CandidateInsights {
  consensus: CandidateInsight[];
  disagreements: CandidateInsight[];
}

export interface AcceptedInsight {
  content: string;
  relatedMessageIds?: string[];
}

export interface RejectedInsight {
  content: string;
  reason: string;
}

export interface GroundingResult {
  accepted: AcceptedInsight[];
  rejected: RejectedInsight[];
}

export class InsightGroundingPolicy {
  check(
    transcript: TranscriptMessage[],
    insights: CandidateInsights,
  ): GroundingResult {
    const accepted: AcceptedInsight[] = [];
    const rejected: RejectedInsight[] = [];

    const nonHostMessages = transcript.filter(
      (t) => t.speakerRole !== "host",
    );

    // Process consensus
    for (const item of insights.consensus) {
      if (this._isGrounded(item, nonHostMessages, 1)) {
        accepted.push({ content: item.content, relatedMessageIds: item.relatedMessageIds });
      } else {
        rejected.push({
          content: item.content,
          reason: "共识缺乏 transcript 依据：需要至少 1 条非主持人发言作为支撑",
        });
      }
    }

    // Process disagreements
    for (const item of insights.disagreements) {
      if (this._isGrounded(item, nonHostMessages, 2)) {
        // Also check different participants
        if (this._hasDifferentParticipants(item, nonHostMessages)) {
          accepted.push({ content: item.content, relatedMessageIds: item.relatedMessageIds });
        } else {
          rejected.push({
            content: item.content,
            reason: "分歧缺乏观点冲突：需要至少 2 位不同参与者的发言",
          });
        }
      } else {
        rejected.push({
          content: item.content,
          reason: "分歧缺乏 transcript 依据：需要至少 2 条非主持人发言作为支撑",
        });
      }
    }

    return { accepted, rejected };
  }

  private _isGrounded(
    item: CandidateInsight,
    transcript: TranscriptMessage[],
    minCount: number,
  ): boolean {
    // If relatedMessageIds provided, all must exist
    if (item.relatedMessageIds && item.relatedMessageIds.length > 0) {
      const allExist = item.relatedMessageIds.every((id) =>
        transcript.some((t) => t.id === id),
      );
      return allExist && item.relatedMessageIds.length >= minCount;
    }

    // Simple keyword matching: split insight content into meaningful Chinese
    // words/phrases, then check if enough transcript messages contain them.
    // The split regex covers Chinese + English punctuation to avoid generating
    // overlong "keywords" that never match any transcript content.
    const keywords = item.content
      .replace(/[：；：;'""''「」『』【】（）\(\)，。！？,.!?\s]+/g, " ")
      .split(" ")
      .filter((k) => k.length >= 2);
    const matchedCount = transcript.filter((t) =>
      keywords.some((k) => t.content.includes(k)),
    ).length;

    return matchedCount >= minCount;
  }

  private _hasDifferentParticipants(
    item: CandidateInsight,
    transcript: TranscriptMessage[],
  ): boolean {
    if (item.relatedMessageIds && item.relatedMessageIds.length >= 2) {
      const participants = new Set(
        item.relatedMessageIds
          .map((id) => transcript.find((t) => t.id === id))
          .filter(Boolean)
          .map((t) => t!.participantId),
      );
      return participants.size >= 2;
    }
    // Without relatedMessageIds, check if there are at least 2 different
    // participants among messages matching the insight keywords
    const keywords = item.content
      .replace(/[：；：;'""''「」『』【】（）\(\)，。！？,.!?\s]+/g, " ")
      .split(" ")
      .filter((k) => k.length >= 2);
    const matchedParticipants = new Set(
      transcript
        .filter((t) => keywords.some((k) => t.content.includes(k)))
        .map((t) => t.participantId),
    );
    return matchedParticipants.size >= 2;
  }
}
