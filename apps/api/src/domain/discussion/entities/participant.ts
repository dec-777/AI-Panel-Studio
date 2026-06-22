/**
 * Participant — 参与者实体（主持人和专家的统一模型）
 *
 * 对应 SPEC §6.2, §10.5, DOMAIN_MODEL §4
 * 状态机：idle → preparing → speaking → idle（preparing 也可回 idle）
 */

import {
  ParticipantRole,
  ParticipantStatus,
} from "@ai-panel/shared";
import type { ClockPort } from "../../../application/discussion/ports/clock_port.js";
import type { IdGeneratorPort } from "../../../application/discussion/ports/id_generator_port.js";
import { DomainError } from "../errors/domain_error.js";
import type { FocusSummary } from "../value_objects/focus_summary.js";

export interface CreateParticipantInput {
  discussionId: string;
  role: ParticipantRole;
  name: string;
  profession: string;
  title: string;
  stance: string;
  color: string;
  sortOrder: number;
  clock: ClockPort;
  idGen: IdGeneratorPort;
}

export class Participant {
  public readonly id: string;
  public readonly discussionId: string;
  public readonly role: ParticipantRole;
  public readonly name: string;
  public readonly profession: string;
  public readonly title: string;
  public readonly stance: string;
  public readonly color: string;
  public status: ParticipantStatus;
  public focusSummary: string | null;
  public readonly sortOrder: number;
  public readonly createdAt: Date;
  public updatedAt: Date;

  private constructor(input: CreateParticipantInput) {
    this.id = input.idGen.next();
    this.discussionId = input.discussionId;
    this.role = input.role;
    this.name = input.name;
    this.profession = input.profession;
    this.title = input.title;
    this.stance = input.stance;
    this.color = input.color;
    this.status = ParticipantStatus.idle;
    this.focusSummary = null;
    this.sortOrder = input.sortOrder;
    this.createdAt = input.clock.now();
    this.updatedAt = input.clock.now();
  }

  static createHost(input: Omit<CreateParticipantInput, "role">): Participant {
    return new Participant({ ...input, role: ParticipantRole.host });
  }

  static createExpert(input: Omit<CreateParticipantInput, "role">): Participant {
    return new Participant({ ...input, role: ParticipantRole.expert });
  }

  static reconstitute(data: {
    id: string; discussionId: string; role: ParticipantRole; name: string;
    profession: string; title: string; stance: string; color: string;
    status: ParticipantStatus; focusSummary: string | null; sortOrder: number;
    createdAt: string; updatedAt: string | null;
  }): Participant {
    const i = Object.create(Participant.prototype) as any;
    i.id = data.id; i.discussionId = data.discussionId; i.role = data.role;
    i.name = data.name; i.profession = data.profession; i.title = data.title;
    i.stance = data.stance; i.color = data.color; i.status = data.status;
    i.focusSummary = data.focusSummary; i.sortOrder = data.sortOrder;
    i.createdAt = new Date(data.createdAt);
    i.updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date(data.createdAt);
    return i;
  }

  markPreparing(clock: ClockPort): void {
    if (this.status !== ParticipantStatus.idle) {
      throw new ParticipantStateError(
        `只有 idle 状态才能进入 preparing，当前状态：${this.status}`
      );
    }
    this.status = ParticipantStatus.preparing;
    this.updatedAt = clock.now();
  }

  markSpeaking(clock: ClockPort): void {
    if (this.status !== ParticipantStatus.preparing) {
      throw new ParticipantStateError(
        `只有 preparing 状态才能进入 speaking，当前状态：${this.status}`
      );
    }
    this.status = ParticipantStatus.speaking;
    this.updatedAt = clock.now();
  }

  markIdle(clock: ClockPort): void {
    if (this.status !== ParticipantStatus.speaking && this.status !== ParticipantStatus.preparing) {
      throw new ParticipantStateError(
        `只有 speaking 或 preparing 状态才能回到 idle，当前状态：${this.status}`
      );
    }
    this.status = ParticipantStatus.idle;
    this.updatedAt = clock.now();
  }

  updateFocusSummary(fs: FocusSummary, clock: ClockPort): void {
    this.focusSummary = fs.value;
    this.updatedAt = clock.now();
  }
}

export class ParticipantStateError extends DomainError {
  constructor(message: string) {
    super(message, "ParticipantStateError");
  }
}
