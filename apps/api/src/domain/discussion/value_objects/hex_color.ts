/**
 * HexColor — 十六进制颜色值对象
 *
 * 对应 SPEC.md FR-008、DOMAIN_MODEL.md §5
 *
 * 规则：
 * 1. 必须为合法十六进制颜色格式 #RRGGBB
 * 2. 不判断颜色是否美观或重复（后续需求）
 */

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export class HexColor {
  private constructor(public readonly value: string) {}

  static create(raw: string): HexColor {
    if (!raw || !HEX_COLOR_PATTERN.test(raw)) {
      throw new HexColorValidationError(
        `颜色格式不合法：${raw}，请使用 #RRGGBB 格式`
      );
    }
    return new HexColor(raw);
  }

  equals(other: HexColor): boolean {
    return this.value === other.value;
  }
}

export class HexColorValidationError extends Error {
  constructor(message: string) {
    super(message);
    Object.defineProperty(this, "name", {
      value: "HexColorValidationError",
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
}
