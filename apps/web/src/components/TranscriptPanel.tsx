import React, { useEffect, useRef, useState } from "react";

export function TranscriptPanel({ messages }: { messages: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // 检测用户是否在底部，决定是否接管自动滚动
  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAutoScroll(atBottom);
  }

  // 新消息到达时，仅在自动滚动模式下才滚动到底部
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
              <div style={{ lineHeight: 1.5 }}>{m.content}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
