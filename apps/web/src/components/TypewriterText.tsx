import React, { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  text: string;
  isNew: boolean;
  speed?: number;
}

/** 打字机效果：新内容逐字显示，历史内容直接显示 */
export function TypewriterText({ text, isNew, speed = 50 }: Props) {
  const [displayed, setDisplayed] = useState(isNew ? "" : text);
  const indexRef = useRef(isNew ? 0 : text.length);

  const animate = useCallback(() => {
    if (indexRef.current < text.length) {
      indexRef.current++;
      setDisplayed(text.slice(0, indexRef.current));
    }
  }, [text]);

  useEffect(() => {
    if (!isNew || indexRef.current >= text.length) return;
    const timer = setInterval(animate, speed);
    return () => clearInterval(timer);
  }, [animate, isNew, speed]);

  useEffect(() => {
    if (!isNew) { setDisplayed(text); indexRef.current = text.length; }
  }, [text, isNew]);

  return <span>{displayed || (isNew ? "▊" : text)}</span>;
}
