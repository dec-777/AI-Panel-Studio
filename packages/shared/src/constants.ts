/**
 * 共享常量 — 讨论、参与者、事件的状态枚举
 *
 * 对应 SPEC.md §6 核心实体模型、DOMAIN_MODEL.md §2 通用语言
 * 所有状态枚举集中管理，避免散落魔法字符串。
 */

/**
 * DiscussionStatus — 讨论生命周期状态
 * SPEC §6.1, §10.2: preparing | running | ended | failed
 */
export const DiscussionStatus = Object.freeze({
  preparing: "preparing",
  running: "running",
  ended: "ended",
  failed: "failed",
} as const);

export type DiscussionStatus =
  (typeof DiscussionStatus)[keyof typeof DiscussionStatus];

/**
 * DiscussionPhase — 讨论内部推进阶段
 * SPEC §6.1, §10.4: opening | exploration | debate | synthesis | closing | ended
 */
export const DiscussionPhase = Object.freeze({
  opening: "opening",
  exploration: "exploration",
  debate: "debate",
  synthesis: "synthesis",
  closing: "closing",
  ended: "ended",
} as const);

export type DiscussionPhase =
  (typeof DiscussionPhase)[keyof typeof DiscussionPhase];

/**
 * ParticipantRole — 参与者角色
 * SPEC §6.2: host | expert
 */
export const ParticipantRole = Object.freeze({
  host: "host",
  expert: "expert",
} as const);

export type ParticipantRole =
  (typeof ParticipantRole)[keyof typeof ParticipantRole];

/**
 * ParticipantStatus — 参与者当前状态
 * SPEC §6.2, §10.5: idle | preparing | speaking
 */
export const ParticipantStatus = Object.freeze({
  idle: "idle",
  preparing: "preparing",
  speaking: "speaking",
} as const);

export type ParticipantStatus =
  (typeof ParticipantStatus)[keyof typeof ParticipantStatus];

/**
 * DiscussionEventType — 讨论事件类型
 * SPEC §6.5, §8.5: 8 种 SSE 事件类型
 */
export const DiscussionEventType = Object.freeze({
  discussion_started: "discussion_started",
  agent_status_update: "agent_status_update",
  message_created: "message_created",
  insights_updated: "insights_updated",
  discussion_summary: "discussion_summary",
  discussion_ended: "discussion_ended",
  discussion_failed: "discussion_failed",
  error: "error",
} as const);

export type DiscussionEventType =
  (typeof DiscussionEventType)[keyof typeof DiscussionEventType];
