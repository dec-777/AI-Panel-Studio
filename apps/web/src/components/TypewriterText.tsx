import React, { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  text: string;
  isNew: boolean;
  speed?: number;
}

/** DeepSeek 风格的打字机效果：逐字渐入，平滑过渡 */
export function TypewriterText({ text, isNew, speed = 50 }: Props) {
  const [index, setIndex] = useState(isNew ? 0 : text.length);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const animate = useCallback(() => {
    setIndex(prev => {
      if (prev >= text.length) {
        clearInterval(timerRef.current);
        return prev;
      }
      return prev + 1;
    });
  }, [text.length]);

  useEffect(() => {
    if (!isNew) {
      setIndex(text.length);
      return;
    }
    setIndex(0);
    timerRef.current = setInterval(animate, speed);
    return () => clearInterval(timerRef.current);
  }, [text, isNew, speed, animate]);

  if (!isNew) return <span>{text}</span>;

  return (
    <span style={{ position: "relative" }}>
      <style>{`
        @keyframes charFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
      {[...text].map((char, i) =>
        i < index ? (
          <span
            key={i}
            style={{
              animation: i === index - 1 ? `charFadeIn 200ms ease-out` : "none",
              display: "inline",
            }}
          >
            {char}
          </span>
        ) : null
      )}
      {index < text.length && (
        <span style={{ animation: "blink 1s step-end infinite", color: "#C44953" }}>▊</span>
      )}
      <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>
    </span>
  );
}
