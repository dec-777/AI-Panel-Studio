/**
 * DomainError — 领域错误基类
 *
 * 所有领域校验错误继承此类，统一管理 name 属性（不可枚举）。
 * 应用层检测 instanceof DomainError 即可统一映射为 4xx。
 */
export class DomainError extends Error {
  constructor(message: string, errorName: string) {
    super(message);
    Object.defineProperty(this, "name", {
      value: errorName,
      enumerable: false,
      configurable: true,
      writable: true,
    });
  }
}
