/**
 * TC-VO-COLOR-01 ~ TC-VO-COLOR-02: HexColor value object
 *
 * 对应 TEST_PLAN: Step 04, FR-008
 */

import { describe, it, expect } from "vitest";
import {
  HexColor,
  HexColorValidationError,
} from "../../../../src/domain/discussion/value_objects/hex_color.js";

describe("HexColor", () => {
  describe("accepts valid hex colors", () => {
    it("accepts standard 6-digit hex", () => {
      expect(HexColor.create("#2563EB").value).toBe("#2563EB");
    });

    it("accepts uppercase hex", () => {
      expect(HexColor.create("#FFFFFF").value).toBe("#FFFFFF");
    });

    it("accepts lowercase hex", () => {
      expect(HexColor.create("#7c3aed").value).toBe("#7c3aed");
    });

    it("accepts black and white", () => {
      expect(HexColor.create("#000000").value).toBe("#000000");
      expect(HexColor.create("#ffffff").value).toBe("#ffffff");
    });
  });

  describe("rejects invalid hex colors", () => {
    it("throws for color names", () => {
      expect(() => HexColor.create("blue")).toThrow(HexColorValidationError);
    });

    it("throws for missing hash", () => {
      expect(() => HexColor.create("2563EB")).toThrow(HexColorValidationError);
    });

    it("throws for too short", () => {
      expect(() => HexColor.create("#12")).toThrow(HexColorValidationError);
    });

    it("throws for too long", () => {
      expect(() => HexColor.create("#1234567")).toThrow(HexColorValidationError);
    });

    it("throws for empty string", () => {
      expect(() => HexColor.create("")).toThrow(HexColorValidationError);
    });

    it("throws for invalid characters", () => {
      expect(() => HexColor.create("#GGGGGG")).toThrow(HexColorValidationError);
    });
  });

  describe("value object semantics", () => {
    it("equals returns true for same color", () => {
      expect(HexColor.create("#2563EB").equals(HexColor.create("#2563EB"))).toBe(true);
    });

    it("equals returns false for different color", () => {
      expect(HexColor.create("#2563EB").equals(HexColor.create("#7C3AED"))).toBe(false);
    });
  });
});
