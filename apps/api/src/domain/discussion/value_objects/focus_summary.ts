/**
 * FocusSummary — 公开关注点摘要值对象
 *
 * 对应 SPEC.md FR-018、DOMAIN_MODEL.md §5
 *
 * 规则：
 * 1. 可以为 null 或空（表示无公开关注点）
 * 2. 不得包含隐藏 chain-of-thought
 * 3. 不得描述内部调度理由
 * 4. 应控制为简短中文摘要
 */

/** 禁止出现在 focusSummary 中的关键词（隐藏推理/思维链/内部调度） */
const FORBIDDEN_PATTERNS = [
  /思维链/,
  /chain.of.thought/i,
  /thought.process/i,
  /隐藏推理/,
  /内部推理/,
  /系统选择.*发言/,
  /我举手/,
];

export class FocusSummary {
  private constructor(public readonly value: string | null) {}

  static create(raw: string | null): FocusSummary {
    if (raw === null || raw === undefined) {
      return new FocusSummary(null);
    }

    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return new FocusSummary(null);
    }

    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.test(trimmed)) {
        throw new FocusSummaryValidationError(
          "公开摘要不得包含隐藏推理或内部调度信息"
        );
      }
    }

    return new FocusSummary(trimmed);
  }

  equals(other: FocusSummary): boolean {
    return this.value === other.value;
  }
}

export class FocusSummaryValidationError extends Error {
  constructor(message: string) {
    super(message);
    Object.defineProperty(this, "name", {
      value: "FocusSummaryValidationError",
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
}
