/**
 * DiscussionEndingPolicy — 讨论结束判定领域服务
 *
 * 对应 SPEC FR-023/024, DOMAIN_MODEL §7, TEST_PLAN Step 18
 * 纯领域策略，不依赖 Repository、LLM、SSE、Clock。
 */

import { DiscussionStatus } from "@ai-panel/shared";
import type { DiscussionSession } from "../entities/discussion_session.js";

export type EndTrigger = "auto" | "manual" | "orchestrator";

export interface EndCheckResult {
  shouldClose: boolean;
  reason?: string;
}

export class DiscussionEndingPolicy {
  /**
   * @param discussion 当前讨论
   * @param trigger 结束触发来源
   * @param maxMessages 自动结束消息上限（仅 auto 模式使用）
   */
  check(
    discussion: DiscussionSession,
    trigger: EndTrigger,
    maxMessages?: number,
  ): EndCheckResult {
    // ended / failed 后不再触发任何结束流程
    if (
      discussion.status === DiscussionStatus.ended ||
      discussion.status === DiscussionStatus.failed
    ) {
      return { shouldClose: false, reason: "讨论已处于终态" };
    }

    if (trigger === "manual") {
      if (discussion.status !== DiscussionStatus.running) {
        return { shouldClose: false, reason: "只有 running 状态才能手动结束" };
      }
      return { shouldClose: true, reason: "用户手动结束" };
    }

    if (trigger === "auto") {
      if (maxMessages !== undefined && discussion.messageCount >= maxMessages) {
        return { shouldClose: true, reason: `已达到最大发言数 ${maxMessages}` };
      }
      return { shouldClose: false, reason: "尚未达到自动结束条件" };
    }

    if (trigger === "orchestrator") {
      // OrchestratorDecision.shouldEnd=true 时触发
      return { shouldClose: true, reason: "Orchestrator 判断信息充分" };
    }

    return { shouldClose: false };
  }
}
