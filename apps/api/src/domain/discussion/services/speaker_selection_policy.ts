/**
 * SpeakerSelectionPolicy — 发言选择策略领域服务
 *
 * 对应 SPEC FR-016/017/023, DOMAIN_MODEL §7, TEST_PLAN Step 10 + §5.5.1
 *
 * 对 LLM Orchestrator 决策进行硬规则兜底：
 * 1. nextSpeakerId 必须存在于当前 discussion 的 expert 列表中
 * 2. 同一 expert 不得连续 3 次发言
 * 3. 不应出现严格按阵容顺序的机械循环
 */

export interface SpeakerCheckResult {
  allowed: boolean;
  reason: "unknown_speaker" | "same_expert_three_times" | "strict_rotation" | "ok";
}

export class SpeakerSelectionPolicy {
  /**
   * @param expertIds - 当前 discussion 所有 expert 的 ID（按阵容展示顺序）
   * @param recentExpertSpeakerIds - 仅包含 expert 发言的最近序列（最近在尾部），不含 host
   * @param candidateNextSpeakerId - OrchestratorDecision 给出的下一位发言人
   */
  check(
    expertIds: string[],
    recentExpertSpeakerIds: string[],
    candidateNextSpeakerId: string,
  ): SpeakerCheckResult {
    // 1. unknown_speaker: candidate 不在当前 discussion experts 中
    if (!expertIds.includes(candidateNextSpeakerId)) {
      return { allowed: false, reason: "unknown_speaker" };
    }

    // 2. same_expert_three_times: 最近两条专家发言都来自同一专家且 candidate 仍是该专家
    const tail = recentExpertSpeakerIds.slice(-2);
    if (
      tail.length === 2 &&
      tail[0] === tail[1] &&
      tail[0] === candidateNextSpeakerId
    ) {
      return { allowed: false, reason: "same_expert_three_times" };
    }

    // 3. strict_rotation: 尾部形成完整阵容顺序循环的头部，candidate 是顺序下一位
    if (this._isStrictRotation(expertIds, recentExpertSpeakerIds, candidateNextSpeakerId)) {
      return { allowed: false, reason: "strict_rotation" };
    }

    return { allowed: true, reason: "ok" };
  }

  /**
   * 检测严格按阵容顺序的机械循环。
   *
   * 条件：`recentExpertSpeakerIds` 尾部已覆盖至少一轮完整循环的起始，
   * 即末尾是 [E1,E2,E3,E4,E1] 时，若 candidate 为 E2，则拒绝。
   *
   * 算法：找到 history 末尾在 lineup 中的位置，反向检查是否严格按 lineup 顺序。
   */
  private _isStrictRotation(
    lineup: string[],
    history: string[],
    candidate: string,
  ): boolean {
    if (history.length < lineup.length) return false;

    // 取尾部至少 lineup.length+1 条（需要看到一轮完整循环的开头重复）
    const tail = history.slice(-(lineup.length + 1));

    // 尾部第一个应等于尾部最后一个（周期重复标记）
    if (tail[0] !== tail[tail.length - 1]) return false;

    // 找到这个重复值在 lineup 中的位置
    const startIdx = lineup.indexOf(tail[0]);
    if (startIdx === -1) return false;

    // 验证尾部是否严格按 lineup 顺序（循环）
    for (let i = 0; i < tail.length; i++) {
      const expected = lineup[(startIdx + i) % lineup.length];
      if (tail[i] !== expected) return false;
    }

    // candidate 是按顺序的下一位
    const expectedNext = lineup[(startIdx + tail.length) % lineup.length];
    return candidate === expectedNext;
  }
}
