import React from "react";

export function SummaryCard({ summary }: { summary: any }) {
  if (!summary) return null;
  return (
    <div style={{ border: "2px solid #7C3AED", borderRadius: 8, padding: 12, marginTop: 12 }}>
      <strong>📝 主持人总结</strong>
      <p>{summary.content}</p>
    </div>
  );
}
