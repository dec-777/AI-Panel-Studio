import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";
import { colors, typography, space, radius, shadow } from "../styles/design-tokens.js";

export function TranscriptPanel({ messages, scrollTrigger }: { messages: any[]; scrollTrigger?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const prevCount = useRef(0);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const added = messages.length - prevCount.current;
    if (added > 0 && added <= 3) {
      for (let i = prevCount.current; i < messages.length; i++) {
        const id = messages[i].id;
        setNewIds(prev => new Set(prev).add(id));
        const tid = setTimeout(() => {
          setNewIds(prev => { const s = new Set(prev); s.delete(id); return s; });
          timers.current.delete(id);
        }, 15000);
        timers.current.set(id, tid);
      }
    }
    prevCount.current = messages.length;
    if (messages.length === 0) prevCount.current = 0;
    return () => { timers.current.forEach(t => clearTimeout(t)); timers.current.clear(); };
  }, [messages]);

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    setAutoScroll(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  }

  useEffect(() => {
    if (autoScroll && containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
  }, [messages, autoScroll]);

  // 总结框出现时强制滚底 + 启用自动滚动，持续监听直到摘要打字结束
  useEffect(() => {
    const el = containerRef.current;
    if (!el || scrollTrigger === undefined) return;
    let active = true;
    setAutoScroll(true);
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (active) el.scrollTop = el.scrollHeight; })));
    const ro = new ResizeObserver(() => { if (active) el.scrollTop = el.scrollHeight; });
    ro.observe(el);
    const tid = setTimeout(() => { active = false; ro.disconnect(); }, 15000);
    return () => { active = false; ro.disconnect(); clearTimeout(tid); };
  }, [scrollTrigger]);

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: "1 1 0%", minHeight: 0 }}>
      <h4 style={{ ...typography.heading, flexShrink: 0, margin: `0 0 ${space.sm}px` }}>发言记录</h4>
      <div ref={containerRef} onScroll={handleScroll} style={{ flex: "1 1 0%", overflowY: "auto", minHeight: 0, paddingRight: 4 }}>
        {(!messages || messages.length === 0) && (
          <p style={{ ...typography.caption, color: colors.ash, textAlign: "center", padding: space.xl }}>讨论即将开始 · · ·</p>
        )}
        {messages?.map((m: any) => (
          <div key={m.id} style={{ display: "flex", gap: space.md, marginBottom: space.lg, alignItems: "flex-start" }}>
            <div style={{
              minWidth: 32, height: 32, borderRadius: radius.full, background: m.color,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontSize: 13, fontWeight: 700,
              boxShadow: shadow.sm,
            }}>{m.speakerName?.[0]}</div>
            <div>
              <div style={{ fontSize: 12, color: colors.charcoal, marginBottom: 3 }}>
                <strong style={{ color: colors.ink, fontWeight: 600 }}>{(m.speakerRole === "host" && (m.speakerName === "陈知白" || m.speakerName === "主持人")) ? "主持人" : m.speakerName}</strong>
                <span style={{ color: colors.ash }}> · {m.speakerTitle}</span>
              </div>
              <div style={{ ...typography.body, color: colors.ink }}>
                <TypewriterText text={m.speakerRole === "host" ? m.content?.replace(/陈知白/g, "主持人") : m.content} isNew={newIds.has(m.id)} speed={50} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
