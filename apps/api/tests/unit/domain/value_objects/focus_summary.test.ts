/**
 * TC-VO-FS-01 ~ TC-VO-FS-02: FocusSummary value object
 *
 * 对应 TEST_PLAN: Step 04, FR-018
 */

import { describe, it, expect } from "vitest";
import {
  FocusSummary,
  FocusSummaryValidationError,
} from "../../../../src/domain/discussion/value_objects/focus_summary.js";

describe("FocusSummary", () => {
  describe("accepts public focus summary", () => {
    it("accepts a normal Chinese summary", () => {
      const fs = FocusSummary.create("准备从教育培训成本角度补充");
      expect(fs.value).toBe("准备从教育培训成本角度补充");
    });

    it("accepts null for no focus", () => {
      const fs = FocusSummary.create(null);
      expect(fs.value).toBeNull();
    });

    it("accepts empty string as no focus", () => {
      const fs = FocusSummary.create("");
      expect(fs.value).toBeNull();
    });

    it("trims whitespace from summary", () => {
      const fs = FocusSummary.create("  准备发言  ");
      expect(fs.value).toBe("准备发言");
    });

    it("accepts a short valid summary", () => {
      expect(FocusSummary.create("补充观点").value).toBe("补充观点");
    });
  });

  describe("rejects hidden reasoning content", () => {
    it("throws for chain-of-thought marker", () => {
      expect(() => FocusSummary.create("我的思维链是...")).toThrow(
        FocusSummaryValidationError
      );
    });

    it("throws for hidden reasoning mention in Chinese", () => {
      expect(() =>
        FocusSummary.create("内部推理过程：这位专家应该...")
      ).toThrow(FocusSummaryValidationError);
    });

    it("throws for thinking process mention", () => {
      expect(() =>
        FocusSummary.create("my thought process: this expert should...")
      ).toThrow(FocusSummaryValidationError);
    });

    it("throws for scheduling expression", () => {
      expect(() =>
        FocusSummary.create("系统选择该专家发言")
      ).toThrow(FocusSummaryValidationError);
    });

    it("throws for internal dispatch expression", () => {
      expect(() =>
        FocusSummary.create("内部调度决定跳过该专家")
      ).toThrow(FocusSummaryValidationError);
    });

    it("throws for system dispatch expression", () => {
      expect(() =>
        FocusSummary.create("系统调度该专家继续发言")
      ).toThrow(FocusSummaryValidationError);
    });
  });

  describe("value object semantics", () => {
    it("equals returns true for same summary", () => {
      expect(
        FocusSummary.create("补充").equals(FocusSummary.create("补充"))
      ).toBe(true);
    });

    it("both null summaries are equal", () => {
      expect(
        FocusSummary.create(null).equals(FocusSummary.create(null))
      ).toBe(true);
    });
  });
});
