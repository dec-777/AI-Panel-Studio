export class FakeEventPublisher {
  publishedEvents: any[] = [];
  async publish(_discussionId: string, event: any) { this.publishedEvents.push(event); }
}
