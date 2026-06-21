import React, { useState } from "react";
import { createDiscussion } from "../api/discussionApi.js";

interface Props {
  onBack: () => void;
  onLineupReady: (data: any) => void;
}

export function CreateDiscussionForm({ onBack, onLineupReady }: Props) {
  const [topic, setTopic] = useState("");
  const [expertCount, setExpertCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;  // 防止重复提交
    if (!topic.trim()) { setError("请输入讨论话题"); return; }
    setError(""); setLoading(true);
    try {
      const data = await createDiscussion(topic.trim(), expertCount);
      onLineupReady(data);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <button onClick={onBack} style={{ ...btnSm, background: "#666" }}>← 返回</button>
      <h2>发起新讨论</h2>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 12 }}>
          <label>讨论话题：</label>
          <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="请输入讨论话题" style={inputStyle} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label>专家人数：</label>
          <select value={expertCount} onChange={e => setExpertCount(Number(e.target.value))} style={inputStyle}>
            {[2,3,4,5,6].map(n => <option key={n} value={n}>{n} 位</option>)}
          </select>
        </div>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <button type="submit" disabled={loading} style={btnStyle}>
          {loading ? "生成中..." : "生成嘉宾阵容"}
        </button>
      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = { width: "100%", padding: 8, fontSize: 16, marginTop: 4, boxSizing: "border-box" };
const btnStyle: React.CSSProperties = { padding: "8px 20px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 16 };
const btnSm: React.CSSProperties = { padding: "4px 12px", background: "#666", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" };
