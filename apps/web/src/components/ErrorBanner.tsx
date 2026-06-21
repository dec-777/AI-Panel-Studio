import React from "react";

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div style={{ background: "#FEE2E2", border: "1px solid #DC2626", borderRadius: 8, padding: 16, textAlign: "center" }}>
      <p style={{ color: "#DC2626", margin: "0 0 8px" }}>⚠️ {message}</p>
      {onRetry && <button onClick={onRetry} style={{ padding: "4px 12px", background: "#DC2626", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>重试</button>}
    </div>
  );
}
