import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";

export function TranscriptPanel({ messages }: { messages: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // 标记最新消息为"新"，300ms 后取消
  useEffect(() => {
    if (messages.length === 0) return;
    const last = messages[messages.length - 1];
    setNewIds(prev => new Set(prev).add(last.id));
    const tid = setTimeout(() => setNewIds(prev => { const s = new Set(prev); s.delete(last.id); return s; }), 300);
    timers.current.set(last.id, tid);
  }, [messages.length > 0 ? messages[messages.length - 1]?.id : 0]);

  useEffect(() => () => timers.current.forEach(t => clearTimeout(t)), []);

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAutoScroll(atBottom);
  }

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, autoScroll]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <h4 style={{ flexShrink: 0, margin: "0 0 8px" }}>实时发言记录</h4>
      <div ref={containerRef} onScroll={handleScroll} style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
        {(!messages || messages.length === 0) && <p style={{ color: "#888" }}>暂无发言</p>}
        {messages?.map((m: any) => (
          <div key={m.id} style={{ display: "flex", gap: 8, marginBottom: 12, alignItems: "flex-start" }}>
            <div style={{ minWidth: 28, height: 28, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: "bold" }}>{m.speakerName?.[0]}</div>
            <div>
              <div style={{ fontSize: 13, color: "#555" }}><strong>{m.speakerName}</strong> · {m.speakerTitle}</div>
              <div style={{ lineHeight: 1.5 }}><TypewriterText text={m.content} isNew={newIds.has(m.id)} speed={500} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
