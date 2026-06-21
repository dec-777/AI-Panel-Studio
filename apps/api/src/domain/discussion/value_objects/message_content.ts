/**
 * MessageContent — 发言内容值对象
 *
 * 对应 SPEC §11.4, DOMAIN_MODEL §5, FR-015/016/019
 *
 * 规则：非空、非JSON、无内部调度表达、expert 1-2句
 */

import { DomainError } from "../errors/domain_error.js";

const JSON_LIKE = /^\s*[\[{]/;
const FORBIDDEN_CONTENT = [
  /系统选择.*发言/,
  /我举手/,
  /hidden.thought/i,
  /思维链/,
  /chain.of.thought/i,
  /内部调度/,
];

export class MessageContent {
  private constructor(public readonly value: string) {}

  static create(raw: string): MessageContent {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new MessageContentValidationError("发言内容不能为空");
    }
    MessageContent._validateCommon(trimmed);
    return new MessageContent(trimmed);
  }

  static createForExpert(raw: string): MessageContent {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      throw new MessageContentValidationError("专家发言内容不能为空");
    }
    MessageContent._validateCommon(trimmed);

    // expert 控制在 1-2 句（以 。！？.!? 为句末标记）
    const sentences = trimmed.split(/[。！？.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length > 2) {
      throw new MessageContentValidationError(
        `专家发言应控制在 1 到 2 句，当前为 ${sentences.length} 句`
      );
    }
    return new MessageContent(trimmed);
  }

  private static _validateCommon(text: string): void {
    if (JSON_LIKE.test(text)) {
      throw new MessageContentValidationError("发言内容不能是 JSON 格式");
    }
    for (const pattern of FORBIDDEN_CONTENT) {
      if (pattern.test(text)) {
        throw new MessageContentValidationError("发言内容不得包含内部调度或隐藏推理表达");
      }
    }
  }

  equals(other: MessageContent): boolean {
    return this.value === other.value;
  }
}

export class MessageContentValidationError extends DomainError {
  constructor(message: string) {
    super(message, "MessageContentValidationError");
  }
}
