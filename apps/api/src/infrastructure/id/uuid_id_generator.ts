/**
 * UuidIdGenerator — UUID ID 生成器
 *
 * 真实实现，使用 crypto.randomUUID() 生成全局唯一 ID。
 * 实现 IdGeneratorPort 接口。
 *
 * 对应 DOMAIN_MODEL.md §13.6 Clock / IdGenerator 隔离
 */
import type { IdGeneratorPort } from "../../application/discussion/ports/id_generator_port.js";
import { randomUUID } from "node:crypto";

export class UuidIdGenerator implements IdGeneratorPort {
  next(): string {
    return randomUUID();
  }
}
