import React, { useEffect, useRef, useState } from "react";
import { TypewriterText } from "./TypewriterText.js";
import { colors, typography, space } from "../styles/design-tokens.js";

export function SummaryCard({ summary }: { summary: any }) {
  if (!summary) return null;
  const content = summary.content ?? summary ?? "";
  const [isNew, setIsNew] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setIsNew(true);
    timer.current = setTimeout(() => setIsNew(false), 15000);
    return () => clearTimeout(timer.current);
  }, [content]);

  return (
    <div style={{
      borderTop: `3px solid ${colors.crimson}`,
      background: `linear-gradient(180deg, ${colors.crimsonBg} 0%, ${colors.surface} 100%)`,
      padding: `${space.lg}px`,
      marginTop: space.sm,
    }}>
      <strong style={{ fontFamily: typography.display.fontFamily, fontSize: 16, fontWeight: 700, color: colors.crimson }}>主持人总结</strong>
      <p style={{ ...typography.body, color: colors.ink, margin: `${space.sm}px 0 0` }}>
        <TypewriterText text={typeof content === "string" ? content : String(content)} isNew={isNew} speed={50} />
      </p>
    </div>
  );
}
