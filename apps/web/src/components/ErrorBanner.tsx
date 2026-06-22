import React from "react";
import { colors, typography, space, radius } from "../styles/design-tokens.js";

interface Props {
  message: string;
  onRetry?: () => void;
  onBack?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onRetry, onBack, onDismiss }: Props) {
  if (!message) return null;
  return (
    <div style={{
      position: "sticky", top: 0, zIndex: 10,
      background: colors.crimsonBg, borderBottom: `1px solid ${colors.crimson}33`,
      padding: `${space.md}px ${space.lg}px`, textAlign: "center",
      display: "flex", justifyContent: "center", alignItems: "center", gap: space.md,
    }}>
      <span style={{ ...typography.caption, color: colors.crimson }}>⚠ {message}</span>
      <div style={{ display: "flex", gap: space.sm }}>
        {onRetry  && <button onClick={onRetry}  style={btn(colors.crimson)}>重试</button>}
        {onBack   && <button onClick={onBack}   style={btn(colors.charcoal)}>← 返回列表</button>}
        {onDismiss && <button onClick={onDismiss} style={btn(colors.charcoal)}>关闭</button>}
      </div>
    </div>
  );
}

const btn = (c: string): React.CSSProperties => ({
  padding: "3px 10px", border: `1px solid ${c}44`, borderRadius: radius.md,
  cursor: "pointer", fontSize: 11, fontWeight: 600, background: "transparent", color: c,
});
