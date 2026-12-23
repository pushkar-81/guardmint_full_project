import { useEffect, useRef } from "react";
import videoAsset from "@/assets/guardmint_access_audit_explainer.mp4.asset.json";
import posterAsset from "@/assets/guardmint_explainer_poster.jpg.asset.json";

/** Plays (muted) when scrolled into view, pauses when out of view. Asset URLs are immutable, so the browser caches the file. */
export function ExplainerVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          if (v.preload !== "auto") v.preload = "auto";
          v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <p className="text-sm font-semibold text-primary">What is GuardMint?</p>
      <h2 className="mt-2 text-3xl font-bold">See an AI access audit in 15 seconds</h2>
      <div className="mt-8 overflow-hidden rounded-2xl border bg-background shadow-lg">
        <video
          ref={ref}
          src={videoAsset.url}
          poster={posterAsset.url}
          muted
          loop
          playsInline
          controls
          preload="none"
          width={1920}
          height={1080}
          aria-label="What is GuardMint explainer video"
          className="aspect-video w-full"
        />
      </div>
    </div>
  );
}
