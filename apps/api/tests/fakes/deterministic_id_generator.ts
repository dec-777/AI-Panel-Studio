/**
 * DeterministicIdGenerator — 确定性 ID 生成器
 *
 * 测试用 Fake，按固定序列生成可预测的 ID。
 * 实现 IdGeneratorPort 接口。
 *
 * 格式：{prefix}_{counter}
 * - prefix: 可自定义前缀，默认 "id"
 * - counter: 从 1 开始递增，零填充至 4 位
 *
 * 对应 TEST_PLAN §10 Mock / Fake 策略 — IdGeneratorPort
 */
import type { IdGeneratorPort } from "../../src/application/discussion/ports/id_generator_port.js";

export class DeterministicIdGenerator implements IdGeneratorPort {
  private counter = 0;
  private readonly prefix: string;

  constructor(prefix: string = "id") {
    this.prefix = prefix;
  }

  next(): string {
    this.counter++;
    return `${this.prefix}_${String(this.counter).padStart(4, "0")}`;
  }

  advancePast(maxId?: string | null): void {
    if (!maxId) return;
    const m = maxId.match(/^(\w+)_(\d+)$/);
    if (m && m[1] === this.prefix) { const n = parseInt(m[2], 10); if (n >= this.counter) this.counter = n; }
  }
}
