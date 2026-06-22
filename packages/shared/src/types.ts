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

// ── API 响应 DTO（前后端契约基线）──

/** GET /discussions 单条讨论 */
export interface DiscussionItemDTO {
  id: string;
  topic: string;
  expertCount: number;
  status: string;
  phase: string | null;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  errorMessage?: string | null;
}

/** POST /discussions 和 GET /discussions/:id 的参与者 */
export interface ParticipantDTO {
  id: string;
  role: string;
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
  status: string;
}

/** GET /discussions/:id/messages 的单条消息 */
export interface MessageDTO {
  id: string;
  discussionId: string;
  participantId: string;
  speakerRole: string;
  speakerName: string;
  speakerTitle: string;
  speakerProfession?: string;
  color: string;
  content: string;
  createdAt: string;
}

/** GET /discussions/:id/insights */
export interface InsightsDTO {
  consensus: string[];
  disagreements: string[];
}

/** 统一错误响应 */
export interface ApiErrorDTO {
  success: false;
  error: string;
}
