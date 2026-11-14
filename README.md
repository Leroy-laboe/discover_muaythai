# Discover Muaythai — Homepage

Cinematic homepage hero for Discover Muaythai. Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion and Lucide.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```

## Structure

```
src/
  app/                    layout (fonts, metadata), page, globals.css (brand tokens, photo-frame rules)
  components/hero/        HeroSection (state, autoplay, swipe, keyboard)
                          HeroSlide · HeroMedia (photo, grade, overlays, placeholder) · HeroContent
                          HeroControls · HeroProgress · HeroNavigation · MobileNavigation
  components/ui/          CtaButton, BrandMark
  data/heroSlides.ts      the four chapters: copy, CTAs, image, focal points, overlay, layout
  data/headlineArt.generated.json   sizes/layers of the generated headline lettering (do not edit)
  data/navigation.ts      nav items, support CTA, logo
  hooks/useCarousel.ts    frame-accurate autoplay timer + index
  lib/animations.ts       Framer Motion variants (incl. reduced-motion versions)
  types/hero.ts           slide configuration types
```

Slides are fully data-driven. Each one picks where its copy sits (`layout`: `split-left`, `split-right`, `lower-third`, `centered`) and how its photo is framed on desktop (`image.frame`):

- `full` (default) is a full-bleed photo with the copy laid over it. A translucent shade on the copy side keeps the text readable while the photo carries on behind it.
- `natural` keeps the photo's own proportions, anchored opposite the copy. Slide 01 uses this to match the mockup.

On phones and tablets every slide shows its photo as a band above the copy. Slides change every 6 seconds (`HERO_AUTOPLAY_MS`).

## Image assets: action needed

| File | Status |
| --- | --- |
| `public/images/slide-01-birth-of-a-hero.interim.jpg` | **Interim.** Extracted from the client design mockup by `scripts/prepare-interim-hero-photo.py`, with the mockup UI removed and no change to the people. The left 520px are a synthetic dark continuation of the gym background so the photo blends into the copy side on desktop (`extendedLeft` in `heroSlides.ts`). Replace with the original full-resolution photograph as `slide-01-birth-of-a-hero.jpg` and update `src`, `width`, `height` and `extendedLeft` (often 0). |
| `public/images/headline-birth-of-a.png`, `headline-hero.png` | **Interim.** The chapter 01 lettering, lifted from the mockup by `scripts/extract-headline-artwork.py` (`headlineArt` in `heroSlides.ts`). Swap for the designer's original artwork when available. The plain-text headline is still in the page for accessibility and SEO. |
| `public/images/slide-02-beyond-the-ring.jpg` | Client photo (classroom). |
| `public/images/slide-03-real-impact.jpg` | Client photo (trophies). The branded banner at the bottom was cropped off. The trophies show two students' full names. |
| `public/images/slide-04-be-part-of-the-story.jpg` | Client photo (beach run), chosen by the client for this slide. Only 720px wide, so it looks soft full-screen; a larger original would be sharper. |
| `public/images/discover-muaythai-logo.png` | **Official logo.** Taken from the client's logo file with its white page removed by `scripts/prepare-logo.py` (badge and lettering unchanged). |
| `public/images/headlines/*.png` | **Generated.** Chapters 02–04 lettering in the chapter-01 style, see below. |

The client's original photo files are kept in `assets/photos/` (not deployed). `scripts/prepare-photos.py` makes the web copies. `team photo.jpg` is kept there but not used yet.

**To swap a slide's photo:** replace its `public/images/slide-0X-….jpg` file, then update that slide's `alt` text (and `width`/`height`) in `src/data/heroSlides.ts`. While `npm run dev` is running, delete `.next/dev/cache/images` to see the new photo, because the dev server caches resized images by file name.

Use only authentic Discover Muaythai photography. Never use stock or AI-generated people.

## Headline lettering

All four chapter headlines share one lettering design: a worn white condensed italic over red dry-brush italic. Chapter 01 uses the original mockup lettering. Chapters 02–04 are rendered in the same style by:

```bash
python scripts/render-headline-art.py          # needs numpy, scipy, Pillow
```

The script reads the headline copy from `src/data/heroSlides.ts`, so **re-run it after changing a headline**. It writes `public/images/headlines/<id>-lead.png` / `-accent.png` and `src/data/headlineArt.generated.json`. Output is deterministic. Fonts are Anton and Barlow Semi Condensed Black, both under the SIL Open Font License, in `scripts/fonts/` with their licence files. The plain-text headline stays in the page for screen readers and search engines.

## Icons and link previews

- `src/app/favicon.ico` and `icon.png` show the logo's own "M" glyph on the badge's dark grey. `apple-icon.png` (iPhone home screen) shows the full badge.
- `src/app/opengraph-image.jpg` is the preview image when the link is shared on WhatsApp, Facebook and so on. It's a screenshot of slide 01, so re-capture it if that slide changes.
- **Hosting:** on Vercel the preview image URL is worked out automatically. On any other host, set `NEXT_PUBLIC_SITE_URL` (for example `https://discovermuaythai.org`), or shared links show no image.

## Performance

The hero is built to stay smooth on mid-range phones:

- The ambient effects (particles, film grain, breathing glow, red texture) switch on only after the page has loaded, so they never slow the first paint.
- The camera move on each photo runs on the graphics chip (a Web Animation), not in JavaScript on every frame.
- The film grain and red brush texture are pre-rendered images in `public/images/textures/`, not noise generated in the browser. The red texture is two layers (soft drag marks plus fine grit) to keep it small: 54 KB instead of 300 KB.
- Phones show half the particles.
- The animation library loads only the features the hero uses.
- Photos are served at quality 75. The grain and colour grade hide any compression.

Measured with Lighthouse on a production build (median of 3 runs): desktop scores about 85 for performance and mobile about 65, with 100 for accessibility, best practices and SEO. The photo appears in under a second on a normal connection. The remaining mobile cost is the JavaScript start-up of React and the animation library.

## Open TODOs

- Navigation and CTA links are placeholder anchors (`TODO(links)` in `data/`).
- "Watch our story" has no video yet.
- Sections below the hero are out of scope for this phase.
