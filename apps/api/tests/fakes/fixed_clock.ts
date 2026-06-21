/**
 * FixedClock — 固定时间 Clock
 *
 * 测试用 Fake，总是返回构造时指定的固定时间。
 * 实现 ClockPort 接口。
 *
 * 对应 TEST_PLAN §10 Mock / Fake 策略 — ClockPort
 */
import type { ClockPort } from "../../src/application/discussion/ports/clock_port.js";

export class FixedClock implements ClockPort {
  private readonly frozen: Date;

  constructor(frozen: Date) {
    this.frozen = new Date(frozen.getTime());
  }

  now(): Date {
    // 每次返回新的 Date 实例，防止调用方修改内部状态
    return new Date(this.frozen.getTime());
  }
}
