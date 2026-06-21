/**
 * ParticipantProfile — 嘉宾展示身份信息值对象
 *
 * 对应 SPEC.md FR-006/FR-007/FR-008、DOMAIN_MODEL.md §5
 *
 * 规则：
 * 1. name、profession、title、stance、color 必须非空
 * 2. color 通过 HexColor 校验
 * 3. 不保存模型解释文字
 */

import { HexColor, HexColorValidationError } from "./hex_color.js";

export interface ParticipantProfileInput {
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
}

export class ParticipantProfile {
  public readonly name: string;
  public readonly profession: string;
  public readonly title: string;
  public readonly stance: string;
  public readonly color: string;

  private constructor(input: ParticipantProfileInput) {
    this.name = input.name;
    this.profession = input.profession;
    this.title = input.title;
    this.stance = input.stance;
    this.color = input.color;
  }

  static create(input: ParticipantProfileInput): ParticipantProfile {
    if (!input.name?.trim()) {
      throw new ParticipantProfileValidationError("嘉宾姓名不能为空");
    }
    if (!input.profession?.trim()) {
      throw new ParticipantProfileValidationError("嘉宾职业不能为空");
    }
    if (!input.title?.trim()) {
      throw new ParticipantProfileValidationError("嘉宾 Title 不能为空");
    }
    if (!input.stance?.trim()) {
      throw new ParticipantProfileValidationError("嘉宾立场不能为空");
    }
    // 颜色委托给 HexColor 校验，失败时包装为 ParticipantProfileValidationError
    let color: HexColor;
    try {
      color = HexColor.create(input.color);
    } catch (e) {
      if (e instanceof HexColorValidationError) {
        throw new ParticipantProfileValidationError(e.message);
      }
      throw e;
    }

    return new ParticipantProfile({
      name: input.name.trim(),
      profession: input.profession.trim(),
      title: input.title.trim(),
      stance: input.stance.trim(),
      color: color.value,
    });
  }

  equals(other: ParticipantProfile): boolean {
    return (
      this.name === other.name &&
      this.profession === other.profession &&
      this.title === other.title &&
      this.stance === other.stance &&
      this.color === other.color
    );
  }
}

export class ParticipantProfileValidationError extends Error {
  constructor(message: string) {
    super(message);
    Object.defineProperty(this, "name", {
      value: "ParticipantProfileValidationError",
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
}
