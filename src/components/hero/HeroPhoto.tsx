import Image, { getImageProps } from "next/image";
import type { HeroImage } from "@/types/hero";
import { PHOTO_QUALITY, desktopSizes, photoSizes } from "@/lib/heroImageSizes";

interface HeroPhotoProps {
  image: HeroImage;
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  /** First slide: fetched first (the LCP image). */
  priority?: boolean;
  /** Prefetch: load now even though it is not on screen. */
  eager?: boolean;
}

/**
 * A hero photograph, filling its box. With a desktop version
 * (HeroImage.desktop) it is a <picture> serving that file from 1024px up and
 * `src` below, so each device downloads only its own file (Next.js "art
 * direction" via getImageProps).
 */
export function HeroPhoto({ image, src, alt, className, style, priority, eager }: HeroPhotoProps) {
  if (!image.desktop) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        preload={priority}
        loading={eager ? "eager" : undefined}
        quality={PHOTO_QUALITY}
        sizes={photoSizes(image)}
        className={className}
        style={style}
      />
    );
  }

  const common = { alt, fill: true, quality: PHOTO_QUALITY };
  const desktopSet = getImageProps({
    ...common,
    src: image.desktop.src,
    sizes: desktopSizes(image),
  }).props.srcSet;
  const { props } = getImageProps({ ...common, src, sizes: photoSizes(image) });

  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={desktopSet} sizes={desktopSizes(image)} />
      {/* No <link rel=preload> here (it can't choose between the two files): the
          first slide's photo is fetched eagerly, with high priority, instead. */}
      <img
        {...props}
        alt={alt}
        loading={priority || eager ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={className}
        style={{ ...props.style, ...style }}
      />
    </picture>
  );
}
