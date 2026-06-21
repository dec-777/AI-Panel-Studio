/**
 * TC-INF-001: can use FixedClock and DeterministicIdGenerator
 *
 * 对应 TEST_PLAN: Step 01
 * 验证测试基础设施 Fake 工具可用：
 * 1. FixedClock.now() 返回固定时间
 * 2. DeterministicIdGenerator.next() 按固定序列返回 ID
 * 3. 测试不依赖真实当前时间
 * 4. 测试不依赖随机 UUID
 */

import { describe, it, expect } from "vitest";
import { FixedClock } from "../fakes/fixed_clock.js";
import { DeterministicIdGenerator } from "../fakes/deterministic_id_generator.js";

describe("FixedClock", () => {
  it("returns the fixed time passed at construction", () => {
    const frozen = new Date("2026-06-21T12:00:00.000Z");
    const clock = new FixedClock(frozen);

    const result = clock.now();

    expect(result).toEqual(frozen);
  });

  it("returns the same time on every call", () => {
    const frozen = new Date("2026-06-21T12:00:00.000Z");
    const clock = new FixedClock(frozen);

    const first = clock.now();
    const second = clock.now();
    const third = clock.now();

    expect(first).toEqual(frozen);
    expect(second).toEqual(frozen);
    expect(third).toEqual(frozen);
  });

  it("does not depend on real current time", () => {
    const past = new Date("2020-01-01T00:00:00.000Z");
    const future = new Date("2030-12-31T23:59:59.000Z");

    const pastClock = new FixedClock(past);
    const futureClock = new FixedClock(future);

    // 每个 FixedClock 返回自己的时间，与真实当前时间无关
    expect(pastClock.now()).toEqual(past);
    expect(futureClock.now()).toEqual(future);
    // 两个时钟返回不同的时间
    expect(pastClock.now().getTime()).not.toBe(futureClock.now().getTime());
    // 两个时钟独立运作，互不影响
    expect(pastClock.now()).toEqual(past);
    expect(futureClock.now()).toEqual(future);
  });

  it("returns a new Date instance each call (immutability)", () => {
    const frozen = new Date("2026-06-21T12:00:00.000Z");
    const clock = new FixedClock(frozen);

    const first = clock.now();
    const second = clock.now();

    // 返回不同 Date 实例
    expect(first).not.toBe(second);
    // 但值相同
    expect(first.getTime()).toBe(second.getTime());
  });
});

describe("DeterministicIdGenerator", () => {
  it("returns sequential ids with a fixed prefix", () => {
    const gen = new DeterministicIdGenerator("test");

    expect(gen.next()).toBe("test_0001");
    expect(gen.next()).toBe("test_0002");
    expect(gen.next()).toBe("test_0003");
  });

  it("does not depend on random UUID generation", () => {
    const gen1 = new DeterministicIdGenerator("a");
    const gen2 = new DeterministicIdGenerator("a");

    // 相同前缀的两个生成器产生完全相同的序列
    expect(gen1.next()).toBe(gen2.next());
    expect(gen1.next()).toBe(gen2.next());
    expect(gen1.next()).toBe(gen2.next());
  });

  it("does not produce UUID-format output", () => {
    // UUID 格式: 8-4-4-4-12 十六进制字符（含连字符）
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const gen = new DeterministicIdGenerator("disc");

    for (let i = 0; i < 100; i++) {
      const id = gen.next();
      expect(id).not.toMatch(uuidPattern);
    }
  });

  it("isolates sequences by prefix", () => {
    const genA = new DeterministicIdGenerator("disc");
    const genB = new DeterministicIdGenerator("part");

    // 不同前缀的序列独立
    expect(genA.next()).toBe("disc_0001");
    expect(genB.next()).toBe("part_0001");
    expect(genA.next()).toBe("disc_0002");
  });

  it("uses the default prefix when none is provided", () => {
    const gen = new DeterministicIdGenerator();

    expect(gen.next()).toBe("id_0001");
    expect(gen.next()).toBe("id_0002");
  });

  it("zero-pads the counter to 4 digits", () => {
    const gen = new DeterministicIdGenerator("x");

    const ids: string[] = [];
    for (let i = 0; i < 15; i++) {
      ids.push(gen.next());
    }

    expect(ids[0]).toBe("x_0001");
    expect(ids[8]).toBe("x_0009");
    expect(ids[9]).toBe("x_0010");
    expect(ids[14]).toBe("x_0015");
  });
});
