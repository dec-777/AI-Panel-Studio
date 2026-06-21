export class DiscussionPresenter {
  static toCreateResponse(result: { discussion: any; participants: any[] }) {
    return {
      discussion: {
        id: result.discussion.id, topic: result.discussion.topic,
        expertCount: result.discussion.expertCount, status: result.discussion.status,
        phase: result.discussion.phase, messageCount: result.discussion.messageCount,
        createdAt: result.discussion.createdAt, updatedAt: result.discussion.updatedAt,
      },
      participants: result.participants.map(p => ({
        id: p.id, discussionId: p.discussionId, role: p.role,
        name: p.name, profession: p.profession, title: p.title,
        stance: p.stance, color: p.color, status: p.status,
        focusSummary: p.focusSummary, sortOrder: p.sortOrder,
      })),
    };
  }
  static toDetailResponse(d: any, participants: any[], messages: any[], insights: any) {
    return {
      discussion: {
        id: d.id ?? d.discussion_id, topic: d.topic, expertCount: d.expertCount ?? d.expert_count,
        status: d.status, phase: d.phase, messageCount: d.messageCount ?? d.message_count,
        createdAt: d.createdAt ?? d.created_at, updatedAt: d.updatedAt ?? d.updated_at,
      },
      participants: participants.map(p => ({
        id: p.id, role: p.role, name: p.name, profession: p.profession,
        title: p.title, stance: p.stance, color: p.color, status: p.status,
      })),
      messages,
      insights: insights ?? { consensus: [], disagreements: [] },
    };
  }
}
