/**
 * TC-VO-PROFILE-01: ParticipantProfile value object
 *
 * 对应 TEST_PLAN: Step 04, FR-006/FR-007/FR-008
 */

import { describe, it, expect } from "vitest";
import {
  ParticipantProfile,
  ParticipantProfileValidationError,
} from "../../../../src/domain/discussion/value_objects/participant_profile.js";

describe("ParticipantProfile", () => {
  it("accepts a complete profile", () => {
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

  it("rejects profile with missing name", () => {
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

  it("rejects profile with missing profession", () => {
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

  it("rejects profile with missing title", () => {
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

  it("rejects profile with missing stance", () => {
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

  it("rejects profile with missing color", () => {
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

  it("rejects profile with invalid color", () => {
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

  it("equals reflects full field comparison", () => {
    const a = ParticipantProfile.create({
      name: "A", profession: "P", title: "T", stance: "S", color: "#111111",
    });
    const b = ParticipantProfile.create({
      name: "A", profession: "P", title: "T", stance: "S", color: "#111111",
    });
    const c = ParticipantProfile.create({
      name: "B", profession: "P", title: "T", stance: "S", color: "#111111",
    });
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
