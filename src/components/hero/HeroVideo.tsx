"use client";

import { useEffect, type RefObject } from "react";
import { m, useTransform } from "framer-motion";
import type { HeroImage, HeroVideo } from "@/types/hero";
import { useHeroLife } from "./HeroLife";
import { HeroPhoto } from "./HeroPhoto";

type VideoRef = RefObject<HTMLVideoElement | null>;

/** Blocked by the browser (or interrupted by a pause): the first frame stays. */
const start = (el: HTMLVideoElement) => void el.play().catch(() => {});

function fullScreen(el: HTMLVideoElement) {
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  // iPhones: only their own video player goes full-screen.
  else (el as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
}

/** "Watch in Action": from the beginning, full-screen. */
export function watchFromStart(el: HTMLVideoElement) {
  el.currentTime = 0;
  start(el);
  fullScreen(el);
}

/** The two files of a video; each device downloads only its own. */
export function VideoSources({ video }: { video: HeroVideo }) {
  return (
    <>
      <source media="(min-width: 1024px)" src={video.src} type="video/mp4" />
      <source src={video.mobileSrc} type="video/mp4" />
    </>
  );
}

/**
 * A slide's background video (HeroImage.video): silent, looping, over its
 * first frame, drifting against the pointer like the photos. It plays by
 * itself, except with reduced motion, and stops while the hero is frozen
 * (the slideshow's pause button, menu open, scrolled away).
 */
export function LivingVideo({
  image,
  video,
  src,
  videoRef,
}: {
  image: HeroImage;
  video: HeroVideo;
  /** The first frame. */
  src: string;
  videoRef: VideoRef;
}) {
  const { px, py, frozen, still } = useHeroLife();
  const x = useTransform(px, (v) => v * -10);
  const y = useTransform(py, (v) => v * -7);

  // Full-screen ("Watch in Action") brings the browser's own controls; leaving
  // it, the background carries on (or stays stopped) as before.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const settle = () => {
      if (frozen || still) el.pause();
      else start(el);
    };
    const onChange = () => {
      const full = document.fullscreenElement === el;
      el.toggleAttribute("controls", full);
      if (!full) settle();
    };
    if (document.fullscreenElement !== el) settle();
    document.addEventListener("fullscreenchange", onChange);
    // iPhones: their own player has closed.
    el.addEventListener("webkitendfullscreen", settle);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      el.removeEventListener("webkitendfullscreen", settle);
    };
  }, [videoRef, frozen, still]);

  const fit =
    "object-cover [object-position:var(--focal-m)] sm:[object-position:var(--focal-t)] lg:[object-position:var(--focal-d)]";

  return (
    <m.div className="absolute inset-0" style={{ x, y }}>
      <div
        className="absolute inset-0 scale-[1.03] lg:scale-[var(--zoom)] lg:[transform-origin:var(--origin)]"
        style={
          {
            "--zoom": video.zoom,
            "--origin": video.origin,
            "--focal-m": image.focal.mobile,
            "--focal-t": image.focal.tablet ?? image.focal.mobile,
            "--focal-d": image.focal.desktop,
            filter: image.grade,
          } as React.CSSProperties
        }
      >
        <HeroPhoto image={image} src={src} alt="" className={fit} />
        <video
          ref={videoRef}
          aria-label={image.alt}
          muted
          loop
          playsInline
          preload="auto"
          className={`absolute inset-0 size-full [&:fullscreen]:object-contain ${fit}`}
        >
          <VideoSources video={video} />
        </video>
      </div>
    </m.div>
  );
}
