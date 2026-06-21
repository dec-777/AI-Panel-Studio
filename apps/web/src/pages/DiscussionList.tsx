import React, { useEffect, useState } from "react";
import { fetchDiscussions, deleteDiscussion } from "../api/discussionApi.js";

interface Props {
  onJoin: (id: string) => void;
  onCreateNew: () => void;
  joining?: boolean;
}

export function DiscussionList({ onJoin, onCreateNew, joining }: Props) {
  const [discussions, setDiscussions] = useState<any[]>([]);

  async function handleDelete(id: string) {
    if (!confirm("确定要删除此讨论吗？此操作不可撤销。")) return;
    try {
      await deleteDiscussion(id);
      setDiscussions(prev => prev.filter(d => d.id !== id));
    } catch (e: any) {
      alert("删除失败：" + (e.message ?? "未知错误"));
    }
  }

  useEffect(() => {
    // 初始加载 + 每 3 秒轮询刷新发言条数
    const load = () => fetchDiscussions().then(d => setDiscussions(d.items || [])).catch(() => {});
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>📋 讨论列表</h2>
        <button onClick={onCreateNew} style={btnStyle}>发起新讨论</button>
      </div>
      {discussions.length === 0 && <p>暂无进行中的讨论</p>}
      {discussions.map((d: any) => (
        <div key={d.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {d.id.startsWith("seed-") && <span style={{ background: "#F59E0B", color: "#fff", padding: "1px 6px", borderRadius: 4, fontSize: 11, marginRight: 6, fontWeight: 600 }}>DEMO</span>}
            <strong>{d.topic}</strong>
            <span style={{ marginLeft: 12, color: d.status === "running" ? "green" : "gray" }}>
              [{d.status}] {d.messageCount ?? 0} 条发言
            </span>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: 12 }}>
            <button onClick={() => onJoin(d.id)} style={btnSm}>加入观察</button>
            <button onClick={() => handleDelete(d.id)} style={{ ...btnSm, background: "#DC2626" }}>删除</button>
          </div>
        </div>
      ))}
    </div>
  );
}

const btnStyle: React.CSSProperties = { padding: "8px 20px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 16 };
const btnSm: React.CSSProperties = { padding: "4px 12px", background: "#059669", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" };
