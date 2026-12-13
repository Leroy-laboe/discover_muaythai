"use client";

import Image from "next/image";
import type { HeroSlide } from "@/types/hero";
import { GALLERY_THUMB_SIZES, PHOTO_QUALITY, artSizes } from "@/lib/heroImageSizes";
import { HeroPhoto } from "./HeroPhoto";
import { VideoSources } from "./HeroVideo";

/**
 * Warms the browser cache with a slide's photo, video, headline artwork and
 * paint textures so the chapter appears complete when the carousel reaches it. Uses
 * the same src / sizes / quality (and texture classes) as the visible
 * components, so the browser requests exactly the files it will display.
 */
export function HeroPrefetch({ slide }: { slide: HeroSlide }) {
  const { image, headlineArt } = slide;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 h-px w-px overflow-hidden opacity-0"
    >
      {image.src && <HeroPhoto image={image} src={image.src} alt="" eager />}
      {image.video && (
        <video muted playsInline preload="auto" tabIndex={-1}>
          <VideoSources video={image.video} />
        </video>
      )}
      {/* Paper design: each device loads only its own textures (a hidden element's
          background is not fetched). */}
      {slide.design === "paper" && (
        <>
          <div className="paper-edge hidden size-px lg:block" />
          <div className="brush-corner hidden size-px lg:block" />
          <div className="paper-edge-mobile size-px lg:hidden" />
          <div className="brush-red size-px" />
        </>
      )}
      {/* Gallery: the thumbnails (the other photos load once the chapter opens). */}
      {slide.gallery?.map((item) =>
        item.image.src ? (
          <Image
            key={item.image.src}
            src={item.image.src}
            alt=""
            fill
            loading="eager"
            quality={PHOTO_QUALITY}
            sizes={GALLERY_THUMB_SIZES}
          />
        ) : null,
      )}
      {headlineArt?.layers.map((layer) => (
        <Image
          key={layer.src}
          src={layer.src}
          alt=""
          fill
          loading="eager"
          quality={90}
          sizes={artSizes(headlineArt)}
        />
      ))}
    </div>
  );
}
