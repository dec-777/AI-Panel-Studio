import React from "react";

interface Props {
  data: { discussion: any; participants: any[] };
  onBack: () => void;
  onConfirm: () => void;
}

export function LineupPreview({ data, onBack, onConfirm }: Props) {
  const host = data.participants.find((p: any) => p.role === "host");
  const experts = data.participants.filter((p: any) => p.role === "expert");

  return (
    <div>
      <button onClick={onBack} style={{ ...btnSm, background: "#666" }}>← 返回修改</button>
      <h2>嘉宾阵容确认</h2>
      <p><strong>讨论话题：</strong>{data.discussion.topic}</p>
      {host && <ParticipantCard p={host} label="主持人" />}
      <h3>专家嘉宾 ({experts.length} 位)</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12 }}>
        {experts.map((p: any) => <ParticipantCard key={p.id} p={p} />)}
      </div>
      <button onClick={onConfirm} style={{ ...btnStyle, marginTop: 16, width: "100%" }}>
        确认阵容，进入演播厅
      </button>
    </div>
  );
}

function ParticipantCard({ p, label }: { p: any; label?: string }) {
  return (
    <div style={{ border: `2px solid ${p.color || "#ccc"}`, borderRadius: 8, padding: 12 }}>
      {label && <div style={{ fontSize: 12, color: "#666" }}>{label}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ width: 24, height: 24, borderRadius: "50%", background: p.color }} />
        <strong>{p.name}</strong>
      </div>
      <div style={{ fontSize: 14, color: "#555" }}>{p.profession} · {p.title}</div>
      {p.role !== "host" && <div style={{ fontSize: 13, color: "#777", marginTop: 4 }}>立场：{p.stance}</div>}
    </div>
  );
}

const btnStyle: React.CSSProperties = { padding: "8px 20px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 16 };
const btnSm: React.CSSProperties = { padding: "4px 12px", background: "#666", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" };
