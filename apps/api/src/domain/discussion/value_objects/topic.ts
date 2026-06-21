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
export class Topic {
  private constructor(public readonly value: string) {}

  /**
   * 创建 Topic 值对象。
   * @throws {TopicValidationError} 当 topic 为空或纯空白时
   */
  static create(raw: string): Topic {
    const trimmed = raw.trim();

    if (trimmed.length === 0) {
      throw new TopicValidationError(
        "讨论话题不能为空，请输入讨论话题"
      );
    }

    return new Topic(trimmed);
  }

  /** 值对象等价比较 */
  equals(other: Topic): boolean {
    return this.value === other.value;
  }
}

/**
 * TopicValidationError — Topic 校验失败领域错误
 *
 * 应用层应将此错误映射为 HTTP 400
 */
export class TopicValidationError extends Error {
  constructor(message: string) {
    super(message);
    // name 设为不可枚举，与原生 Error 子类行为一致
    Object.defineProperty(this, "name", {
      value: "TopicValidationError",
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
}
