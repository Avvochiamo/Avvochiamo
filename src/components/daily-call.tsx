"use client";

import { useEffect, useRef } from "react";
import DailyIframe, { type DailyCall } from "@daily-co/daily-js";

export function DailyCallFrame({ roomUrl }: { roomUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callFrameRef = useRef<DailyCall | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const callFrame = DailyIframe.createFrame(containerRef.current, {
      showLeaveButton: true,
      iframeStyle: { width: "100%", height: "100%", border: "0" },
    });
    callFrameRef.current = callFrame;
    callFrame.join({ url: roomUrl });

    return () => {
      callFrame.destroy();
      callFrameRef.current = null;
    };
  }, [roomUrl]);

  return <div ref={containerRef} className="aspect-video w-full overflow-hidden rounded-lg" />;
}
