/**
 * HexColor — 十六进制颜色值对象
 *
 * 对应 SPEC.md FR-008、DOMAIN_MODEL.md §5
 */

import { DomainError } from "../errors/domain_error.js";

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

export class HexColorValidationError extends DomainError {
  constructor(message: string) {
    super(message, "HexColorValidationError");
  }
}
