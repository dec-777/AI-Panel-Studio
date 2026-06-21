/**
 * ExpertCount — 专家人数值对象
 *
 * 对应 SPEC.md FR-004、FR-005，DOMAIN_MODEL.md §5
 *
 * 规则：
 * 1. 默认值为 4
 * 2. 必须为整数
 * 3. V1 合法范围 2-6，可配置
 * 4. 非整数、过小、过大均为领域错误
 */

import { DomainError } from "../errors/domain_error.js";

/** V1 专家人数可配置范围 */
export const EXPERT_COUNT_MIN = 2;
export const EXPERT_COUNT_MAX = 6;
export const EXPERT_COUNT_DEFAULT = 4;

export class ExpertCount {
  private constructor(public readonly value: number) {}

  static create(raw?: number): ExpertCount {
    const value = raw ?? EXPERT_COUNT_DEFAULT;

    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new ExpertCountValidationError(
        `专家人数必须为整数，当前值：${value}`
      );
    }

    if (value < EXPERT_COUNT_MIN) {
      throw new ExpertCountValidationError(
        `专家人数不能少于 ${EXPERT_COUNT_MIN}，请选择 ${EXPERT_COUNT_MIN} 到 ${EXPERT_COUNT_MAX} 位专家`
      );
    }

    if (value > EXPERT_COUNT_MAX) {
      throw new ExpertCountValidationError(
        `专家人数不能超过 ${EXPERT_COUNT_MAX}，请选择 ${EXPERT_COUNT_MIN} 到 ${EXPERT_COUNT_MAX} 位专家`
      );
    }

    return new ExpertCount(value);
  }

  equals(other: ExpertCount): boolean {
    return this.value === other.value;
  }
}

/** 应用层应将此错误映射为 HTTP 400 */
export class ExpertCountValidationError extends DomainError {
  constructor(message: string) {
    super(message, "ExpertCountValidationError");
  }
}
