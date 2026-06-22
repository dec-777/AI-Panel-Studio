import React from "react";
import { colors, typography, space } from "../styles/design-tokens.js";

export function SummaryCard({ summary }: { summary: any }) {
  if (!summary) return null;
  const content = summary.content ?? summary;
  return (
    <div style={{
      borderTop: `3px solid ${colors.crimson}`,
      background: `linear-gradient(180deg, ${colors.crimsonBg} 0%, ${colors.surface} 100%)`,
      padding: `${space.lg}px`,
      marginTop: space.sm,
    }}>
      <strong style={{ fontFamily: typography.display.fontFamily, fontSize: 16, fontWeight: 700, color: colors.crimson }}>主持人总结</strong>
      <p style={{ ...typography.body, color: colors.ink, margin: `${space.sm}px 0 0` }}>{content}</p>
    </div>
  );
}
