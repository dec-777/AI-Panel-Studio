import React, { useEffect, useState, useReducer, useCallback } from "react";
import { fetchDiscussionDetail, endDiscussion } from "../api/discussionApi.js";
import { ParticipantStatusPanel } from "../components/ParticipantStatusPanel.js";
import { TranscriptPanel } from "../components/TranscriptPanel.js";
import { InsightPanel } from "../components/InsightPanel.js";
import { SummaryCard } from "../components/SummaryCard.js";
import { ErrorBanner } from "../components/ErrorBanner.js";
import { useDiscussionEvents } from "../hooks/useDiscussionEvents.js";
import { initialStudioState, studioReducer } from "../state/studioReducer.js";
import { colors, typography, space, border, radius, layout, font } from "../styles/design-tokens.js";

interface Props { discussionId: string; onBack: () => void; }

const S = {
  page: { display: "flex", flexDirection: "column", height: "100vh", fontFamily: font.body, background: colors.page, color: colors.ink } as React.CSSProperties,
  topBar: { height: layout.topBarH, padding: `0 ${space.lg}px`, borderBottom: border.thin, display: "flex", justifyContent: "space-between", alignItems: "center", background: colors.surface, flexShrink: 0 } as React.CSSProperties,
  panel: (w: number, side: "right"|"left") => ({
    width: w, [`border${side === "left" ? "Left" : "Right"}` as string]: border.thin, overflowY: "auto" as const, padding: space.sm, background: colors.surface, flexShrink: 0,
  }),
  center: { flex: "1 1 0%", display: "flex", flexDirection: "column", minHeight: 0, padding: space.sm } as React.CSSProperties,
  btn: (variant: "ghost"|"danger") => ({
    padding: `5px 14px`, border: `1px solid ${variant === "danger" ? colors.rust : colors.charcoal}`, borderRadius: radius.md,
    cursor: "pointer", fontSize: 12, fontWeight: 600, background: "transparent",
    color: variant === "danger" ? colors.rust : colors.charcoal,
  } as React.CSSProperties),
};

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
      // 消息已按时间排序，最后一条主持人发言去掉过渡语和追问就是总结
      const hostMsgs = msgs.filter((m: any) => m.speakerRole === "host");
      const isTransition = (c: string) => c.includes("让我来做最后的总结");
      const lastHost = hostMsgs.length > 0 ? hostMsgs[hostMsgs.length - 1] : null;
      const isQuestion = (c: string) => c.endsWith("？") || c.endsWith("?");
      const isNotOpening = (c: string) => c.length > 80; // 开场白较短，总结较长
      const isSummary = lastHost && !isTransition(lastHost.content) && !isQuestion(lastHost.content) && isNotOpening(lastHost.content);
      if (isSummary) { dispatch({ type: "discussion_summary", payload: { message: lastHost } }); setDiscStatus("ended"); }
      else setDiscStatus(data.discussion.status);
      setLoading(false);
    }).catch(e => { setError(e.message); setLoading(false); });
  }, [discussionId]);

  const handleEvent = useCallback((event: any) => {
    dispatch(event);
    if (event.type === "discussion_summary") setDiscStatus("ended");
    if (event.type === "discussion_ended") setDiscStatus("ended");
    if (event.type === "error") setError(event.payload?.message || "SSE 错误");
  }, []);

  const { reconnect } = useDiscussionEvents(discussionId, handleEvent);

  async function handleEnd() { try { await endDiscussion(discussionId); setDiscStatus("ended"); } catch (e: any) { setError(e.message); } }

  if (error && loading) return <ErrorBanner message={error} onRetry={() => window.location.reload()} onBack={onBack} />;
  if (loading) return <div style={{ ...S.page, justifyContent: "center", alignItems: "center" }}><p style={{ ...typography.caption, color: colors.ash }}>加载中 · · ·</p></div>;

  return (
    <div style={S.page}>
      {/* 顶部栏 */}
      <div style={S.topBar}>
        <div style={{ display: "flex", alignItems: "center", gap: space.md }}>
          <button onClick={onBack} style={{ ...S.btn("ghost"), border: "none", padding: "4px 8px" }}>← 返回</button>
          <strong style={{ ...typography.display, color: colors.ink }}>{topic}</strong>
          <span style={{ fontSize: 12, fontWeight: 600, color: discStatus === "running" ? colors.sage : discStatus === "failed" ? colors.rust : colors.charcoal }}>
            ● {discStatus === "running" ? "讨论中" : discStatus === "ended" ? "已结束" : discStatus}
          </span>
        </div>
        <div style={{ display: "flex", gap: space.sm, alignItems: "center" }}>
          {error && <span style={{ ...typography.caption, color: colors.rust }}>{error}</span>}
          <button onClick={reconnect} style={S.btn("ghost")}>重连</button>
          {discStatus === "running" && <button onClick={handleEnd} style={S.btn("danger")}>结束讨论</button>}
        </div>
      </div>

      {/* 三栏 */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={S.panel(layout.leftW, "right")}>
          <ParticipantStatusPanel participants={state.participants.length > 0 ? state.participants : []} />
        </div>
        <div style={S.center}>
          <TranscriptPanel
            messages={state.summary ? state.messages.filter((m: any) => m.id !== state.summary.id) : state.messages}
            scrollTrigger={state.summary ? state.messages.length : undefined}
          />
          {state.summary && <div style={{ flexShrink: 0 }}><SummaryCard summary={state.summary} /></div>}
        </div>
        <div style={S.panel(layout.rightW, "left")}>
          <InsightPanel insights={state.insights} />
        </div>
      </div>
    </div>
  );
}
