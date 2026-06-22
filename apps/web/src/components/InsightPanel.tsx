import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";

export function InsightPanel({ insights }: { insights: any }) {
  const c = insights?.consensus ?? [];
  const d = insights?.disagreements ?? [];
  const prevLen = useRef({ c: 0, d: 0 });

  const [newC, setNewC] = useState<Set<number>>(new Set());
  const [newD, setNewD] = useState<Set<number>>(new Set());

  // 检测新增项：用 render-phase 比较替代 useEffect 确保首次渲染就能标记
  if (c.length > prevLen.current.c) {
    const nc = new Set<number>();
    for (let i = prevLen.current.c; i < c.length; i++) nc.add(i);
    // 延迟 setState 避免 render 中直接调用
    setTimeout(() => setNewC(nc), 0);
    setTimeout(() => setNewC(new Set()), 600);
  }
  if (d.length > prevLen.current.d) {
    const nd = new Set<number>();
    for (let i = prevLen.current.d; i < d.length; i++) nd.add(i);
    setTimeout(() => setNewD(nd), 0);
    setTimeout(() => setNewD(new Set()), 600);
  }
  prevLen.current = { c: c.length, d: d.length };

  const clean = (text: string) => (text ?? "").replace(/^【[^】]+】\s*/, "");

  return (
    <div>
      <h4>实时共识与分歧</h4>
      <div style={{ marginBottom: 12 }}>
        <strong style={{ color: "#059669" }}>✅ 共识</strong>
        {c.length === 0 && <p style={{ color: "#888", fontSize: 13 }}>暂无共识</p>}
        {c.map((item: any, i: number) => {
          const text = clean(item.content ?? item);
          return (
            <div key={i} style={{ fontSize: 13, padding: "4px 0", borderBottom: "1px solid #eee" }}>
              <TypewriterText text={text} isNew={newC.has(i)} speed={2000} />
            </div>
          );
        })}
      </div>
      <div>
        <strong style={{ color: "#DC2626" }}>⚡ 分歧</strong>
        {d.length === 0 && <p style={{ color: "#888", fontSize: 13 }}>暂无分歧</p>}
        {d.map((item: any, i: number) => {
          const text = clean(item.content ?? item);
          return (
            <div key={i} style={{ fontSize: 13, padding: "4px 0", borderBottom: "1px solid #eee" }}>
              <TypewriterText text={text} isNew={newD.has(i)} speed={2000} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
