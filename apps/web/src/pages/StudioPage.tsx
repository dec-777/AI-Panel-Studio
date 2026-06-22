import React, { useEffect, useState, useReducer, useCallback } from "react";
import { fetchDiscussionDetail, endDiscussion } from "../api/discussionApi.js";
import { ParticipantStatusPanel } from "../components/ParticipantStatusPanel.js";
import { TranscriptPanel } from "../components/TranscriptPanel.js";
import { InsightPanel } from "../components/InsightPanel.js";
import { SummaryCard } from "../components/SummaryCard.js";
import { ErrorBanner } from "../components/ErrorBanner.js";
import { useDiscussionEvents } from "../hooks/useDiscussionEvents.js";
import { initialStudioState, studioReducer } from "../state/studioReducer.js";

interface Props { discussionId: string; onBack: () => void; }

export function StudioPage({ discussionId, onBack }: Props) {
  const [state, dispatch] = useReducer(studioReducer, initialStudioState());
  const [topic, setTopic] = useState("");
  const [discStatus, setDiscStatus] = useState("running");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDiscussionDetail(discussionId).then(data => {
      setTopic(data.discussion.topic);
      dispatch({ type: "discussion_started", payload: {} });
      dispatch({ type: "participants_loaded", payload: data.participants || [] });
      const msgs = data.messages || [];
      msgs.forEach((m: any) => dispatch({ type: "message_created", payload: { message: m } }));
      if (data.insights) dispatch({ type: "insights_updated", payload: data.insights });
      // 重新进入时检测主持人总结：取最后一条主持人消息，过滤掉过渡语
      const hostMsgs = msgs.filter((m: any) => m.speakerRole === "host");
      const isTransition = (c: string) => c.includes("让我来做最后的总结") || c.includes("现在让我来");
      const summaryMsg = [...hostMsgs].reverse().find((m: any) =>
        !isTransition(m.content) && (m.content?.includes("总结") || m.content?.includes("感谢各位专家") || m.content?.includes("精彩的讨论") || m.content?.includes("真知灼见"))
      ) || [...hostMsgs].reverse()[0]; // fallback：取最后一条 host 消息
      if (summaryMsg) {
        dispatch({ type: "discussion_summary", payload: { message: summaryMsg } });
        setDiscStatus("ended");
      } else {
        setDiscStatus(data.discussion.status);
      }
      setLoading(false);
    }).catch(e => { setError(e.message); setLoading(false); });
  }, [discussionId]);

  const handleEvent = useCallback((event: any) => {
    dispatch(event);
    // 收到总结即视为已结束
    if (event.type === "discussion_summary") setDiscStatus("ended");
    if (event.type === "discussion_ended") setDiscStatus("ended");
    if (event.type === "error") setError(event.payload?.message || "SSE 错误");
  }, []);

  const { reconnect } = useDiscussionEvents(discussionId, handleEvent);

  async function handleEnd() {
    try {
      await endDiscussion(discussionId);
      setDiscStatus("ended");
    } catch (e: any) { setError(e.message); }
  }

  if (error && loading) return <ErrorBanner message={error} onRetry={() => window.location.reload()} />;
  if (loading) return <p>加载中...</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "sans-serif" }}>
      <div style={{ padding: "8px 16px", borderBottom: "1px solid #ddd", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <button onClick={onBack} style={btnSm}>← 返回</button>
          <strong style={{ marginLeft: 12 }}>{topic}</strong>
          <span style={{ marginLeft: 8, color: discStatus === "running" ? "green" : discStatus === "ended" ? "gray" : "red" }}>[{discStatus === "running" ? "讨论中" : discStatus === "ended" ? "已结束" : discStatus}]</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {error && <span style={{ color: "#DC2626", fontSize: 13 }}>{error}</span>}
          <button onClick={reconnect} style={{ ...btnSm, background: "#666" }}>重连</button>
          {discStatus === "running" && <button onClick={handleEnd} style={{ ...btnSm, background: "#DC2626" }}>结束讨论</button>}
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ width: 220, borderRight: "1px solid #ddd", overflowY: "auto", padding: 8 }}>
          <ParticipantStatusPanel participants={state.participants.length > 0 ? state.participants : []} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, padding: 8 }}>
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <TranscriptPanel messages={state.messages} />
          </div>
          {state.summary && (
            <div style={{ flexShrink: 0 }}>
              <SummaryCard summary={state.summary} />
            </div>
          )}
        </div>
        <div style={{ width: 260, borderLeft: "1px solid #ddd", overflowY: "auto", padding: 8 }}>
          <InsightPanel insights={state.insights} />
        </div>
      </div>
    </div>
  );
}

const btnSm: React.CSSProperties = { padding: "4px 12px", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 };
