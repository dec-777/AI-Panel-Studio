/**
 * TC-SHARED-001 ~ TC-SHARED-004: shared constants and types
 *
 * 对应 TEST_PLAN: Step 02
 * 验证共享包中的枚举和类型值稳定，避免魔法字符串散落：
 * 1. TC-SHARED-001: discussion status values are stable
 * 2. TC-SHARED-002: discussion phase values are stable
 * 3. TC-SHARED-003: participant role/status values are stable
 * 4. TC-SHARED-004: discussion event type values are stable
 */

import { describe, it, expect } from "vitest";
import {
  DiscussionStatus,
  DiscussionPhase,
  ParticipantRole,
  ParticipantStatus,
  DiscussionEventType,
} from "@ai-panel/shared";

// ---------- TC-SHARED-001 ----------

describe("DiscussionStatus", () => {
  it("contains exactly the four required status values", () => {
    const values = Object.values(DiscussionStatus);
    expect(values).toHaveLength(4);
    expect(values).toContain("preparing");
    expect(values).toContain("running");
    expect(values).toContain("ended");
    expect(values).toContain("failed");
  });

  it("is frozen and cannot be modified at runtime", () => {
    // TS const enum 或 as const 对象均不可在运行时修改
    expect(() => {
      (DiscussionStatus as Record<string, string>).preparing = "hacked";
    }).toThrow();
  });
});

// ---------- TC-SHARED-002 ----------

describe("DiscussionPhase", () => {
  it("contains exactly the six required phase values", () => {
    const values = Object.values(DiscussionPhase);
    expect(values).toHaveLength(6);
    expect(values).toContain("opening");
    expect(values).toContain("exploration");
    expect(values).toContain("debate");
    expect(values).toContain("synthesis");
    expect(values).toContain("closing");
    expect(values).toContain("ended");
  });

  it("is frozen and cannot be modified at runtime", () => {
    expect(() => {
      (DiscussionPhase as Record<string, string>).opening = "hacked";
    }).toThrow();
  });
});

// ---------- TC-SHARED-003 ----------

describe("ParticipantRole", () => {
  it("contains exactly host and expert", () => {
    const values = Object.values(ParticipantRole);
    expect(values).toHaveLength(2);
    expect(values).toContain("host");
    expect(values).toContain("expert");
  });

  it("is frozen and cannot be modified at runtime", () => {
    expect(() => {
      (ParticipantRole as Record<string, string>).host = "hacked";
    }).toThrow();
  });
});

describe("ParticipantStatus", () => {
  it("contains exactly idle, preparing, speaking", () => {
    const values = Object.values(ParticipantStatus);
    expect(values).toHaveLength(3);
    expect(values).toContain("idle");
    expect(values).toContain("preparing");
    expect(values).toContain("speaking");
  });

  it("is frozen and cannot be modified at runtime", () => {
    expect(() => {
      (ParticipantStatus as Record<string, string>).idle = "hacked";
    }).toThrow();
  });
});

// ---------- TC-SHARED-004 ----------

describe("DiscussionEventType", () => {
  it("contains exactly the eight required event type values", () => {
    const values = Object.values(DiscussionEventType);
    expect(values).toHaveLength(8);
    expect(values).toContain("discussion_started");
    expect(values).toContain("agent_status_update");
    expect(values).toContain("message_created");
    expect(values).toContain("insights_updated");
    expect(values).toContain("discussion_summary");
    expect(values).toContain("discussion_ended");
    expect(values).toContain("discussion_failed");
    expect(values).toContain("error");
  });

  it("is frozen and cannot be modified at runtime", () => {
    expect(() => {
      (DiscussionEventType as Record<string, string>).error = "hacked";
    }).toThrow();
  });
});
