import React from "react";
import { colors, typography, space, radius } from "../styles/design-tokens.js";

export function ParticipantStatusPanel({ participants }: { participants: any[] }) {
  return (
    <div>
      <h4 style={{ ...typography.heading, margin: `0 0 ${space.sm}px` }}>嘉宾阵容</h4>
      {participants.map((p: any) => (
        <div key={p.id} style={{
          borderLeft: `3px solid ${p.color || colors.ruleBold}`,
          borderRadius: radius.lg,
          padding: space.md,
          marginBottom: space.sm + 2,
          background: `linear-gradient(135deg, ${colors.surface} 0%, ${(p.color || colors.slate)}08 100%)`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: space.sm }}>
            <div style={{
              width: 10, height: 10, borderRadius: radius.full, background: p.color,
              boxShadow: p.status === "speaking" ? `0 0 6px ${p.color}66` : "none",
              transition: `box-shadow ${p.status === "speaking" ? "0.8s" : "0.3s"} ease-in-out`,
            }} />
            <strong style={{ fontSize: 13, color: colors.ink }}>{(p.role === "host" && (p.name === "陈知白" || p.name === "主持人")) ? "主持人" : p.name}</strong>
            <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 600, color:
              p.status === "speaking" ? colors.rust : p.status === "preparing" ? colors.gold : colors.ash
            }}>{label(p.status)}</span>
          </div>
          <div style={{ ...typography.caption, color: colors.charcoal, marginTop: 2 }}>{p.profession} · {p.title}</div>
          {p.role !== "host" && <div style={{ ...typography.caption, color: colors.ash, marginTop: 2 }}>{p.stance}</div>}
        </div>
      ))}
    </div>
  );
}

function label(s: string) { return s === "idle" ? "待机" : s === "preparing" ? "准备中" : s === "speaking" ? "发言中" : s; }
