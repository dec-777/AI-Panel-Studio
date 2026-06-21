import { useEffect, useRef, useCallback } from "react";

export type StudioEvent = {
  type: string;
  payload: any;
};

export function useDiscussionEvents(
  discussionId: string,
  onEvent: (event: StudioEvent) => void,
) {
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const connect = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    fetch(`http://localhost:3000/api/discussions/${discussionId}/events`, {
      signal: controller.signal,
    }).then(async (res) => {
      if (!res.ok || !res.body) return;
      const reader = res.body.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const data = line.startsWith("data: ") ? line.slice(6) : null;
            if (data) {
              try {
                const event = JSON.parse(data);
                console.log("[SSE]", event.type, event.payload);
                if (event.type !== "connected") onEvent(event);
              } catch {}
            }
          }
        }
      } catch (e: any) {
        if (e.name !== "AbortError") onEvent({ type: "error", payload: { message: "SSE 连接中断" } });
      }
    }).catch(() => {});
  }, [discussionId, onEvent]);

  useEffect(() => {
    connect();
    return () => { abortRef.current?.abort(); };
  }, [connect]);

  return { reconnect: connect };
}
