import React from "react";

export function InsightPanel({ insights }: { insights: any }) {
  const c = insights?.consensus ?? [];
  const d = insights?.disagreements ?? [];
  const clean = (text: string) => (text ?? "").replace(/^【[^】]+】\s*/, "");
  return (
    <div>
      <h4>实时共识与分歧</h4>
      <div style={{ marginBottom: 12 }}>
        <strong style={{ color: "#059669" }}>✅ 共识</strong>
        {c.length === 0 && <p style={{ color: "#888", fontSize: 13 }}>暂无共识</p>}
        {c.map((item: any, i: number) => {
          const text = clean(item.content ?? item);
          return <div key={i} style={{ fontSize: 13, padding: "4px 0", borderBottom: "1px solid #eee" }}>{text}</div>;
        })}
      </div>
      <div>
        <strong style={{ color: "#DC2626" }}>⚡ 分歧</strong>
        {d.length === 0 && <p style={{ color: "#888", fontSize: 13 }}>暂无分歧</p>}
        {d.map((item: any, i: number) => {
          const text = clean(item.content ?? item);
          return <div key={i} style={{ fontSize: 13, padding: "4px 0", borderBottom: "1px solid #eee" }}>{text}</div>;
        })}
      </div>
    </div>
  );
}
