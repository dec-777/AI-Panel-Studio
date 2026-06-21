import React, { useEffect, useRef } from "react";

export function TranscriptPanel({ messages }: { messages: any[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div>
      <h4>实时发言记录</h4>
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
      <div ref={bottomRef} />
    </div>
  );
}
