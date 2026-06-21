export interface StudioState {
  messages: any[];
  participants: any[];
  insights: { consensus: any[]; disagreements: any[] };
  status: string;
  summary: any | null;
}

export function initialStudioState(): StudioState {
  return { messages: [], participants: [], insights: { consensus: [], disagreements: [] }, status: "running", summary: null };
}

export function studioReducer(state: StudioState, event: { type: string; payload: any }): StudioState {
  switch (event.type) {
    case "message_created": {
      const msg = event.payload?.message ?? event.payload;
      // 去重：相同 id 的 message 不重复添加（SSE + detail fetch 可能同时到达）
      if (state.messages.some((m: any) => m.id === msg.id)) return state;
      return { ...state, messages: [...state.messages, msg] };
    }
    case "agent_status_update": {
      const { participantId, status } = event.payload;
      return {
        ...state,
        participants: state.participants.map((p: any) =>
          p.id === participantId ? { ...p, status } : p
        ),
      };
    }
    case "insights_updated": {
      // 累积共识和分歧，按内容去重，新内容追加到末尾
      const newConsensus = (event.payload?.consensus ?? []).filter(
        (c: any) => !state.insights.consensus.some((e: any) => (e.content ?? e) === (c.content ?? c))
      );
      const newDisagreements = (event.payload?.disagreements ?? []).filter(
        (d: any) => !state.insights.disagreements.some((e: any) => (e.content ?? e) === (d.content ?? d))
      );
      return {
        ...state,
        insights: {
          consensus: [...state.insights.consensus, ...newConsensus],
          disagreements: [...state.insights.disagreements, ...newDisagreements],
        },
      };
    }
    case "discussion_summary": {
      const summary = event.payload?.message ?? event.payload;
      return { ...state, summary };
    }
    case "discussion_ended": {
      return { ...state, status: "ended" };
    }
    case "discussion_started": {
      return { ...state, status: "running" };
    }
    case "participants_loaded": {
      const existing = state.participants;
      const newP = event.payload.filter((p: any) => !existing.some((e: any) => e.id === p.id));
      return { ...state, participants: [...existing, ...newP] };
    }
    default:
      return state;
  }
}
