import React from "react";
import { colors, typography, space, radius } from "../styles/design-tokens.js";

interface Props { data: { discussion: any; participants: any[] }; onBack: () => void; onConfirm: () => void; }

const btn: React.CSSProperties = { padding: "8px 22px", border: `1px solid ${colors.ink}`, borderRadius: radius.md, cursor: "pointer", fontSize: 14, fontWeight: 600, background: "transparent", color: colors.ink };

export function LineupPreview({ data, onBack, onConfirm }: Props) {
  const host = data.participants.find((p: any) => p.role === "host");
  const experts = data.participants.filter((p: any) => p.role === "expert");

  return (
    <div>
      <button onClick={onBack} style={{ ...btn, border: "none", padding: "4px 10px", fontSize: 13, color: colors.charcoal }}>← 返回修改</button>
      <h2 style={{ fontFamily: "Noto Serif SC, Georgia, serif", fontSize: 20, fontWeight: 700, color: colors.ink, margin: `${space.lg}px 0 ${space.xs}px` }}>嘉宾阵容确认</h2>
      <p style={{ ...typography.caption, color: colors.charcoal, margin: `0 0 ${space.lg}px` }}>讨论话题：{data.discussion.topic}</p>

      {host && (
        <div style={{ marginBottom: space.lg }}>
          <div style={{ ...typography.caption, color: colors.ash, marginBottom: space.sm }}>主持人</div>
          <ParticipantCard p={host} />
        </div>
      )}

      <div style={{ ...typography.caption, color: colors.ash, marginBottom: space.sm }}>专家嘉宾 ({experts.length} 位)</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: space.md }}>
        {experts.map((p: any) => <ParticipantCard key={p.id} p={p} />)}
      </div>

      <button onClick={onConfirm} style={{ ...btn, marginTop: space.xl, width: "100%", padding: "12px" }}>
        确认阵容，进入演播厅
      </button>
    </div>
  );
}

function ParticipantCard({ p }: { p: any }) {
  return (
    <div style={{
      borderLeft: `3px solid ${p.color || colors.ruleBold}`, borderRadius: radius.lg, padding: space.md,
      background: `linear-gradient(135deg, ${colors.surface} 0%, ${(p.color || colors.slate)}08 100%)`,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: space.sm, marginBottom: 4 }}>
        <div style={{ width: 20, height: 20, borderRadius: radius.full, background: p.color, flexShrink: 0 }} />
        <strong style={{ fontSize: 14, color: colors.ink }}>{(p.role === "host" && (p.name === "陈知白" || p.name === "主持人")) ? "主持人" : p.name}</strong>
        {p.role === "host" && <span style={{ ...typography.caption, color: colors.ash }}>主持人</span>}
      </div>
      <div style={{ ...typography.caption, color: colors.charcoal }}>{p.profession} · {p.title}</div>
      {p.role !== "host" && <div style={{ ...typography.caption, color: colors.ash, marginTop: 4 }}>{p.stance}</div>}
    </div>
  );
}
