# Discover Muaythai — Homepage

Cinematic homepage hero for Discover Muaythai. Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion and Lucide.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
npm test        # the chatbot's logic
```

## Structure

```
src/
  app/                    layout (fonts, metadata), page, globals.css (brand tokens, photo-frame rules)
  components/hero/        HeroSection (state, autoplay, swipe, keyboard)
                          HeroSlide · HeroMedia (photo, grade, overlays, placeholder) · HeroPhoto (phone/desktop files) · HeroContent
                          HeroNeonContent (chapter 01) · HeroArcs (chapter 01's neon arcs)
                          HeroPaperContent · HeroPaperMedia (chapter 02's paper, torn edge and photo)
                          HeroVideo (chapter 04's background video)
                          HeroControls · HeroProgress · HeroNavigation · NavDropdown · MobileNavigation
  components/impact/      ImpactSection ("Impact at a Glance") · ImpactFrame (leaning photo)
  components/stories/     StoriesSection ("Every journey starts somewhere") · StoryCard
  components/programmes/  ProgrammesSection ("Our Programmes & Services") · ProgrammeCard (leaning card)
  components/reach/       ReachSection ("Our Reach & Current Engagements") · RegionCard (map callout) · RecentEngagements (carousel)
  components/news/        NewsSection ("News & Updates") · NewsCarousel (desktop: the 3D carousel) · NewsSwipe (phones and tablets: the swiped row) · NewsTag
  components/partners/    PartnersSection ("Our Partners & Collaborators") · CollaborationCard · LogoMarquee (the logos gliding without end) · PartnerLogo (a logo, with the name set beside an emblem) · useRowScroll (the cards row's arrows)
  components/locations/   LocationsSection ("Where We Work") · MalaysiaMap (rings, landmasses, pinned tags) · LocationCard · PlaceIcon
  components/involved/    InvolvedSection ("Get Involved") · WayCard (the three ways in) · InvolvedIcon (lucide icons, the red tick, a group of three)
  components/contact/     ContactSection (the last screen: "Let's Create More Opportunities" and the footer) · ContactIcons (WhatsApp, social marks)
  components/ui/          ScrollReveal (scroll cues, count-up), LineIcon, CtaButton, NeonButton, BrandMark, FloatingContact (WhatsApp + chat), PeopleIcon
  data/heroSlides.ts      the four chapters: copy, CTAs, image, focal points, overlay, layout
  data/headlineArt.generated.json   sizes/layers of the generated headline lettering (do not edit)
  data/impact.ts          the impact section: copy, figures, photo
  data/stories.ts         the stories section: copy, featured story, story cards, links
  data/programmes.ts      the programmes section: copy, the four programme cards, links
  data/reach.ts           the reach section: copy, figures, regions (card, pin, pointer), recent engagements (made from the news stories)
  data/news.ts            the news section: copy, the stories (tag, date, summary, photo framing), links
  data/partners.ts        the partners section: copy, the organisations and their logos, the collaborations, links
  data/locations.ts       the where-we-work section: copy, figures, the map (boxes, rings, tags), the four locations, links
  data/involved.ts        the get-involved section: copy, the three ways in (features, buttons, photos), who can get involved
  data/contact.ts         the last screen: the call to action (copy, buttons) and the footer (links, ways in, contact details, legal)
  data/navigation.ts      nav items + dropdowns, "Get Involved", search, contact links, logo
  hooks/useCarousel.ts    frame-accurate autoplay timer + index
  lib/animations.ts       Framer Motion variants (incl. reduced-motion versions)
  types/hero.ts           slide configuration types
```

Slides are fully data-driven. Each one picks its design (`design`):

- `neon` (chapter 01): follows the client's second mockup: spaced eyebrow over a red line that kicks up into three chevrons (`ChevronUnderline`, the client's drawing, on every chapter), a Montserrat italic headline (Bold white line, Black red line), neon pill buttons, a row of key facts and two glowing arcs around the photo. On desktop every size is written in mockup pixels times `--u` (one mockup pixel at the current screen size, see `globals.css`), so the slide keeps the mockup's proportions at any size. It matches the mockup at 1672×941. Chapter 03 uses it too, from the client's fourth mockup: a three-line headline set smaller, a row of pillars above the buttons, and a gallery panel (`gallery`) whose three photos play one after another (or are chosen by thumbnail). It has no glowing arcs, at the client's request. That mockup shows the photo inside a dark frame; the client found it too dark and asked for chapter 01's look, so the photo fills the screen, lit, behind the copy. Chapter 04 uses it over a video (`image.video`), from the client's fifth mockup: the key facts sit above the buttons (the mockup's player controls were removed at the client's request; the slideshow's pause button stops the video too). It has no arcs, grain or dust, and stays bright, also at the client's request. "Watch in Action" plays the video full-screen from the start.
- `paper` (chapter 02): follows the client's third mockup: the copy on white paper torn along a dry-brush edge, with the photo beside it. The headline is Montserrat ExtraBold italic, its second line white on a red brush stroke, followed by three cards (`stats`), a booking button with a neon ring, and a red brush sweep in the bottom-right corner. It uses the same `--u` sizing and matches its mockup at 1672×941. The paint is pre-rendered by `scripts/render-paper-textures.py` (see Image assets).
- `brush` (default): the original dry-brush lettering artwork and skewed "strike" buttons. No chapter uses it any more.

The navigation, the slide controls (‹ 01 / 04 ▬▬▬▬ ›) and the floating WhatsApp/chat buttons follow the chapter-01 mockup on every chapter. On the paper chapter the logo side of the menu and the controls turn dark, as in its mockup. On small laptops (1024–1279px wide), where the menu links would start over the white paper, they sit in a dark capsule. The controls stay in the same place on every chapter, so "next" never moves under the pointer; the chapter-02 mockup draws them about 15px lower. They keep a pause button, which the mockups lack, because a slideshow that moves by itself must be pausable (WCAG 2.2.2).

Each slide also picks where its copy sits (`layout`: `split-left`, `split-right`, `lower-third`, `centered`) and how its photo is framed on desktop (`image.frame`):

- `full` (default) is a full-bleed photo with the copy laid over it. A translucent shade on the copy side keeps the text readable while the photo carries on behind it.
- `beside` (the paper design) fills the screen right of the paper's torn edge. Its left edge fades into the dark backdrop that shows through the tears.
- `natural` keeps the photo's own proportions, anchored bottom-right, at most 84% of the screen height and clear of a copy zone (`--safe`, 41% of the width). Slide 01 uses this to match the mockup. Its neon arcs (`overlay.arcs`) are drawn in the photo's own pixels, so **re-trace them if the photo changes**. A natural photo can have a larger desktop version (`image.desktop`) that continues the room to the left and top, so on desktop the photo fills the screen and the gym carries on behind the copy, as in the mockup. The people stay exactly where the plain photo would put them; phones keep the plain photo, and each device downloads only its own file. The copy side is then darkened by `overlay.screenShade` (% of the screen width from the left, opacity): raise the numbers for a darker left side, lower them for a lighter one. Slide 03 measures it in mockup pixels instead (`screenShadeBy: "copy"`), so the shade ends where the copy does on any screen.

On phones and tablets every slide shows its photo as a band above the copy. The paper chapter's band is a little lower, with the paper's torn edge rising into it, so its cards and both buttons fit on screen. Slides change every 4 seconds (`HERO_AUTOPLAY_MS`); chapter 04 stays 6 seconds (`durationMs`), and chapter 03 stays 9, showing its three gallery photos for 3 seconds each before the slideshow moves on. The current slide's progress bar is longer than the others and fills up until the next slide. "Watch in Action" stops the slideshow, like the arrows do. With reduced motion the background stays on the first frame.

## Impact section

"Impact at a Glance", below the hero, follows the client's upgraded mockup (`assets/impact/impact-mockup-v2.png`, 1774×887; the first one is `public/images/Discover Muay Thai Impact.png`). Desktop sizes are mockup pixels times `--i`; the type is Figtree, the closest match. Its eyebrow has the client's chevrons instead of the mockup's straight rule.

- **Upgrade**: the bigger leaning photo with a red outline and red brush strokes over its foot, a brighter "Glance.", a larger "140+" (stretched 5% taller, as drawn), a glowing rule under "Youth Reached", and the figures on two frosted cards with a red glow at their foot (`impact-card` in `globals.css`). "Explore Our Impact" keeps the site's shared glass button (`GlassButton`, special) rather than the mockup's red pill, so every button on the site matches.

- **Between sections**: the page scrolls like an ordinary website. Each section follows the last, straight edge to straight edge, with no pinning or sweeping over; only what is inside a section moves as it comes into view. The hero's slideshow pauses once it is mostly off screen.
- **Entrance**: the photo opens out of a red slash, scrubbed with the scroll. The copy and figures play in groups at set points (`CUE` in `ImpactSection.tsx`, played by `ScrollReveal`) and reset when scrolled back up. On desktop everything is in by the time the section fills the screen. On phones each part plays as it scrolls into view.
- **Reduced motion**: nothing slides.
- Only transforms, opacity and the photo's small clip change with the scroll. A plain `scale` on the hero, a screen-sized `clip-path` or a CSS mask on the photo each stuttered on an Intel UHD 620 laptop.

## Admin area (`/admin`)

Where the website's content in the Supabase database is edited. It has two parts:

- **News admin** (`/admin`), for DMT's staff: Dashboard, News & Updates and Media, nothing else. It follows `assets/admin/news-dashboard-mockup.png`.
- **Full website admin** (`/admin/website`), for administrators only: every other section, staff access and the activity log. It follows `assets/admin/dashboard-mockup.png`, and opens from the menu under your name.

Both mockups are 1672×941, and both use DMT's official logo where the mockup draws another one. **Only the chatbot reads the database so far**: the homepage's sections still take their copy from `src/data/`, so publishing here doesn't change them until they are connected.

**Setup**: `.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Both are public by design. The secret (`service_role`) key is never used and must not be added. Optional: `ADMIN_HELP_EMAIL`, the address staff see on the Help page; until it is set, the page tells them to ask whoever gave them their login. Database, first admin and emails: `supabase/README.md`.

```
src/
  proxy.ts                     /admin only: renews the sign-in, sends visitors to the sign-in page
  app/admin/(account)/         sign in, forgot password, email links (confirm), set password, no access
  app/admin/(panel)/(news)/    dashboard, news, media, account, help, and the pages of one article or file
  app/admin/(panel)/(website)/ website (dashboard), [section] lists, edit/[type]/[id], new/[type], updates (search), settings
  app/admin/_actions/          every change: auth, content, media, staff
  components/admin/            AdminShell (both menus), Corner (bell, account), ItemTable, EditRecord and its panels, Uploader
  lib/admin/schema.ts          what can be edited: each table's section, fields and help text
  lib/admin/session.ts         requireStaff(), requireAdmin(), mayEdit(): every page and action starts here
  lib/admin/data.ts, errors.ts reading, and the database's refusals in plain words
  lib/supabase/                the server's client (as the signed-in person) and the project's address
```

- **The database is the lock.** Everything runs as the signed-in person, so its row policies and approval rules hold even if a page has a mistake. Hidden buttons are only a courtesy. One rule is the website's own: keeping editors and approvers to news and media (`NEWS_TYPES` in `lib/admin/schema.ts`). The database itself gives those roles every section.
- **Sign-in** is kept in cookies that scripts can't read and that are only sent to `/admin`.
- **Editors' changes to published content** wait as proposals until an approver applies them.
- **Files** go from the browser straight to private storage with a one-time permit. Publishing one copies it to the public folder, and puts everything back if a step fails. A file showing people needs recorded consent.
- **A new column**: add it to the table (`supabase/README.md`), then to `lib/admin/schema.ts`.
- The photos in the banners and the menu are cut from the mockups by `scripts/extract-admin-art.py` and enlarged with `scripts/upscale-photo.py`.

## Chatbot

The floating chat button opens the DMT Assistant: visitors press buttons or type a question, and read answers. Everything it says comes from **published** records in Supabase, so it is edited in `/admin/website` (Chatbot, Services, Locations and so on), not in the code. A typed question goes to the AI while that is switched on (below). Otherwise, or when the AI can't be reached, it is compared in the browser with the published questions, their keywords and their answers: the chat shows the one that clearly fits, offers the ones that may, or says it has no answer. Conversations aren't stored.

```
src/
  lib/chatbot/guide.ts          turns the published records into the menu, buttons and answers
  lib/chatbot/load.ts           reads them, as an anonymous visitor
  lib/chatbot/conversation.ts   Back, Main menu, Restart, and which buttons come next
  lib/chatbot/search.ts         finds the published answers that fit what was typed
  lib/chatbot/ask.ts            asks the AI, through the Supabase function
  data/chatbot.ts               how it looks: banner, the four topic cards, suggested questions
  lib/supabase/public.ts        the visitor's client: use it for anything public, never the admin's
  app/api/chatbot/              what the browser fetches when the chat is opened
  app/api/revalidate/           where the database says that something was published or withdrawn
  components/chatbot/           ChatLauncher (button, state) · ChatPanel · ChatHome (cards, suggestions) · Answer
tests/                          npm test (needs Node 22.18 or later)
```

- **On phones** the chat is a card floating over the lower part of the screen (`useSheet.ts`). The site's header and some of the page stay in view above it, dimmed and slightly blurred, and the page keeps its place. Tapping the page, pulling the top bar down or Android's Back puts the chat away and keeps the conversation; the cross ends it. On every screen the chat grows out of the chat button and shrinks back into it; with reduced motion it just appears.
- **The AI** is Groq, behind the Supabase Edge Function `supabase/functions/dmt-chat`. It is off until `NEXT_PUBLIC_CHAT_AI=on` is set (`.env.local`, and the website's host) and the site restarted or rebuilt; setup is in `supabase/README.md`, step 6. The Groq key is a Supabase secret and never belongs in this project.
- **What the AI may say**: about DMT, only what the published records say or plainly imply; about Muay Thai as a sport, general information. The function rejects an answer about DMT that names no record, or one that holds a number, link or email address its records don't have. "I don't know" and greetings are fixed sentences (`data/chatbot.ts`), and the buttons under an answer are the records it rests on.
- **First content**: run `supabase/chatbot-content.sql` once (`supabase/README.md`, step 5).
- **Main menu**: the published topics without a parent. A topic shows its text, then the records it lists, its questions and its subtopics.
- **Topic cards**: four topics are drawn as cards, chosen by slug in `data/chatbot.ts`; the main menu's others are slim buttons. The "Or try asking" questions are there too, worded exactly as in the database: reword one in the admin area and it has to change here, or it isn't offered.
- **Keywords** on a question are what typing finds it by. Add the words people use, in Malay too.
- **The banner** is made from `public/images/chat.jpeg` by `scripts/prepare-chat-banner.py`.
- **An answer** is its own text, or the records linked to it. A planned record, or one with unconfirmed details, says so everywhere it appears.
- **Nothing published?** The visitor is told so, and shown DMT's main contacts (marked "The main contact of its kind"), or the Contact section while there are none.
- **A service's booking button**: write a question about it, link the service and add the link (such as `https://wa.me/60…`) under the question's sources. It then appears beside the service.
- **"Ask DMT"**: add `#contact` as a link under a question's sources, and the answer ends with DMT's contacts.
- **The greeting** is the section text `chatbot.welcome`.
- **How fresh**: publishing in `/admin` shows at once. Changes made elsewhere show within two minutes, or at once when the database can reach `/api/revalidate` (`WEBSITE_REVALIDATE_SECRET`, see `supabase/README.md`).

## Image assets: action needed

| File | Status |
| --- | --- |
| `public/images/slide-01-birth-of-a-hero.jpg` | **Client's choice, AI-enhanced.** Made from `assets/photos/Muay Thai Team Training Portrait.png`, the client's image-tool version of the group photo (the one in the "neon" mockup). The faces and background differ from the real photograph: an exception to the rule below, chosen by the client. Only 1672×941. Used as-is on phones. |
| `public/images/slide-01-birth-of-a-hero.desktop.jpg` | **Generated** from the same file by `scripts/extend-photo.py`: the photo with the gym continued 960px to the left and 320px up. The extra room is the photo's own background (windows, bags, floor, ceiling) repeated larger around the room's vanishing point, as the room would continue towards the camera. No one is copied: the script refuses to save if any of it would come from where the people are. Re-run it whenever the slide-01 photo changes. |
| `public/images/slide-01-birth-of-a-hero.interim.jpg` | **Not used, kept to switch back.** The group photo extracted from the client's first mockup by `scripts/prepare-interim-hero-photo.py`, people unchanged, with a synthetic dark gym continuation on the left 520px. To switch back, set slide 01's `src` to it with `width: 1592`, `height: 841` and `extendedLeft: 520`, then re-trace the arcs. |
| `public/images/headline-birth-of-a.png`, `headline-hero.png` | **Not shown since chapter 01 moved to the neon design** (live-type headline). Kept as the reference scale for the brush lettering (`ART_REFERENCE_WIDTH`). |
| `public/images/slide-02-mobile-muay-thai.jpg` | Client photo, the client's choice for chapter 02: a student in a FIGHTER shirt kicking pads held by a coach. The original (`assets/photos/slide 2 picture.jpeg`) is **only 720×1080** and looked soft at desktop size, so this is it enlarged 3× (2160×3240) by AI super-resolution: `scripts/upscale-photo.py` (Real-ESRGAN, no face restoration, so the people are unchanged) → `assets/photos/slide 2 picture (enhanced).jpg` → `prepare-photos.py`. A larger original would replace both. |
| `public/images/textures/paper-edge.webp`, `paper-edge-m.webp`, `brush-red.webp`, `brush-corner.webp` | **Generated** by `scripts/render-paper-textures.py`: chapter 02's torn paper edge (desktop and phones), the red stroke behind the headline, and the red corner sweep. Each is drawn on the mockup's 1672×941 grid. Re-run the script after changing it; the output is deterministic. |
| `public/images/slide-03-learning.jpg` | Client's choice for chapter 03 (`assets/photos/learning.png`): students planning at a whiteboard. Probably made with the same image tool as the mockup. Used as-is on phones. |
| `public/images/slide-03-learning.wide.jpg` | **Generated** from the same file by `scripts/extend-learning-photo.py`, for desktop: the room's window wall continued 900px to the left and 110px up, so wide screens show the whole photo, right of the copy. No one is copied. Re-run it whenever the photo changes. |
| `public/images/slide-03-developing.jpg` | Client photo (an event with guests). The original (`assets/photos/developing.jpeg`) is **only 810×1080**, so this is it enlarged 3× like slide 02's. A larger original would replace both. |
| `public/images/slide-03-collaborating.jpg` | Client photo (`assets/photos/colaboration.jpeg`): the group on a seaside terrace. |
| `public/videos/slide-04-csr-partnerships.mp4`, `.mobile.mp4` | Client's choice for chapter 04 (`assets/videos/slide 4.mp4`): a presentation in a conference room, 16.6 seconds, no sound. It **looks like stock footage**, an exception to the rule below: confirm the licence before launch, or replace it with the academy's own. Made by `scripts/prepare-video.py` (8.5 MB for desktop, 1.9 MB for phones; the original is 12 MB). |
| `public/images/slide-04-csr-partnerships.jpg` | **Generated** by the same script: the video's first frame, shown until it plays. |
| `public/images/impact/*.webp` | Made by `scripts/extract-impact-art.py`. The framed photo (`photo.webp`, with its red outline and brush strokes) and the red slash under it (`red.webp`) are **cut from the upgraded mockup**: its picture is the client's photo (`public/images/impact/impact pic.jpg`) as edited for the mockup, with the referee moved in and a crowd and lights behind, so the client's own file can't reproduce it. The cut was enlarged 2× with Real-ESRGAN first (`assets/impact/frame-x2.png`, see the script's notes). The pale corner paint is from the first mockup. `impact pic.jpg` is no longer shown on the page. |
| `public/images/stories/*.webp` | **Cut from the client's mockup** by `scripts/extract-stories-art.py`: the backdrop with its copy painted out (`backdrop.webp`), the athlete for phones (`athlete.webp`) and the three card photos. They are only as large as in the mockup and **look AI-generated**, an exception to the rule below. Replace them with real photos of the real people in each story. |
| `public/images/programmes/*.webp` | **Cut from the client's mockup** by `scripts/extract-programmes-art.py`: the paper with everything painted out (`paper.webp`), the black and red brush strokes with their alpha (`brush-top.webp`, `brush-bottom.webp`), and the four card photos, upright, with the space around each slanted card filled in from the photo. The first card's red tint is taken out, so any card can be the highlighted one. All four cards now show **client photos** instead (`academy.jpeg`, `mobile.jpeg`, `building midset.jpeg` and `CRS.jpeg` in `assets/photos/`, via `CLIENT_PHOTOS` in the script: each scaled across its card, placed at the top so the people sit clear of the copy, and darkened towards its foot so the white copy reads; the workshop photo's caption strip is cut off). To change one, point its `CLIENT_PHOTOS` entry at another file and run the script. |
| `public/images/reach/*.webp` | **Cut from the client's mockup** by `scripts/extract-reach-art.py`: the backdrop with everything painted out (`backdrop.webp`: the dusk mountains, the wave and its red light, the paper), the map in two layers with alpha (`map-peninsula.webp`, `map-borneo.webp`; the pins and pointers are drawn by the page), the three region photos and the three engagement photos (their copy painted out). All are only as large as in the mockup and **look AI-generated**, an exception to the rule below. The map is the mockup's drawing, not an accurate map of Malaysia. Replace the photos with real ones of each region and engagement. |
| `public/images/news/*.webp` | The story photos are **the client's own**, from DMT's Instagram posts (originals in `assets/photos/`: `ISBCE 2026.jpg`, `DMT x BTMMA Academy Batch.jpg`, `MayBank.jpg`, `DMT Academy Batch 13.jpg`, `winning streak in Thailand.jpg`, `Karisma Arena.jpg`, `imranharith_DPlOUPDkbb1_1.jpg`), saved as WebP (the large ones cut to at most 1600 px wide). `Karisma Arena.jpg` is only 607×341, so its copy is enlarged 3× and set on a dark ground above and below (1820×1365) to fill the cards. The red strokes in the carousel's corners (`carousel-brush-tr.webp`, `carousel-brush-bl.webp`, alpha) are **cut from the client's carousel mockup** (`assets/news/news-carousel-mockup.png`, 1774×887) by `scripts/extract-news-carousel-art.py`; the rest of the section is live. `card-brush.webp`, the backdrop, strokes, leaves and story photos cut from the first mockup by `scripts/extract-news-art.py` are no longer shown. |
| `public/images/partners/*.webp` | **Cut from the client's mockup** by `scripts/extract-partners-art.py`: the handshake photo with its brushed edge and red strokes (`photo.webp`, alpha; `photo-m.webp` for phones), the red strokes in the bottom corners (`brush-bl.webp`, `brush-br.webp`), the "Become a Partner" band with its copy painted out (`band.webp`), the three collaboration photos (`card-1/2/3.webp`) and **the three partner logos as the mockup draws them** (`logo-*.webp`). The photos and logos were enlarged 2× by AI super-resolution first: `--crops DIR` writes the crops, `scripts/upscale-photo.py` enlarges them into `assets/partners/`, and `--enhanced assets/partners` uses those. The photos **look AI-generated**, an exception to the rule below, and the main one shows a partner's polo shirt. The logos are not the organisations' own artwork: replace them with their official files (SVG if possible) once each partnership and its use of the logo is confirmed. The Maybank, INSKEN, AIU, PETRONAS and YaSan Hatalega cards use **client photos** instead (`MayBank.jpg`, `imranharith_DPlOUPDkbb1_1.jpg`, `ISBCE 2026.jpg`, `lecture.jpeg`, `mobile moy.jpeg` in `assets/photos/`), cut to the card's shape by `scripts/prepare-partner-photos.py` (`card-maybank.webp`, `card-insken.webp`, `card-aiu.webp`, `card-petronas.webp`, `card-yasan.webp`). Their logos, and INSKEN's, are **the client's files** (`logo-maybank.png`, `logo-albukhary internationa university.png`, `logo_INSKEN.webp` in `assets/logos/`): the same script trims them (`logo-maybank.webp`, `logo-aiu.webp`, `logo-insken.webp`). Maybank's and AIU's are emblems without the name, so the site sets the name in type beside them (`lockup` in `src/data/partners.ts`). |
| `public/images/locations/*.webp` | **Cut from the client's mockup** by `scripts/extract-locations-art.py`: the misty paper (`backdrop.webp`), the dark gym panel with the athlete and its slanted edge (`panel.webp`, alpha; `panel-m.webp` for phones), the two glowing landmasses (`map-peninsula.webp`, `map-borneo.webp`, alpha: the pins, tags and dashed rings are painted out and drawn live), the red strokes in two corners (`brush-tr.webp`, `brush-bl.webp`), the four location photos (`card-1…4.webp`) and the band with its copy painted out (`band.webp`). The backdrop and panel run on past the stage (mirrored mountains, the panel's edge continuing its slant) for screens of other shapes. The panel, map and photos were enlarged 2× by AI super-resolution first (`--crops`, `scripts/upscale-photo.py` into `assets/locations/`, `--enhanced assets/locations`). The athlete **looks AI-generated** and the four landmark photos **look like stock or AI images**, exceptions to the rule below. Under each tag the mockup's coastline is hidden, so it is guessed there; the live tags cover it again. |
| `public/images/involved/*.webp` | **Cut from the client's mockup** by `scripts/extract-involved-art.py`: the high-five photo with its curved white edge and red strokes (`photo.webp`, alpha; `photo-m.webp` for phones), the two white cards' photos with the wave under them (`card-1.webp`, `card-3.webp`), the whole red card with its copy painted out (`card-2.webp`) and the red strokes in the bottom corners (`brush-bl.webp`, `brush-br.webp`). The headline's and intro's ends that lay over the photo's white edge are painted out. The photos were enlarged 2× by AI super-resolution first (`--crops`, `scripts/upscale-photo.py` into `assets/involved/`, `--enhanced assets/involved`). They **look AI-generated or like stock images**, exceptions to the rule below. The site now shows **client photos** instead: in the three cards (`PROGRAM.jpeg`, `building midset.jpeg`, `glove.jfif` in `assets/photos/`) and top right (`academy.jpeg`, lightly graded, with the mockup's red strokes kept over it), set into those shapes by `scripts/compose-involved-photos.py` (`join.webp`, `partner.webp`, `support.webp`, `top.webp`, `top-m.webp`); the cut-out art stays as its templates. |
| `public/images/contact/*.webp` | **Cut from the client's mockup** by `scripts/extract-contact-art.py`: the dark top corners with their red strokes (`corner-tl.webp`, `corner-tr.webp`, alpha) and those strokes running on past the stage's sides for wide screens (`corner-*-ext.webp`), the athlete with the red stroke behind him (`photo.webp`, alpha), the footer's dark ground with its red wave, every word and icon painted out (`footer.webp`) and the Kuala Lumpur skyline (`skyline.webp`, alpha). The mockup's "DMT" wordmark is painted out: the footer shows DMT's official logo (`discover-muaythai-logo.png`) there. The photo was enlarged by AI super-resolution first (`--crops`, `scripts/upscale-photo.py` into `assets/contact/`, `--enhanced assets/contact`). The athlete **looks AI-generated**, an exception to the rule below. |
| `public/images/shop/*.webp` | **Cut from the client's shop mockup** (`assets/shop/shop-mockup.png`, 1024×1536) by `scripts/extract-shop-art.py`: the four featured product shots on the cards' flat grey with the badges and hearts painted out (the tee's and hoodie's left shoulder, which the badge covered, mirrored back from the right) (`product-tee/hoodie/gloves/jersey.webp`, the grey set back to #f2f2f2 after enlarging), the hand wraps, bottle and cap from the category photos (`product-wraps/bottle/cap.webp`) and the banner's hands wrapping, its button painted out (`banner.webp`). All were enlarged 4× by AI super-resolution (`--crops`, `scripts/upscale-photo.py` into `assets/shop/`, `--enhanced assets/shop`). They **look AI-generated** and show merchandise that may not exist: replace them with photos of DMT's real products. The products, prices and sizes are the mockup's placeholders (`src/data/shop.ts`). |
| `public/images/shop/rail/*.webp` | The hero rail's garments (front, back and side of each), made by `scripts/make-rail-garments.py` from the clothing-rail component's own demo photographs (21st.dev, kept in `assets/shop/rail-src/`): the demo's prints, which are other brands' names, are painted out, two pieces are recoloured (the heather hoodie to black, the lilac crewneck to DMT red) and the Discover Muaythai logo is printed on. They are **stand-ins**, not DMT's real range: replace them with DMT's own photos on hangers (645×1000, transparent ground, the hook at the top) and set the names in `railPieces` (`src/data/shop.ts`). |
| `public/images/shop/og/*.jpg` | Link-preview pictures for the product pages (`/shop/<product>`), 1200×630 JPEG, made by `scripts/make-shop-previews.py` from the product and rail photos. WhatsApp shows the first product link in a shop order message with this picture (a WhatsApp link can only carry text, not a picture). Re-run the script after changing a product photo. |
| `public/images/discover-muaythai-logo.png` | **Official logo.** Taken from the client's logo file with its white page removed by `scripts/prepare-logo.py` (badge and lettering unchanged). |

The client's original photo files are kept in `assets/photos/`, and the partners' logo files in `assets/logos/` (not deployed: only `public/` is served). `scripts/prepare-photos.py` makes the hero's web copies; the section scripts above make the rest. `team photo.jpg`, `classroom.jfif`, `trophy.jpg` and `beach jogging.jpg` (chapters 02's, 03's and 04's photos before their redesigns) are kept there but not used.

**To swap chapter 04's video:** replace `assets/videos/slide 4.mp4`, run `python scripts/prepare-video.py`, then update `image.video` (`zoom`, `origin`) and `durationMs` in `src/data/heroSlides.ts`. The script strips any sound (`-an`).

**To swap a slide's photo:** replace its `public/images/slide-0X-….jpg` file, then update that slide's `alt` text (and `width`/`height`) in `src/data/heroSlides.ts`. While `npm run dev` is running, delete `.next/dev/cache/images` to see the new photo, because the dev server caches resized images by file name. Slide 01 also has a desktop version: a new photo needs a new one (`scripts/extend-photo.py`, whose vanishing point and people-free zones are set for the current photo), or remove `image.desktop` to fall back to the plain photo.

Use only authentic Discover Muaythai photography. Never use stock or AI-generated people.

## Headline lettering

All four chapters now use live Montserrat type (the `neon` and `paper` designs). Chapters in the `brush` design get lettering artwork instead: a worn white condensed italic over red dry-brush italic, taken from the first mockup's chapter-01 lettering. It is rendered by:

```bash
python scripts/render-headline-art.py          # needs numpy, scipy, Pillow
```

The script reads the headline copy from `src/data/heroSlides.ts`, so **re-run it after changing a headline**. It writes `public/images/headlines/<id>-lead.png` / `-accent.png` and `src/data/headlineArt.generated.json`. Output is deterministic. Fonts are Anton and Barlow Semi Condensed Black, both under the SIL Open Font License, in `scripts/fonts/` with their licence files. The plain-text headline stays in the page for screen readers and search engines.

## Icons and link previews

- `src/app/favicon.ico` and `icon.png` show the logo's own "M" glyph on the badge's dark grey. `apple-icon.png` (iPhone home screen) shows the full badge.
- `src/app/opengraph-image.jpg` is the preview image when the link is shared on WhatsApp, Facebook and so on. It's a 1200×630 screenshot of slide 01, so re-capture it if that slide changes.
- **Hosting:** on Vercel the preview image URL is worked out automatically. On any other host, set `NEXT_PUBLIC_SITE_URL` (for example `https://discovermuaythai.org`), or shared links show no image.

## Performance

The hero is built to stay smooth on mid-range phones:

- The ambient effects (particles, breathing glow, red texture) switch on only after the page has loaded, so they never slow the first paint.
- The camera move on each photo runs on the graphics chip (a Web Animation), not in JavaScript on every frame.
- The red brush texture is a pre-rendered image in `public/images/textures/`, not noise generated in the browser. It is two layers (soft drag marks plus fine grit) to keep it small: 54 KB instead of 300 KB. Chapter 02's paint is about 150 KB on desktop and 25 KB on phones. It loads with the slide before it, and each device fetches only its own files.
- **Nothing runs on every frame.** The slideshow's timer looks at the clock ten times a second, and only while the hero is in view; its red bar is one animation (`useCarousel.ts`, `HeroProgress.tsx`). A per-frame loop keeps the browser redrawing the whole page for as long as it is open.
- **Entrances run on the graphics chip.** Wrap every set of variants that moves something (`x`, `y`, `scale`…) in `composited()` (`src/lib/composited.ts`). Left out, the library works the move out in JavaScript on every frame.
- **What is out of view rests** (`RestOffScreen.tsx`): the browser skips far-away sections, which keep their measured height, and looping animations there stop. A looping element that isn't an icon button needs `data-loops` to stop in the unseen part of a swiped row.
- **No full-screen blends or blurs over moving pictures.** The hero once had a film grain (`mix-blend-overlay`): it changed colours by about 2 shades in 255 and took a third of the frames. The top bar is nearly solid instead of blurred for the same reason.
- Phones show half the particles.
- The animation library loads only the features the hero uses.
- Photos are served at quality 75. The colour grade hides any compression.

Measured with Lighthouse on a production build (median of 3 runs): desktop scores about 85 for performance and mobile about 65, with 100 for accessibility, best practices and SEO. The photo appears in under a second on a normal connection. The remaining mobile cost is the JavaScript start-up of React and the animation library.

## Stories section

"Every journey starts somewhere", below the impact section, follows the client's mockup (`public/images/Every Journey Starts Somewhere.png`, 1672×941). Desktop sizes are mockup pixels times `--u`; the eyebrow has the chevrons instead of the straight rule.

- **Entrance**: the backdrop settles (a slight zoom and drift) as the dark shade lifts. The headline lines rise in, then the cards slide in one by one, their photos opening from the right and their icons drawing on, then the featured story and "Explore all stories" (`CUE` in `StoriesSection.tsx`). Scrolling back up resets them. On phones each part plays as it scrolls into view.
- **Wide screens**: the copy and cards fill only the middle 800 px of the mockup's height, so on screens wider than the mockup the section is sized to that band and the art's empty top and bottom run off the screen. The scene then fills the width instead of leaving dark margins at the sides, and the copy on the left moves out into any margin that is left (`--sx`). The cards stay on the dark panel's curved edge. At the mockup's proportions and narrower nothing changes.
- Each card is one link. On hover the photo zooms and the arrow moves.
- The mockup's "01 / 04" counter is left out because there is only one featured story with a large photo. It can come back as a small slider once there are more stories and photos.

## Wide screens (sections below the stories)

The programmes, reach, news, partners, where we work, get involved and contact sections use `stage-fill` (`globals.css`). On screens wider than the mockup (1672×941), `--u` follows the width rather than the height, up to the same limit as the stories section (the stage at most 941/800 of the screen height, so the type is the same size from section to section). Each section then grows with its stage, at most about 18% taller than the screen, instead of leaving dark margins at the sides. Their entrances are timed over the whole section coming into view (`t` 1 = its foot at the foot of the screen), so the parts below the first screen still play as they come up. At the mockup's proportions or narrower, and on phones and tablets, nothing changes.

## Programmes section

"Our Programmes & Services", below the stories, follows the client's mockup (`public/images/Our Programmes and Services Showcase.png`, 1672×941), on the same `--u` grid. The eyebrow has the chevrons instead of the straight rule. The nav's "Programmes" link (`#programme`) lands here.

- **Backdrop**: the black and red brush strokes slide in from the left (scrubbed with the scroll).
- **Entrance**: the headline rises in, the divider draws down, then the four cards are dealt in from the right one by one. Each photo settles from a close-up, each icon tile pops in and draws its icon, then the controls come in (`CUE` in `ProgrammesSection.tsx`). It resets when scrolled back up.
- **Highlighted card**: one card is wider, taller and tinted red, with a glow (the first, as in the mockup). The arrows and dashes move the highlight, and so do hovering a card (after a short pause, so passing over one does not) and focusing it with the keyboard. Each card is one link.
- **Phones**: the cards are a swiped row that snaps. The card in the middle is the highlighted one, and the arrows and dashes scroll the row.
- The cards lean like the mockup's (`skewX(-6.5deg)`), while the photo, text and icons inside stay upright: each line of copy keeps to the slant, as in the mockup.
- The cards and their photos have their own GPU layers (`will-change`), so their shadows and photos are not repainted while they slide in.
- "Parteerships" in the mockup is spelt "Partnerships" here.

## Reach section

"Our Reach & Current Engagements", below the programmes, follows the client's mockup (`public/images/Malaysia Reach & Engagements.png`, 1672×941), on the same `--u` grid: the dark map half and "Recent Engagements" on the paper below, together on one stage. The eyebrow has the chevrons; "Recent Engagements" keeps the mockup's red rule, since it is a heading, not an eyebrow.

- **Backdrop**: the dusk settles (a slight zoom) as its shade lifts.
- **Entrance**: the headline rises, the intro follows, the figures count up as their icons draw, then the buttons. The peninsula rises into place, Borneo lights up after it, and the pins pop in one by one and keep pulsing. Each region's pointer then draws from its card's edge to the pin and the card opens there. "Recent Engagements" comes in last, its cards rising one after another (`CUE` in `ReachSection.tsx`).
- **Recent Engagements**: the cards are the news stories (`engagementFrom` in `data/reach.ts`: tag, title over two lines, date, photo), so a new story shows here too. The arrows move the row one card at a time and it goes round (the row is drawn twice and jumps back when it has moved a whole set). The dashes jump to a card. Phones: a swiped row.
- **Buttons**: "View All Engagements" is the site's neon button (red ring, black inside), not the mockup's filled red. "Watch in Action" is the play link used on the hero.
- **Phones**: the map gets a box of its own under the copy, the region cards are listed under it, and a drawn wave separates the dark from the paper.

## News section

"News & Updates", below the reach, follows the client's carousel mockup (`assets/news/news-carousel-mockup.png`, 1774×887). The heading keeps the `--u` grid; the carousel is drawn in the carousel mockup's pixels (`--k`). The eyebrow has the chevrons instead of the straight rule.

- **Stories**: DMT's own news, from its Instagram posts (`data/news.ts`). A story's date is the post's only when the post gives it; otherwise the batch or occasion is shown instead (`dateLabel`), never an invented date.
- **Backdrop**: the red strokes come in from the top-right and bottom-left corners (scrubbed with the scroll).
- **Entrance**: the headline rises, the divider draws down and the intro follows, then the carousel rises in and "View All Updates" comes last (`CUE` in `NewsSection.tsx`). On phones each part plays as it scrolls into view.
- **Carousel** (`NewsCarousel`, desktop): a cover-flow in real 3D. One story stands in the centre (large, with its summary and the "Featured" tag), two either side turned inwards and set back (tag, date and title), the rest out of sight behind, each with a reflection. One camera's perspective gives the sizes, foreshortening and overlap, fitted to the mockup's card corners. The arrows, the dots, the arrow keys and dragging turn it. It turns by itself every 4 seconds while in view, holds while the pointer or focus is in it and for 6 seconds after any use, and stops for good with its pause button (WCAG 2.2.2); never with reduced motion. A screen reader announces the story in the centre.
- **Phones and tablets** (`NewsSwipe`): one card at a time in a swiped row (the next one peeks in), with a dot per story. From 1024px wide (tablets in landscape) the page uses the carousel.
- **Focus rings** are dark on the paper (the `focus-ink` class; the reach section's paper half has it too). The global white ring is in the base layer of `globals.css`, so these classes can override it.

## Partners section

"Our Partners & Collaborators", below the news, follows the client's mockup (`public/images/Trusted Partnerships, Shared Impact.png`, 1671×941), on the same `--u` grid. The nav's "Partners" link (`#partner`) lands here. The eyebrow has the chevrons instead of the mockup's red bar; "Organisations We've Worked With" keeps its short red rule, since it is a heading, not an eyebrow.

- **Backdrop**: the photo slides in under its brushed edge and the red strokes come in from the bottom corners (scrubbed with the scroll).
- **Entrance**: the headline rises, the intro follows, then the logo strip comes up and its logos slide in. "Featured Collaborations" rises, the cards come up one after another (each photo settling, its tag popping in), and the "Become a Partner" band comes last, its handshake tile springing in (`CUE` in `PartnersSection.tsx`). It resets when scrolled back up. On phones each part plays as it scrolls into view.
- **Wide screens**: the photo runs from its place in the design to the screen's right edge, scaled up if the screen is wider than the mockup (about 20% at 1920×865). Its foot fades out where it shows past the end of the logo strip: a CSS mask fades it from the strip's top line down, so nothing above the strip changes. The stage sits at the top of the section, because the photo runs off the top.
- **Logo strip** (`LogoMarquee`): the logos glide left without end, each followed by its rule, fading in and out at the strip's ends. The track holds the logos four times over and slides half its width before starting again, so the join never shows; it is a CSS animation of the transform alone, so it stays smooth. Hovering pauses it. With reduced motion it stands still with one set of logos centred. Emblems without the name (Maybank's, AIU's) get the name set in type beside them (`PartnerLogo`). The mockup's "and other community partners." line was taken out at the client's request.
- **Featured Collaborations** is a row of six cards (Maybank, INSKEN, AIU, PETRONAS, IQUINAS, YaSan Hatalega) that scrolls sideways, snapping to a card. The arrows beside "View All Partnerships" move it one card at a time and dim at its ends (`useRowScroll`); its edges fade where cards run past them.
- **Phones**: the photo gets a box of its own under the intro, the logos glide through the strip, and the cards and the band are stacked.
- The headline is Montserrat Black (heavier than the other sections' ExtraBold, as in this mockup). The cards are drawn the same width; the mockup's differ slightly.
- Each collaboration card is one link (named by its partner and kind of work). "View All Partnerships" and "Start a Conversation" (to `#contact`, like the nav's Contact link) are links too.

## Where We Work section

"Where We Work", below the partners, follows the client's mockup (`public/images/Where We Work in Malaysia.png`, 1672×941), on the same `--u` grid. The eyebrow has the chevrons instead of the mockup's red bar, and starts where the headline does; the short red rule under the intro stays (it is a divider, not an eyebrow).

- **Backdrop**: the gym panel slides in under its slanted edge, the paper settles, and the red strokes come in from the corners (scrubbed with the scroll).
- **Entrance**: the headline rises line by line, the intro and its rule follow, and the three figures come in with their icons ("4" counts up). The map's dashed rings open out, the peninsula and Borneo settle in, and the pins drop onto the map with their tags sliding out. The four cards come up one after another (each photo settling, its coloured lip drawing in), and the "Bring DMT to Your Community" band comes last (`CUE` in `LocationsSection.tsx`). It resets when scrolled back up. On phones each part plays as it scrolls into view.
- **Other screens**: the stage sits in the middle of the section. On wider screens the dark panel carries on to the left edge and the paper and mountains to the right; on taller ones (down to 5:4) both carry on above and below. The strokes sit in the screen's corners.
- **Phones**: the athlete is a band at the top of a dark block holding the copy and figures; the map follows on the paper at the screen's width (its tags placed for phones, `phone` in `data/locations.ts`), then the cards (two across on tablets) and the band.
- The headline is Montserrat ExtraBold, as in this mockup. The map's tags and pins and the cards' icons are drawn live (lucide icons for the shop front, pins, people and dumbbell, which the mockup draws a little differently). The four cards are drawn the same width; the mockup's differ by a few pixels.
- Each card is one link (named by its place and what DMT does there). "Get in Touch" goes to `#contact`, like "Start a Conversation" above it.

## Get Involved section

"Get Involved" ("Be Part of DMT's Impact."), below where we work, follows the client's mockup (`public/images/Get Involved_ Make DMT’s Impact.png`, 1671×941), on the same `--u` grid. Its `id` is `get-involved`, so the nav's "Get Involved" button scrolls here. The eyebrow has the chevrons instead of the mockup's red bar, and starts where the headline does.

- **Backdrop**: the photo slides in under its curved edge and the red strokes come in from the bottom corners (scrubbed with the scroll).
- **Entrance**: the headline rises, the intro follows, then the three cards come up one after another (each photo settling, its icon tile popping in, the features and button following), and the "Who Can Get Involved?" strip comes last, its rules drawing down (`CUE` in `InvolvedSection.tsx`). It resets when scrolled back up. On phones each part plays as it scrolls into view.
- **Other screens**: the stage sits at the top of the section. On wider screens the photo grows to reach the screen's right edge and fades out behind the cards; the strokes sit in the screen's corners.
- **Phones**: the copy, then the photo in a box of its own, the cards one under another (two across on tablets, the third centred under them) and the strip with its five groups in a grid.
- The headline is Montserrat ExtraBold. Its "f" is wider than the mockup's lettering, so the red words start a little later and are set slightly tighter to end where the mockup's do. The icons are lucide's, except the group of three people (lucide only has two), drawn in `InvolvedIcon.tsx`.
- The three buttons are links: "Enquire About Training" (`#enquire-training`) and "Contribute or Support" (`#support`) go to placeholder anchors; "Discuss a Partnership" goes to `#contact`.

## Call to action and footer

The last screen, below get involved, follows the client's mockup (`public/images/DMT Malaysia Youth Empowerment Footer.png`, 1671×941), on the same `--u` grid: "Let's Create More Opportunities for Young People." with three buttons on a white card, over the footer. Its `id` is `contact`, so every "Get in Touch", "Start a Conversation" and "Discuss a Partnership" link on the page, and the nav's Contact link, land here. The eyebrow has the chevrons instead of the mockup's red bar, and starts where the headline does.

- **Backdrop**: the red-stroked corners come in from the sides and the footer's wave settles (scrubbed with the scroll).
- **Entrance**: the headline rises line by line, the intro and the athlete follow, the red rule draws down and the three buttons slide in. Then the logo and tagline, the social capsule's buttons popping in, the column rules drawing down, the three columns one after another, and the copyright last (`CUE` in `ContactSection.tsx`). On phones each part plays as it scrolls into view.
- **Other screens**: the stage sits at the top. The white panel, the footer's ground (stretched across) and the skyline (at the right edge) run on to the screen's edges, and the panel's rounded corner sits at the screen's right edge. The corners stay with the card, as in the mockup; on wider screens their strokes run on past the stage's sides and fade out (`corner-*-ext.webp`). On taller screens the ground's foot melts into the plain dark below the stage.
- **Phones**: the call to action on white (copy, the athlete, the buttons one under another), then the footer on dark: logo, tagline and the social buttons in a row, the quick links two across, the ways in, the contact details, and the copyright with room under it for the floating buttons. Tablets put the columns two across.
- The footer shows DMT's official logo (the nav's, `brand.logoSrc` in `data/navigation.ts`) where the mockup draws a "DMT" wordmark.
- The footer's text is Figtree, its headings Montserrat ExtraBold italics with a red slash. The social marks are the platforms' own (Facebook, X, Instagram, YouTube, in their colours); they and the WhatsApp and three-person marks are drawn in SVG in `ContactIcons.tsx` (lucide has none). The rest are lucide's.
- The focus rings are dark on the white card and white on the dark footer.

## Open TODOs

- **Confirm the impact section's figures** (140+, 80%, 10%, 14) with DMT, then remove its note (`data/impact.ts`).
- **Confirm the key facts on chapter 01** ("140+ Youth Empowered", "60%+ Further Education"). They come from the mockup and must be verified figures before launch.
- **Confirm chapter 02's cards** (Schools & Youth Groups, Corporate & Workplaces, Communities & Private Groups) and its copy with the client. They come from the mockup.
- **Confirm chapter 04** (the "CSR Partnerships" copy and the video) with the client.
- **WhatsApp button:** points at a **test number** for now. Replace it with the academy's number before launch (`contactLinks` in `data/navigation.ts`, as `https://wa.me/<number>`). The chat button needs a chat service or contact page.
- The Programmes and About Us dropdown entries are suggestions (`TODO(content)` in `data/navigation.ts`). The search button has no search yet.
- Navigation and CTA links are placeholder anchors (`TODO(links)` in `data/`).
- "Watch our story" (chapter 01), "Watch in Action" (chapter 02) and "See the Experience" (chapter 03) have no video yet; "Book a Training Programme" needs a booking page or form.
- **The stories are placeholders from the mockup** (`TODO(content)` in `data/stories.ts`): the featured story and the three cards need real people, real photos and their consent. Their links go to placeholder anchors.
- **Confirm the four programmes and their copy** with the client (`TODO(content)` in `data/programmes.ts`). The cards and "Explore All Services" link to placeholder anchors.
- **Confirm the reach section's figures** (3 regions, 15+ programmes, 20+ partners) and regions with DMT. "Recent Engagements" shows the news stories. Its links (regions, engagements, "View All Updates", "View All Engagements", "Watch in Action") are placeholder anchors.
- **News stories** (`data/news.ts`) are DMT's Instagram posts. Five of them have no date in the post and show the batch or occasion instead (`TODO(content)`): add the real dates when DMT has them. Their links ("Read Full Story", the cards, "View All Updates") are placeholder anchors.
- **Confirm every partner before launch** (`TODO(content)` in `data/partners.ts`): Maybank, INSKEN and AIU are the client's own partners, with the client's photos and logos. PETRONAS, IQUINAS and YaSan Hatalega come from the mockup, which may have made them up; their logos are the mockup's drawings. Showing a company's name and logo says it works with DMT, so each one needs DMT's confirmation and the organisation's permission, with its official logo file. **IQUINAS's card still shows the mockup's photo**: it is waiting for the client's "team build" photo. The main photo shows a man in a PETRONAS polo shirt: it is AI-generated, so replace it with a real photo from a real partnership. The links (the cards, "View All Partnerships") are placeholder anchors.
- **Confirm the where-we-work section with DMT** (`TODO(content)` in `data/locations.ts`): the four locations, "Dragon Muay Thai Gym … in Jalan Alor", the figures (4 locations) and the copy are the mockup's. The athlete photo looks AI-generated and the landmark photos look like stock or AI images: replace them with DMT's own where it has them, or confirm their licence. The cards link to placeholder anchors.
- **Confirm the get-involved section with DMT** (`TODO(content)` and `TODO(links)` in `data/involved.ts`): the three ways in, their features and the copy are the mockup's; the training and support buttons go to placeholder anchors until the enquiry forms or pages exist. The photos are now DMT's own.
- **Confirm the call to action and footer with DMT** (`TODO(content)` and `TODO(links)` in `data/contact.ts`): the email address (info@dmtmalaysia.org) and the copy are the mockup's, and the phone number is the mockup's placeholder ("+60 3-XXXX XXXX", shown as plain text until there is a real one). "Get in Touch" opens an email to that address. Facebook and Instagram go to DMT's profiles (in a new tab); X, YouTube, "Book a Meeting", Privacy Policy and Terms of Use go to placeholder anchors, and WhatsApp to the floating button's test number. The copyright year is fixed (2026): update it each January.
