import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";

export function TranscriptPanel({ messages }: { messages: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const prevCount = useRef(0);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());

  // 检测新增消息并标记为"新"（仅标记 SSE 到达的新消息，初始加载不标记）
  if (messages.length > prevCount.current) {
    const added = messages.slice(prevCount.current);
    added.forEach(m => {
      if (!newIds.has(m.id)) {
        setNewIds(prev => new Set(prev).add(m.id));
        setTimeout(() => setNewIds(prev => { const s = new Set(prev); s.delete(m.id); return s; }), 600);
      }
    });
    prevCount.current = messages.length;
  }
  // 当 messages 被完全替换时（如切换讨论），重置计数
  if (messages.length < prevCount.current) prevCount.current = messages.length;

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
              <div style={{ lineHeight: 1.5 }}><TypewriterText text={m.content} isNew={newIds.has(m.id)} speed={2000} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
