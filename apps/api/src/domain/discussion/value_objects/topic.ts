/**
 * Topic — 讨论话题值对象
 *
 * 对应 SPEC.md FR-003、DOMAIN_MODEL.md §5
 *
 * 规则：
 * 1. 空字符串非法
 * 2. 纯空白非法
 * 3. 合法 topic 需要 trim
 * 4. 主题过短不写死强规则，标注待确认（SPEC 异常 12.2）
 */

import { DomainError } from "../errors/domain_error.js";

export class Topic {
  private constructor(public readonly value: string) {}

  static create(raw: string): Topic {
    const trimmed = raw.trim();

    if (trimmed.length === 0) {
      throw new TopicValidationError(
        "讨论话题不能为空，请输入讨论话题"
      );
    }

    return new Topic(trimmed);
  }

  equals(other: Topic): boolean {
    return this.value === other.value;
  }
}

/** 应用层应将此错误映射为 HTTP 400 */
export class TopicValidationError extends DomainError {
  constructor(message: string) {
    super(message, "TopicValidationError");
  }
}
