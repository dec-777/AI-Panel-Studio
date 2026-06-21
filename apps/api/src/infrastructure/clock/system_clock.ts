/**
 * SystemClock — 系统时间 Clock
 *
 * 真实实现，返回系统当前时间。
 * 实现 ClockPort 接口。
 *
 * 对应 DOMAIN_MODEL.md §13.6 Clock / IdGenerator 隔离
 */
import type { ClockPort } from "../../application/discussion/ports/clock_port.js";

export class SystemClock implements ClockPort {
  now(): Date {
    return new Date();
  }
}
