/**
 * LLM 输出 Schema 契约 + API DTO Schema
 *
 * 对应 SPEC §6.6~§6.8, §19.1~§19.5, IMPLEMENTATION_PLAN Task 06
 * Schema 只校验 JSON 结构。业务语义（host 数量、颜色合法性等）由领域服务校验。
 */

import { z } from "zod";

// ─── 嘉宾阵容 ──────────────────────────────────

const HexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "必须是 #RRGGBB 格式");

export const GeneratedParticipantSchema = z.object({
  name: z.string().min(1, "姓名不能为空"),
  profession: z.string().min(1, "职业不能为空"),
  title: z.string().min(1, "Title 不能为空"),
  stance: z.string().min(1, "立场不能为空"),
  color: HexColorSchema,
});

export const LineupGenerationResultSchema = z.object({
  host: GeneratedParticipantSchema,
  experts: z.array(GeneratedParticipantSchema),
});

// ─── Orchestrator 决策 ─────────────────────────

const ActionEnum = z.enum([
  "host_opening",
  "host_follow_up",
  "expert_reply",
  "expert_supplement",
  "expert_refute",
  "host_synthesis",
  "host_summary",
  "end_discussion",
]);

export const OrchestratorDecisionSchema = z.object({
  nextSpeakerId: z.string().min(1).nullable(),
  action: ActionEnum,
  reasonPublic: z.string().min(1),
  shouldEnd: z.boolean(),
});

// ─── Insight 提炼 ──────────────────────────────

export const InsightExtractionResultSchema = z.object({
  consensus: z.array(z.string()),
  disagreements: z.array(z.string()),
});

// ─── API Request DTO ──────────────────────────

export const CreateDiscussionSchema = z.object({
  topic: z.string().min(1, "讨论话题不能为空"),
  // 范围 2-6 由 ExpertCount 领域值对象校验，Schema 只保证结构（整数）
  expertCount: z.number().int().optional(),
});

export const StartDiscussionSchema = z.object({});

export const EndDiscussionSchema = z.object({
  reason: z.string().optional(),
});
