import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";

export function TranscriptPanel({ messages }: { messages: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const prevCount = useRef(0);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    if (messages.length > prevCount.current) {
      // 只标记增量消息为新的，初始加载后 prevCount=0 的消息不算
      const startIdx = prevCount.current > 0 ? prevCount.current : messages.length;
      for (let i = startIdx; i < messages.length; i++) {
        const id = messages[i].id;
        setNewIds(prev => new Set(prev).add(id));
        const tid = setTimeout(() => {
          setNewIds(prev => { const s = new Set(prev); s.delete(id); return s; });
          timers.current.delete(id);
        }, 800);
        timers.current.set(id, tid);
      }
      prevCount.current = messages.length;
    }
    // 切换讨论时重置
    if (messages.length === 0) prevCount.current = 0;
    return () => { timers.current.forEach(t => clearTimeout(t)); timers.current.clear(); };
  }, [messages]);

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
              <div style={{ lineHeight: 1.5 }}><TypewriterText text={m.content} isNew={newIds.has(m.id)} speed={150} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
