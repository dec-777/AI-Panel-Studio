/**
 * 共享类型 — 基础 DTO 和通用类型定义
 *
 * 对应 SPEC.md §6 核心实体模型、DOMAIN_MODEL.md §2 通用语言
 * 详细实体接口将在 Schema 任务（Task 06）中完整定义。
 */

// 从 constants 中导出类型，方便统一引用
export type {
  DiscussionStatus,
  DiscussionPhase,
  ParticipantRole,
  ParticipantStatus,
  DiscussionEventType,
} from "./constants.js";
