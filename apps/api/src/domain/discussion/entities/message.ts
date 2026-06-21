/**
 * Message — 发言消息实体
 *
 * 对应 SPEC §6.3, DOMAIN_MODEL §4
 * 表示 transcript 中的一条自然语言发言（host 或 expert），创建后不可变。
 */

import { ParticipantRole } from "@ai-panel/shared";
import type { ClockPort } from "../../../application/discussion/ports/clock_port.js";
import type { IdGeneratorPort } from "../../../application/discussion/ports/id_generator_port.js";
import { MessageContent } from "../value_objects/message_content.js";

export interface CreateMessageInput {
  discussionId: string;
  participantId: string;
  speakerRole: ParticipantRole;
  speakerName: string;
  speakerTitle: string;
  speakerProfession?: string;
  color: string;
  content: string;
  clock: ClockPort;
  idGen: IdGeneratorPort;
}

export class Message {
  public readonly id: string;
  public readonly discussionId: string;
  public readonly participantId: string;
  public readonly speakerRole: ParticipantRole;
  public readonly speakerName: string;
  public readonly speakerTitle: string;
  public readonly speakerProfession: string;
  public readonly color: string;
  public readonly content: string;
  public readonly createdAt: Date;

  private constructor(input: CreateMessageInput) {
    // 内容校验委托给 MessageContent
    const mc =
      input.speakerRole === ParticipantRole.expert
        ? MessageContent.createForExpert(input.content)
        : MessageContent.create(input.content);

    this.id = input.idGen.next();
    this.discussionId = input.discussionId;
    this.participantId = input.participantId;
    this.speakerRole = input.speakerRole;
    this.speakerName = input.speakerName;
    this.speakerTitle = input.speakerTitle;
    this.speakerProfession = input.speakerProfession ?? "";
    this.color = input.color;
    this.content = mc.value;
    this.createdAt = input.clock.now();
  }

  static create(input: CreateMessageInput): Message {
    return new Message(input);
  }
}
