/**
 * TC-VO-MC-01 ~ TC-VO-MC-04: MessageContent value object
 *
 * 对应 TEST_PLAN: Step 07, SPEC §11.4
 */

import { describe, it, expect } from "vitest";
import {
  MessageContent,
  MessageContentValidationError,
} from "../../../../src/domain/discussion/value_objects/message_content.js";

describe("MessageContent", () => {
  // TC-VO-MC-01
  it("throws for empty content", () => {
    expect(() => MessageContent.create("")).toThrow(MessageContentValidationError);
    expect(() => MessageContent.create("   ")).toThrow(MessageContentValidationError);
  });

  // TC-VO-MC-02
  it("throws for JSON content", () => {
    expect(() => MessageContent.create('{"text":"hello"}')).toThrow(MessageContentValidationError);
    expect(() => MessageContent.create('[{"role":"host"}]')).toThrow(MessageContentValidationError);
  });

  // TC-VO-MC-03
  it("throws for internal scheduling expressions", () => {
    expect(() => MessageContent.create("系统选择该专家发言")).toThrow(MessageContentValidationError);
    expect(() => MessageContent.create("我举手反驳")).toThrow(MessageContentValidationError);
    expect(() => MessageContent.create("hidden thought process: ...")).toThrow(MessageContentValidationError);
    expect(() => MessageContent.create("思维链推理中...")).toThrow(MessageContentValidationError);
  });

  // TC-VO-MC-04
  it("rejects expert content longer than two sentences", () => {
    const long = "第一句观点。第二句补充。第三句多余。";
    expect(() => MessageContent.createForExpert(long)).toThrow(MessageContentValidationError);
  });

  it("accepts 1-sentence expert content", () => {
    expect(MessageContent.createForExpert("AI 会改变初级岗位。").value)
      .toBe("AI 会改变初级岗位。");
  });

  it("accepts 2-sentence expert content", () => {
    expect(MessageContent.createForExpert("AI 会改变初级岗位。但创造力不可替代。").value)
      .toBe("AI 会改变初级岗位。但创造力不可替代。");
  });

  it("accepts normal host message", () => {
    const mc = MessageContent.create("欢迎来到今天的圆桌讨论。");
    expect(mc.value).toBe("欢迎来到今天的圆桌讨论。");
  });
});
