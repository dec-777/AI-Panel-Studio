/**
 * DiscussionStartPolicy — 讨论启动策略领域服务
 *
 * 对应 SPEC FR-011, DOMAIN_MODEL §7, TEST_PLAN Step 09
 * 校验 discussion 是否满足从 preparing 进入 running 的条件。
 */

import { DiscussionStatus, ParticipantRole } from "@ai-panel/shared";
import type { DiscussionSession } from "../entities/discussion_session.js";
import type { Participant } from "../entities/participant.js";

export interface StartCheckResult {
  allowed: boolean;
  reason?: string;
}

export class DiscussionStartPolicy {
  check(
    discussion: DiscussionSession,
    participants: Participant[],
  ): StartCheckResult {
    // 1. 必须是 preparing 状态
    if (discussion.status !== DiscussionStatus.preparing) {
      return {
        allowed: false,
        reason: `讨论状态必须为 preparing 才能启动，当前状态：${discussion.status}`,
      };
    }

    // 2. 所有参与者必须属于同一 discussion
    const foreign = participants.filter(
      (p) => p.discussionId !== discussion.id,
    );
    if (foreign.length > 0) {
      return {
        allowed: false,
        reason: `存在不属于当前讨论的参与者`,
      };
    }

    // 3. 必须有且仅有 1 位主持人
    const hosts = participants.filter(
      (p) => p.role === ParticipantRole.host,
    );
    if (hosts.length !== 1) {
      return {
        allowed: false,
        reason: `必须恰好有 1 位主持人，当前：${hosts.length} 位`,
      };
    }

    // 4. expert 数量必须等于 discussion.expertCount
    const experts = participants.filter(
      (p) => p.role === ParticipantRole.expert,
    );
    if (experts.length !== discussion.expertCount) {
      return {
        allowed: false,
        reason: `专家数量不匹配：期望 ${discussion.expertCount} 位，实际 ${experts.length} 位`,
      };
    }

    return { allowed: true };
  }
}
