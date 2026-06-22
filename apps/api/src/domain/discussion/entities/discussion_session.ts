/**
 * DiscussionSession — 讨论会话实体（聚合根）
 *
 * 对应 SPEC §6.1, §10, DOMAIN_MODEL §4
 * 管理讨论生命周期：preparing → running → ended/failed
 */

import {
  DiscussionStatus,
  DiscussionPhase,
} from "@ai-panel/shared";
import type { ClockPort } from "../../../application/discussion/ports/clock_port.js";
import type { IdGeneratorPort } from "../../../application/discussion/ports/id_generator_port.js";
import { DomainError } from "../errors/domain_error.js";

export interface CreateDiscussionInput {
  topic: string;
  expertCount: number;
  clock: ClockPort;
  idGen: IdGeneratorPort;
}

export class DiscussionSession {
  public readonly id: string;
  public readonly topic: string;
  public readonly expertCount: number;
  public status: DiscussionStatus;
  public phase: DiscussionPhase | null;
  public messageCount: number;
  public readonly createdAt: Date;
  public updatedAt: Date;
  public errorMessage: string | null;

  private constructor(input: CreateDiscussionInput) {
    this.id = input.idGen.next();
    this.topic = input.topic;
    this.expertCount = input.expertCount;
    this.status = DiscussionStatus.preparing;
    this.phase = null;
    this.messageCount = 0;
    this.createdAt = input.clock.now();
    this.updatedAt = input.clock.now();
    this.errorMessage = null;
  }

  static create(input: CreateDiscussionInput): DiscussionSession {
    return new DiscussionSession(input);
  }

  static reconstitute(data: {
    id: string; topic: string; expertCount: number; status: DiscussionStatus;
    phase: DiscussionPhase | null; messageCount: number;
    createdAt: string; updatedAt: string; errorMessage: string | null;
  }): DiscussionSession {
    const i = Object.create(DiscussionSession.prototype) as any;
    i.id = data.id; i.topic = data.topic; i.expertCount = data.expertCount;
    i.status = data.status; i.phase = data.phase; i.messageCount = data.messageCount;
    i.createdAt = new Date(data.createdAt); i.updatedAt = new Date(data.updatedAt);
    i.errorMessage = data.errorMessage; return i;
  }

  start(clock: ClockPort): void {
    if (this.status !== DiscussionStatus.preparing) {
      throw new DiscussionStateError(
        `只有 preparing 状态的讨论才能启动，当前状态：${this.status}`
      );
    }
    this.status = DiscussionStatus.running;
    this.phase = DiscussionPhase.opening;
    this.updatedAt = clock.now();
  }

  markEnded(clock: ClockPort): void {
    this.status = DiscussionStatus.ended;
    this.phase = DiscussionPhase.ended;
    this.updatedAt = clock.now();
  }

  markFailed(errorMessage: string, clock: ClockPort): void {
    this.status = DiscussionStatus.failed;
    this.errorMessage = errorMessage;
    this.updatedAt = clock.now();
  }

  incrementMessageCount(): void {
    if (this.status !== DiscussionStatus.running) {
      throw new DiscussionStateError(
        `只有 running 状态的讨论才能增加发言计数，当前状态：${this.status}`
      );
    }
    this.messageCount++;
  }

  changePhase(phase: DiscussionPhase, clock: ClockPort): void {
    this.phase = phase;
    this.updatedAt = clock.now();
  }
}

export class DiscussionStateError extends DomainError {
  constructor(message: string) {
    super(message, "DiscussionStateError");
  }
}
