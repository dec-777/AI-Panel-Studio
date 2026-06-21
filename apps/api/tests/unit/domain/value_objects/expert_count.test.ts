/**
 * TC-VO-EC-01 ~ TC-VO-EC-04: ExpertCount value object
 *
 * 对应 TEST_PLAN: Step 03, FR-004, FR-005
 * 验证专家人数默认值和 V1 范围校验：
 * 1. TC-VO-EC-01: 默认值为 4
 * 2. TC-VO-EC-02: 拒绝非整数
 * 3. TC-VO-EC-03: 拒绝小于最小值
 * 4. TC-VO-EC-04: 拒绝大于最大值
 */

import { describe, it, expect } from "vitest";
import {
  ExpertCount,
  ExpertCountValidationError,
} from "../../../../src/domain/discussion/value_objects/expert_count.js";

describe("ExpertCount", () => {
  // ---------- TC-VO-EC-01 ----------

  describe("default value", () => {
    it("defaults to 4 when no value is provided", () => {
      const ec = ExpertCount.create();
      expect(ec.value).toBe(4);
    });

    it("returns value 4 matching the SPEC default", () => {
      // SPEC FR-004: 专家人数默认值应为 4
      const ec = ExpertCount.create(undefined);
      expect(ec.value).toBe(4);
    });
  });

  // ---------- TC-VO-EC-02 ----------

  describe("rejects non-integer", () => {
    it("throws for floating point number", () => {
      expect(() => ExpertCount.create(3.5)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for NaN", () => {
      expect(() => ExpertCount.create(NaN)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for Infinity", () => {
      expect(() => ExpertCount.create(Infinity)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for string input (e.g. \"4\")", () => {
      // TEST_PLAN TC-VO-EC-04: "4" (string) 应被拒绝
      expect(() =>
        ExpertCount.create("4" as unknown as number)
      ).toThrow(ExpertCountValidationError);
    });
  });

  // ---------- TC-VO-EC-03 ----------

  describe("rejects below minimum", () => {
    it("throws for 0", () => {
      expect(() => ExpertCount.create(0)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for 1", () => {
      expect(() => ExpertCount.create(1)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for negative values", () => {
      expect(() => ExpertCount.create(-1)).toThrow(
        ExpertCountValidationError
      );
      expect(() => ExpertCount.create(-5)).toThrow(
        ExpertCountValidationError
      );
    });
  });

  // ---------- TC-VO-EC-04 ----------

  describe("rejects above maximum", () => {
    it("throws for 7", () => {
      expect(() => ExpertCount.create(7)).toThrow(
        ExpertCountValidationError
      );
    });

    it("throws for large values", () => {
      expect(() => ExpertCount.create(10)).toThrow(
        ExpertCountValidationError
      );
      expect(() => ExpertCount.create(100)).toThrow(
        ExpertCountValidationError
      );
    });
  });

  // ---------- valid range ----------

  describe("accepts valid values", () => {
    it("accepts minimum value 2", () => {
      expect(ExpertCount.create(2).value).toBe(2);
    });

    it("accepts default value 4", () => {
      expect(ExpertCount.create(4).value).toBe(4);
    });

    it("accepts maximum value 6", () => {
      expect(ExpertCount.create(6).value).toBe(6);
    });

    it("accepts all values in range 2-6", () => {
      for (let n = 2; n <= 6; n++) {
        expect(ExpertCount.create(n).value).toBe(n);
      }
    });
  });

  // ---------- immutability / equivalence ----------

  describe("value object semantics", () => {
    it("equals returns true for same count", () => {
      expect(ExpertCount.create(4).equals(ExpertCount.create(4))).toBe(true);
    });

    it("equals returns false for different count", () => {
      expect(ExpertCount.create(3).equals(ExpertCount.create(5))).toBe(false);
    });

    it("default-created and explicit 4 are equal", () => {
      expect(ExpertCount.create().equals(ExpertCount.create(4))).toBe(true);
    });
  });
});
