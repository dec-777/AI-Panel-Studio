/**
 * LineupValidationService — 嘉宾阵容校验领域服务
 *
 * 对应 SPEC FR-006~009, DOMAIN_MODEL §7, TEST_PLAN Step 08
 *
 * 规则：
 * 1. host 必须正好 1 个（不能为 null）
 * 2. experts 数量必须等于 expertCount
 * 3. 每个 participant 必须有完整字段（name/profession/title/stance/color）
 * 4. color 必须合法 hex
 */

import type { ExpertCount } from "../value_objects/expert_count.js";
import { HexColor } from "../value_objects/hex_color.js";

export interface LineupParticipant {
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export class LineupValidationService {
  validate(
    host: LineupParticipant | null,
    experts: LineupParticipant[],
    expertCount: ExpertCount,
  ): ValidationResult {
    // 1. host 必须存在且不能为 null
    if (!host) {
      return { ok: false, error: "主持人不能为空" };
    }
    if (!this._allFieldsComplete(host)) {
      return { ok: false, error: "主持人信息不完整" };
    }
    if (!this._isValidColor(host.color)) {
      return { ok: false, error: "主持人颜色格式不合法" };
    }

    // 2. experts 数量必须等于 expertCount
    if (experts.length !== expertCount.value) {
      return {
        ok: false,
        error: `专家数量不匹配：期望 ${expertCount.value} 位，实际 ${experts.length} 位`,
      };
    }

    // 3. 每位 expert 字段完整 + 颜色合法
    for (let i = 0; i < experts.length; i++) {
      const expert = experts[i];
      if (!this._allFieldsComplete(expert)) {
        return { ok: false, error: `第 ${i + 1} 位专家信息不完整` };
      }
      if (!this._isValidColor(expert.color)) {
        return { ok: false, error: `第 ${i + 1} 位专家颜色格式不合法` };
      }
    }

    return { ok: true };
  }

  private _allFieldsComplete(p: LineupParticipant): boolean {
    return (
      !!p.name?.trim() &&
      !!p.profession?.trim() &&
      !!p.title?.trim() &&
      !!p.stance?.trim() &&
      !!p.color?.trim()
    );
  }

  private _isValidColor(color: string): boolean {
    try {
      HexColor.create(color);
      return true;
    } catch {
      return false;
    }
  }
}
