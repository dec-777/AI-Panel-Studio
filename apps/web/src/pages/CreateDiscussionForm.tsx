import React, { useState } from "react";
import { createDiscussion } from "../api/discussionApi.js";
import { colors, typography, space, radius, border } from "../styles/design-tokens.js";

interface Props { onBack: () => void; onLineupReady: (data: any) => void; }

const inputS: React.CSSProperties = { width: "100%", padding: "10px 12px", fontSize: 14, border: border.thin, borderRadius: radius.md, background: colors.surface, color: colors.ink, boxSizing: "border-box", outline: "none" };
const btn: React.CSSProperties = { padding: "8px 22px", border: `1px solid ${colors.ink}`, borderRadius: radius.md, cursor: "pointer", fontSize: 14, fontWeight: 600, background: "transparent", color: colors.ink };

export function CreateDiscussionForm({ onBack, onLineupReady }: Props) {
  const [topic, setTopic] = useState("");
  const [expertCount, setExpertCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); if (loading) return;
    if (!topic.trim()) { setError("请输入讨论话题"); return; }
    setError(""); setLoading(true);
    try { const data = await createDiscussion(topic.trim(), expertCount); onLineupReady(data); }
    catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <button onClick={onBack} style={{ ...btn, border: "none", padding: "4px 10px", fontSize: 13, color: colors.charcoal }}>← 返回</button>
      <h2 style={{ fontFamily: "Noto Serif SC, Georgia, serif", fontSize: 20, fontWeight: 700, color: colors.ink, margin: `${space.lg}px 0` }}>发起新讨论</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: space.lg }}>
          <label style={{ ...typography.caption, color: colors.charcoal, display: "block", marginBottom: space.xs }}>讨论话题</label>
          <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="输入你想探讨的议题..." style={inputS} />
        </div>
        <div style={{ marginBottom: space.lg }}>
          <label style={{ ...typography.caption, color: colors.charcoal, display: "block", marginBottom: space.xs }}>专家人数</label>
          <select value={expertCount} onChange={e => setExpertCount(Number(e.target.value))} style={inputS}>
            {[2,3,4,5,6].map(n => <option key={n} value={n}>{n} 位专家</option>)}
          </select>
        </div>
        {error && <p style={{ ...typography.caption, color: colors.rust, marginBottom: space.md }}>{error}</p>}
        <div style={{ display: "flex", gap: space.md }}>
          <button type="button" onClick={onBack} style={{ ...btn, border: `1px solid ${colors.ruleBold}`, color: colors.charcoal }}>取消</button>
          <button type="submit" disabled={loading} style={{ ...btn, opacity: loading ? 0.5 : 1 }}>{loading ? "生成中 · · ·" : "生成嘉宾阵容"}</button>
        </div>
      </form>
    </div>
  );
}
