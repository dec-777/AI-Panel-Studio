import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";
import { colors, typography, space, border } from "../styles/design-tokens.js";

export function InsightPanel({ insights }: { insights: any }) {
  const c = insights?.consensus ?? [];
  const d = insights?.disagreements ?? [];
  const prevLen = useRef({ c: 0, d: 0 });
  const [newC, setNewC] = useState<Set<number>>(new Set());
  const [newD, setNewD] = useState<Set<number>>(new Set());

  useEffect(() => {
    const addedC = c.length - prevLen.current.c;
    const addedD = d.length - prevLen.current.d;
    if (addedC > 0) { setNewC(new Set(Array.from({length:addedC},(_,i)=>prevLen.current.c+i))); setTimeout(()=>setNewC(new Set()),15000); }
    if (addedD > 0) { setNewD(new Set(Array.from({length:addedD},(_,i)=>prevLen.current.d+i))); setTimeout(()=>setNewD(new Set()),15000); }
    prevLen.current = { c: c.length, d: d.length };
  }, [c.length, d.length]);

  const clean = (text: string) => (text ?? "").replace(/^【[^】]+】\s*/, "");
  const empty = <p style={{ ...typography.caption, color: colors.ash }}>讨论展开后将自动生成 · · ·</p>;

  return (
    <div>
      <h4 style={{ ...typography.heading, margin: `0 0 ${space.sm}px` }}>观点提炼</h4>

      <div style={{ marginBottom: space.lg }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: space.sm }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: colors.sage, flexShrink: 0 }} />
          <strong style={{ fontSize: 12, fontWeight: 600, color: colors.sage }}>共识</strong>
        </div>
        {c.length === 0 ? empty : c.map((item: any, i: number) => (
          <div key={i} style={{ ...typography.bodySm, color: colors.ink, padding: "6px 0", borderBottom: border.thin }}>
            <TypewriterText text={clean(item.content ?? item)} isNew={newC.has(i)} speed={50} />
          </div>
        ))}
      </div>

      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: space.sm }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: colors.rust, flexShrink: 0 }} />
          <strong style={{ fontSize: 12, fontWeight: 600, color: colors.rust }}>分歧</strong>
        </div>
        {d.length === 0 ? empty : d.map((item: any, i: number) => (
          <div key={i} style={{ ...typography.bodySm, color: colors.ink, padding: "6px 0", borderBottom: border.thin }}>
            <TypewriterText text={clean(item.content ?? item)} isNew={newD.has(i)} speed={50} />
          </div>
        ))}
      </div>
    </div>
  );
}
