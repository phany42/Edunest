import { useEffect, useRef } from "react";

/** A YouTube video that plays inside the lesson and pauses when the student leaves. */
export function Video({ id, title, playing }: { id: string; title: string; playing: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (!playing) {
      frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "https://www.youtube-nocookie.com");
    }
  }, [playing]);
  return (
    <iframe
      ref={frame}
      className="video"
      title={title}
      src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&enablejsapi=1`}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
    />
  );
}
