/**
 * TC-DS-LVS-01 ~ 03, TC-FR009-01 ~ 02: LineupValidationService
 *
 * 对应 TEST_PLAN: Step 08, FR-006~009
 */

import { describe, it, expect } from "vitest";
import { LineupValidationService } from "../../../../src/domain/discussion/services/lineup_validation_service.js";
import { ExpertCount } from "../../../../src/domain/discussion/value_objects/expert_count.js";

const service = new LineupValidationService();

const validHost = { name: "林知远", profession: "主持人", title: "圆桌主持人", stance: "中立", color: "#7C3AED" };
const validExpert = { name: "周启明", profession: "AI 工程", title: "乐观派", stance: "AI 创造岗位", color: "#2563EB" };
const makeExperts = (n: number) => Array.from({ length: n }, (_, i) => ({
  name: `专家${i}`, profession: "职业", title: "头衔", stance: "立场", color: "#111111",
}));

describe("LineupValidationService", () => {
  // TC-DS-LVS-01
  it("accepts 1 host + N experts", () => {
    const ec = ExpertCount.create(3);
    const result = service.validate(validHost, makeExperts(3), ec);
    expect(result.ok).toBe(true);
  });

  it("rejects missing host (null)", () => {
    const ec = ExpertCount.create(2);
    const result = service.validate(null, makeExperts(2), ec);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("主持人");
  });

  // TC-DS-LVS-02
  it("rejects experts length mismatch", () => {
    const ec = ExpertCount.create(4);
    const result = service.validate(validHost, makeExperts(2), ec);
    expect(result.ok).toBe(false);
    expect(result.error).toContain("专家");
  });

  // TC-DS-LVS-03
  it("rejects missing fields in host", () => {
    const ec = ExpertCount.create(2);
    const result = service.validate(
      { name: "", profession: "", title: "", stance: "", color: "#7C3AED" },
      makeExperts(2), ec,
    );
    expect(result.ok).toBe(false);
  });

  it("rejects invalid color in expert", () => {
    const ec = ExpertCount.create(2);
    const bad = { name: "X", profession: "P", title: "T", stance: "S", color: "blue" };
    const result = service.validate(validHost, [bad, validExpert], ec);
    expect(result.ok).toBe(false);
  });

  // TC-FR009-01 / 02: non-json / missing fields rejection (same mechanism)
  it("rejects completely empty host with empty fields", () => {
    const ec = ExpertCount.create(2);
    const result = service.validate(
      { name: "", profession: "", title: "", stance: "", color: "" },
      [{ name: "", profession: "", title: "", stance: "", color: "" }],
      ec,
    );
    expect(result.ok).toBe(false);
  });

  // Valid edge cases
  it("accepts minimum 2 experts", () => {
    const ec = ExpertCount.create(2);
    expect(service.validate(validHost, makeExperts(2), ec).ok).toBe(true);
  });

  it("accepts maximum 6 experts", () => {
    const ec = ExpertCount.create(6);
    expect(service.validate(validHost, makeExperts(6), ec).ok).toBe(true);
  });
});
