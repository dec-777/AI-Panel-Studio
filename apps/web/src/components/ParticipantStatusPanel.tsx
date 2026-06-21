import React from "react";

export function ParticipantStatusPanel({ participants }: { participants: any[] }) {
  return (
    <div>
      <h4 style={{ margin: "0 0 8px" }}>嘉宾状态</h4>
      {console.log("[PANEL] render", participants.map((p: any) => ({ id: p.id, status: p.status })))}
      {participants.map((p: any) => (
        <div key={p.id} style={{ border: `1px solid ${p.color || "#ccc"}`, borderRadius: 6, padding: 6, marginBottom: 6, fontSize: 13 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: p.color }} />
            <strong>{p.name}</strong>
            <span style={{ marginLeft: "auto", fontSize: 11, color: p.status === "speaking" ? "#DC2626" : p.status === "preparing" ? "#D97706" : "#888" }}>{statusLabel(p.status)}</span>
          </div>
          <div style={{ color: "#555" }}>{p.title}</div>
        </div>
      ))}
    </div>
  );
}

function statusLabel(s: string) { return s === "idle" ? "待机" : s === "preparing" ? "准备中" : s === "speaking" ? "发言中" : s; }
