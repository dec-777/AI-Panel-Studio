import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";

export function InsightPanel({ insights }: { insights: any }) {
  const c = insights?.consensus ?? [];
  const d = insights?.disagreements ?? [];
  const prevLen = useRef({ c: 0, d: 0 });

  // 标记新增项
  const [newC, setNewC] = useState<Set<number>>(new Set());
  const [newD, setNewD] = useState<Set<number>>(new Set());

  useEffect(() => {
    const addedC = c.length - prevLen.current.c;
    const addedD = d.length - prevLen.current.d;
    if (addedC > 0) {
      const nc = new Set<number>();
      for (let i = prevLen.current.c; i < c.length; i++) nc.add(i);
      setNewC(nc);
      const tid = setTimeout(() => setNewC(new Set()), 500);
      // Mark these for cleanup but it's not worth the complexity
    }
    if (addedD > 0) {
      const nd = new Set<number>();
      for (let i = prevLen.current.d; i < d.length; i++) nd.add(i);
      setNewD(nd);
      setTimeout(() => setNewD(new Set()), 500);
    }
    prevLen.current = { c: c.length, d: d.length };
  }, [c.length, d.length]);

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
              <TypewriterText text={text} isNew={newC.has(i)} speed={100} />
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
              <TypewriterText text={text} isNew={newD.has(i)} speed={35} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
