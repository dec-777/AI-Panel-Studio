/**
 * TC-VO-PROFILE-01: ParticipantProfile value object
 *
 * 对应 TEST_PLAN: Step 04, FR-006/FR-007/FR-008
 */

import { describe, it, expect } from "vitest";
import {
  ParticipantProfileValidationError,
} from "../../../../src/domain/discussion/value_objects/participant_profile.js";

// ParticipantProfile 依赖 HexColor，但测试中只测字段完整性
// HexColor 的校验已在 hex_color.test.ts 中覆盖

describe("ParticipantProfile", () => {
  // TC-VO-PROFILE-01: rejects missing participant display fields
  // Note: ParticipantProfile 使用 HexColor.create 校验颜色，
  // 但字段非空校验是本测试的焦点

  it("accepts a complete profile via factory", async () => {
    // 动态导入以延迟到实现存在时再执行
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    const profile = ParticipantProfile.create({
      name: "周启明",
      profession: "AI 工程负责人",
      title: "技术乐观派",
      stance: "AI 将创造更多新岗位",
      color: "#2563EB",
    });
    expect(profile.name).toBe("周启明");
    expect(profile.profession).toBe("AI 工程负责人");
    expect(profile.title).toBe("技术乐观派");
    expect(profile.stance).toBe("AI 将创造更多新岗位");
    expect(profile.color).toBe("#2563EB");
  });

  it("rejects profile with missing name", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "",
        profession: "Engineer",
        title: "Title",
        stance: "Stance",
        color: "#2563EB",
      })
    ).toThrow(ParticipantProfileValidationError);
  });

  it("rejects profile with missing profession", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "Name",
        profession: "",
        title: "Title",
        stance: "Stance",
        color: "#2563EB",
      })
    ).toThrow(ParticipantProfileValidationError);
  });

  it("rejects profile with missing title", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "Name",
        profession: "Prof",
        title: "",
        stance: "Stance",
        color: "#2563EB",
      })
    ).toThrow(ParticipantProfileValidationError);
  });

  it("rejects profile with missing stance", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "Name",
        profession: "Prof",
        title: "Title",
        stance: "",
        color: "#2563EB",
      })
    ).toThrow(ParticipantProfileValidationError);
  });

  it("rejects profile with missing color", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "Name",
        profession: "Prof",
        title: "Title",
        stance: "Stance",
        color: "",
      })
    ).toThrow(ParticipantProfileValidationError);
  });

  it("rejects profile with invalid color", async () => {
    const { ParticipantProfile } = await import(
      "../../../../src/domain/discussion/value_objects/participant_profile.js"
    );
    expect(() =>
      ParticipantProfile.create({
        name: "Name",
        profession: "Prof",
        title: "Title",
        stance: "Stance",
        color: "blue",
      })
    ).toThrow(ParticipantProfileValidationError);
  });
});
