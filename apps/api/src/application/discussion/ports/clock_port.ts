/**
 * ClockPort — 时间抽象端口
 *
 * 用于隔离真实系统时间，使测试可以使用 FixedClock。
 * 对应 DOMAIN_MODEL.md §13.6 Clock / IdGenerator 隔离
 */
export interface ClockPort {
  /** 返回当前时间 */
  now(): Date;
}
