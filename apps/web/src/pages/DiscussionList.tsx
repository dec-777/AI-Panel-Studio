import React, { useEffect, useState } from "react";
import { fetchDiscussions, deleteDiscussion } from "../api/discussionApi.js";
import { colors, typography, space, radius, border } from "../styles/design-tokens.js";

interface Props { onJoin: (id: string) => void; onCreateNew: () => void; joining?: boolean; }

const S = {
  card: { border: border.thin, borderRadius: radius.lg, padding: `${space.md}px ${space.lg}px`, marginBottom: space.sm, display: "flex", justifyContent: "space-between", alignItems: "center", background: colors.surface } as React.CSSProperties,
  badge: { background: colors.goldBg, color: colors.gold, border: `1px solid ${colors.gold}33`, padding: "1px 7px", borderRadius: radius.sm, fontSize: 11, fontWeight: 600, marginRight: space.sm } as React.CSSProperties,
  btn: (bg?: string, c?: string): React.CSSProperties => ({
    padding: "5px 14px", border: `1px solid ${c || colors.charcoal}`, borderRadius: radius.md, cursor: "pointer", fontSize: 12, fontWeight: 600, background: "transparent", color: c || colors.charcoal,
  }),
  primary: { padding: "7px 20px", border: `1px solid ${colors.ink}`, borderRadius: radius.md, cursor: "pointer", fontSize: 14, fontWeight: 600, background: "transparent", color: colors.ink } as React.CSSProperties,
};

export function DiscussionList({ onJoin, onCreateNew, joining }: Props) {
  const [discussions, setDiscussions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => fetchDiscussions().then(d => {
    const items = d.items || [];
    const demos = items.filter((i: any) => i.id.startsWith("seed-"));
    const userDiscs = items.filter((i: any) => !i.id.startsWith("seed-"));
    userDiscs.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setDiscussions([...demos, ...userDiscs]);
    setError("");
  }).catch(() => setError("加载失败")).finally(() => setLoading(false));

  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, []);

  async function handleDelete(id: string) {
    if (!confirm("确定要删除此讨论吗？")) return;
    try { await deleteDiscussion(id); setDiscussions(prev => prev.filter(d => d.id !== id)); }
    catch (e: any) { alert("删除失败：" + (e.message ?? "未知错误")); }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: space.lg }}>
        <h2 style={{ ...typography.heading, margin: 0, color: colors.charcoal }}>讨论列表</h2>
        <button onClick={onCreateNew} disabled={joining} style={S.primary}>发起新讨论</button>
      </div>

      {loading && <p style={{ ...typography.caption, color: colors.ash, textAlign: "center" }}>加载中 · · ·</p>}
      {!loading && error && (
        <div style={{ textAlign: "center", padding: space.xl, background: colors.crimsonBg, borderRadius: radius.lg }}>
          <p style={{ ...typography.caption, color: colors.crimson, margin: `0 0 ${space.sm}px` }}>⚠ {error}</p>
          <button onClick={load} style={S.btn(colors.crimson, colors.crimson)}>重试</button>
        </div>
      )}
      {!loading && !error && discussions.length === 0 && (
        <p style={{ ...typography.caption, color: colors.ash, textAlign: "center", padding: space.xl }}>暂无讨论，点击「发起新讨论」开始</p>
      )}

      {discussions.map((d: any) => (
        <div key={d.id} style={S.card}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {d.id.startsWith("seed-") && <span style={S.badge}>DEMO</span>}
            <strong style={{ fontSize: 14, color: colors.ink }}>{d.topic}</strong>
            <span style={{ marginLeft: space.md, fontSize: 12, fontWeight: 600, color: d.status === "running" ? colors.sage : d.status === "failed" ? colors.rust : colors.charcoal }}>
              ● {d.status === "running" ? "讨论中" : d.status === "failed" ? "失败" : d.status === "ended" ? "已结束" : "待开始"}
            </span>
            <span style={{ marginLeft: space.sm, ...typography.mono, color: colors.ash }}>{d.messageCount ?? 0} 条发言</span>
          </div>
          <div style={{ display: "flex", gap: space.sm, flexShrink: 0, marginLeft: space.md }}>
            <button onClick={() => onJoin(d.id)} disabled={joining} style={S.btn(colors.sage, colors.sage)}>加入观察</button>
            <button onClick={() => handleDelete(d.id)} style={S.btn(colors.rust, colors.rust)}>删除</button>
          </div>
        </div>
      ))}
    </div>
  );
}
