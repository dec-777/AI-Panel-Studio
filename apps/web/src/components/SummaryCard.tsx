import React from "react";

export function SummaryCard({ summary }: { summary: any }) {
  if (!summary) return null;
  const content = summary.content ?? summary;
  return (
    <div style={{ borderTop: "2px solid #7C3AED", background: "#F5F3FF", borderRadius: "0 0 8px 8px", padding: "12px 16px", marginTop: 8 }}>
      <strong style={{ color: "#7C3AED" }}>📝 主持人总结</strong>
      <p style={{ margin: "6px 0 0", lineHeight: 1.6, color: "#333" }}>{content}</p>
    </div>
  );
}
