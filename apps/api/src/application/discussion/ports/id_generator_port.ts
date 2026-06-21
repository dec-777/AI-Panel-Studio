/**
 * IdGeneratorPort — ID 生成抽象端口
 *
 * 用于隔离随机 UUID 生成，使测试可以使用 DeterministicIdGenerator。
 * 对应 DOMAIN_MODEL.md §13.6 Clock / IdGenerator 隔离
 */
export interface IdGeneratorPort {
  /** 返回下一个唯一 ID */
  next(): string;
}
