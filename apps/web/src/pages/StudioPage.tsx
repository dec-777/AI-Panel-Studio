import React, { useEffect, useState } from "react";
import { fetchDiscussionDetail } from "../api/discussionApi.js";
import { ParticipantStatusPanel } from "../components/ParticipantStatusPanel.js";
import { TranscriptPanel } from "../components/TranscriptPanel.js";
import { InsightPanel } from "../components/InsightPanel.js";
import { SummaryCard } from "../components/SummaryCard.js";
import { ErrorBanner } from "../components/ErrorBanner.js";

interface Props { discussionId: string; onBack: () => void; }

export function StudioPage({ discussionId, onBack }: Props) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDiscussionDetail(discussionId).then(setData).catch(e => setError(e.message));
  }, [discussionId]);

  if (error) return <ErrorBanner message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <p>加载中...</p>;

  const { discussion, participants, messages, insights } = data;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", fontFamily: "sans-serif" }}>
      <div style={{ padding: "8px 16px", borderBottom: "1px solid #ddd", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div><button onClick={onBack} style={btnSm}>← 返回</button> <strong style={{ marginLeft: 12 }}>{discussion.topic}</strong> <span style={{ color: discussion.status === "running" ? "green" : "gray" }}>[{discussion.status}]</span></div>
        <button style={{ ...btnSm, background: "#DC2626" }}>结束讨论</button>
      </div>
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ width: 220, borderRight: "1px solid #ddd", overflowY: "auto", padding: 8 }}>
          <ParticipantStatusPanel participants={participants} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
            <TranscriptPanel messages={messages} />
          </div>
        </div>
        <div style={{ width: 260, borderLeft: "1px solid #ddd", overflowY: "auto", padding: 8 }}>
          <InsightPanel insights={insights} />
        </div>
      </div>
    </div>
  );
}

const btnSm: React.CSSProperties = { padding: "4px 12px", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 13 };
