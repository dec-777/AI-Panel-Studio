export interface EventPublisherPort {
  publish(discussionId: string, event: { id: string; discussionId: string; type: string; payload: unknown; createdAt: string }): Promise<void>;
}
