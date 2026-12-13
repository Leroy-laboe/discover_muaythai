import type { HeroImage, HeroSlide } from "@/types/hero";

/*
 * Chapter 03's gallery: the client's three photos (assets/photos →
 * scripts/prepare-photos.py). On desktop each fills the screen, sharp, behind
 * the copy, as in chapter 01.
 */
const LEARNING: HeroImage = {
  // "learning.png": the size of the design mockup, and its whiteboard matches the
  // mockup's, so it was probably made with the same image tool (the client's choice).
  src: "/images/slide-03-learning.jpg",
  expectedFile: "slide-03-learning.jpg",
  alt: "Discover Muaythai Academy students planning a project together at a whiteboard",
  width: 1671,
  height: 941,
  // The room continued to the left and top (scripts/extend-learning-photo.py: no one is
  // copied), so wide windows show the whole photo, right of the copy.
  desktop: {
    src: "/images/slide-03-learning.wide.jpg",
    width: 2571,
    height: 1051,
    left: 900,
    top: 110,
  },
  status: "final",
  frame: "full",
  // Phones: the students' faces, clear of the logo.
  focal: { mobile: "34% 50%", tablet: "58% 50%", desktop: "100% 0%" },
  grade: "contrast(1.05) saturate(1.06) brightness(1.06)",
  // Push in towards the whiteboard.
  motion: { zoom: 1.06, pan: [-1, 0], origin: "70% 10%" },
};

const DEVELOPING: HeroImage = {
  // "developing.jpeg" is only 810×1080: enlarged 3× by AI super-resolution
  // (scripts/upscale-photo.py, no face restoration). A larger original would replace it.
  src: "/images/slide-03-developing.jpg",
  expectedFile: "slide-03-developing.jpg",
  alt: "Discover Muaythai students and guests at an event, listening to a speaker beside a presentation screen",
  width: 2430,
  height: 3240,
  status: "interim",
  frame: "full",
  // Portrait: the stage, the students in a row and the audience.
  focal: { mobile: "50% 52%", desktop: "50% 55%" },
  grade: "contrast(1.06) saturate(1.05) brightness(1.04)",
  motion: { zoom: 1.06, pan: [-1, 0], origin: "40% 50%" },
};

const COLLABORATING: HeroImage = {
  src: "/images/slide-03-collaborating.jpg",
  expectedFile: "slide-03-collaborating.jpg",
  alt: "A group of Discover Muaythai students in team shirts striking fighting poses on a seaside terrace",
  width: 2048,
  height: 1152,
  status: "final",
  frame: "full",
  focal: { mobile: "50% 50%", desktop: "55% 50%" },
  // Bright overcast sky: brought down a little to sit with the dark design.
  grade: "contrast(1.06) saturate(1.05) brightness(0.92)",
  motion: { zoom: 1.06, pan: [-1, 0], origin: "50% 55%" },
};

/**
 * The four chapters of the homepage hero.
 *
 * Content rules:
 *  - Only authentic Discover Muaythai photography. Never stock or AI-generated people.
 *  - Never invent achievements, statistics or success stories.
 *
 * TODO(links): CTA hrefs are placeholder anchors until the destination pages exist.
 */
export const heroSlides: HeroSlide[] = [
  {
    // Chapter 01 follows the client's second design mockup (the "neon" design):
    // live-type headline, neon buttons, key facts and glowing arcs around the photo.
    id: "birth-of-a-hero",
    chapter: "Birth of a Hero",
    layout: "split-left",
    design: "neon",
    eyebrow: "Birth of a Hero",
    headline: [
      { text: "More Than", tone: "light", size: "lead" },
      { text: "a Fight.", tone: "accent", size: "display" },
    ],
    headlineLabel: "More Than a Fight.",
    subheadline: "Building stronger futures through Muay Thai, education and opportunity.",
    ctas: [
      { label: "Discover Our Impact", href: "#our-impact", variant: "primary", icon: "arrow" }, // TODO(links): /impact
      { label: "Watch Our Story", href: "#our-story", variant: "secondary", icon: "play" }, // TODO(links): story video
    ],
    // Figures from the client's design mockup. CONFIRM with the client before launch:
    // only verified numbers may go live (see content rules above).
    stats: [
      { icon: "people", value: "140+", label: "Youth Empowered" },
      { icon: "education", value: "60%+", label: "Further Education" },
      { icon: "work", label: "Employment\n& Life Skills" },
    ],
    image: {
      // The client's chosen background ("Muay Thai Team Training Portrait", assets/photos →
      // scripts/prepare-photos.py). AI-enhanced by the client: the faces differ slightly
      // from the original group photo (slide-01-birth-of-a-hero.interim.jpg, kept).
      // Desktop places the group as in the mockup: anchored bottom-right, clear of the copy.
      // The desktop version continues the gym to the left and top (the room repeated larger
      // around its vanishing point, scripts/extend-photo.py: no one is copied), so the photo
      // fills the screen behind the copy, as in the mockup.
      src: "/images/slide-01-birth-of-a-hero.jpg",
      expectedFile: "slide-01-birth-of-a-hero.jpg",
      alt: "Discover Muaythai students in fighting stance with their coaches at the training gym",
      width: 1672,
      height: 941,
      extendedLeft: 500,
      desktop: {
        src: "/images/slide-01-birth-of-a-hero.desktop.jpg",
        width: 2632,
        height: 1261,
        left: 960,
        top: 320,
      },
      status: "final",
      frame: "natural",
      // Phones and tablets centre the group in the photo band.
      focal: { mobile: "64% 45%", tablet: "64% 45%", desktop: "50% 50%" },
      // Lifted to the mockup's brightness on the group.
      grade: "contrast(1.05) saturate(1.06) brightness(1.08)",
      // Push in towards the group, drifting gently left.
      motion: { zoom: 1.06, pan: [-1, 0], origin: "64% 50%" },
    },
    // The neon mockup has a clean dark copy side: no red brush texture or red glow.
    // The gym carries on, sharp, behind the copy under a shade; the group stays lit.
    overlay: {
      copyShade: 1,
      // % of the screen width from the left (the photo fills the screen on desktop).
      screenShade: [
        [0, 0.82],
        [18, 0.74],
        [30, 0.58],
        [38, 0.36],
        [44, 0.14],
        [50, 0],
      ],
      topShade: 0.9,
      bottomShade: 0.7,
      texture: null,
      glow: null,
      grain: true,
      // Traced from the mockup and mapped into this photo's pixels: one arc over the group's
      // heads, starting behind the headline; one sweeping up to the right edge.
      arcs: [
        { from: [226, 120], c1: [426, -76], c2: [676, -83], to: [969, -99], hot: 0.29, fade: "both" },
        { from: [874, 922], c1: [1232, 871], c2: [1398, 804], to: [1705, 524], hot: 0.69, fade: "start" },
      ],
    },
  },
  {
    // Chapter 02 follows the client's third design mockup (the "paper" design):
    // the copy on white paper torn along a dry-brush edge, the photo beside it.
    id: "mobile-muay-thai",
    chapter: "Mobile Muay Thai",
    layout: "split-left",
    design: "paper",
    eyebrow: "Mobile Muay Thai",
    headline: [
      { text: "Training That", tone: "light", size: "lead" },
      { text: "Comes to You.", tone: "accent", size: "display" },
    ],
    headlineLabel: "Training That Comes to You.",
    // "\n": the mockup's line breaks on desktop (phones wrap freely).
    subheadline:
      "Bringing professional Muay Thai training,\ndiscipline and personal development\ndirectly to schools, workplaces and communities.",
    ctas: [
      { label: "Book a Training Programme", href: "#book", variant: "primary", icon: "calendar" }, // TODO(links): booking page or form
      { label: "Watch in Action", href: "#watch", variant: "secondary", icon: "play" }, // TODO(links): video
    ],
    // Who the programme visits, from the client's design mockup. CONFIRM with the client.
    stats: [
      { icon: "school", label: "Schools &\nYouth Groups" },
      { icon: "work", label: "Corporate &\nWorkplaces" },
      { icon: "people", label: "Communities &\nPrivate Groups" },
    ],
    image: {
      // The client's choice for this chapter (assets/photos/slide 2 picture.jpeg). The
      // original is only 720×1080 and looked soft at desktop size, so it is enlarged 3× by
      // AI super-resolution (scripts/upscale-photo.py → prepare-photos.py): same people
      // and moment, crisp edges; no face restoration. A larger original would replace it.
      src: "/images/slide-02-mobile-muay-thai.jpg",
      expectedFile: "slide-02-mobile-muay-thai.jpg",
      alt: "A young Discover Muaythai student in a FIGHTER shirt kicks the pads held by a smiling coach",
      width: 2160,
      height: 3240,
      status: "interim",
      frame: "beside",
      // Phones/tablets: the student's head clear of the logo, the coach's face beside it.
      // Desktop: as in the mockup, the student's head near the top.
      focal: { mobile: "50% 4%", tablet: "50% 8%", desktop: "50% 15%" },
      // The mockup's punch: deeper darks and richer colour. No brightness lift (it washed
      // the white wall and skin out and made the photo look soft).
      grade: "contrast(1.2) saturate(1.2)",
      // Push in towards the kick, drifting gently left.
      motion: { zoom: 1.06, pan: [-1, 0], origin: "45% 40%" },
    },
    // The paper design: no glow, arcs or red grunge; the photo's top is shaded for the menu.
    overlay: {
      copyShade: 0,
      topShade: 0.9,
      bottomShade: 0,
      texture: null,
      glow: null,
      grain: true,
    },
  },
  {
    // Chapter 03 follows the client's fourth design mockup: the neon design with a
    // three-line headline, pillars and a gallery panel that plays through three photos.
    // The mockup's photo sits in a dark frame; the client found that too dark and asked
    // for chapter 01's treatment: the photo fills the screen, lit, behind the copy.
    id: "beyond-the-ring",
    chapter: "Beyond the Ring",
    layout: "split-left",
    design: "neon",
    eyebrow: "Sports Entrepreneurship",
    headline: [
      { text: "Beyond the Ring.", tone: "light", size: "lead" },
      { text: "Building Skills.", tone: "accent", size: "display" },
      { text: "Shaping Futures.", tone: "accent", size: "display" },
    ],
    headlineLabel: "Beyond the Ring. Building Skills. Shaping Futures.",
    // "\n": the mockup's line breaks on desktop (phones wrap freely).
    subheadline:
      "Developing the mindset, confidence and\npractical skills young people need to succeed\nbeyond the ring.",
    // From the client's design mockup (the earlier chapter-02 copy listed teamwork,
    // leadership and life skills). CONFIRM "Entrepreneurship" with the client.
    pillars: [
      { icon: "leadership", label: "Leadership" },
      { icon: "teamwork", label: "Teamwork" },
      { icon: "idea", label: "Entrepreneurship" },
      { icon: "growth", label: "Life Skills" },
    ],
    ctas: [
      { label: "Explore Our Programmes", href: "#programmes", variant: "primary", icon: "arrow" }, // TODO(links): /programmes
      { label: "See the Experience", href: "#experience", variant: "secondary", icon: "play" }, // TODO(links): video
    ],
    image: LEARNING,
    gallery: [
      { label: "Learning", image: LEARNING },
      { label: "Developing", image: DEVELOPING },
      { label: "Collaborating", image: COLLABORATING },
    ],
    overlay: {
      copyShade: 1,
      // As chapter 01, but measured from the copy (its widest line ends at mockup
      // x = 681): the students' white shirts are behind it, their faces beside it.
      screenShadeBy: "copy",
      screenShade: [
        [0, 0.72],
        [360, 0.7],
        [560, 0.64],
        [690, 0.54],
        [780, 0.2],
        [865, 0],
      ],
      topShade: 0.9,
      bottomShade: 0.35,
      texture: null,
      glow: null,
      grain: true,
      // No arcs: the client had the mockup's glowing lines removed.
    },
    // 3 seconds for each of the three photos.
    durationMs: 9000,
  },
  {
    // Chapter 04 follows the client's fifth design mockup: the neon design over a video.
    // As in chapters 01 and 03, the picture fills the screen, lit, behind the copy (the
    // mockup fades it to near-black there).
    id: "csr-partnerships",
    chapter: "CSR Partnerships",
    layout: "split-left",
    design: "neon",
    eyebrow: "CSR Partnerships",
    headline: [
      { text: "Together, We Create", tone: "light", size: "lead" },
      { text: "Lasting Impact.", tone: "accent", size: "display" },
    ],
    headlineLabel: "Together, We Create Lasting Impact.",
    // "\n": the mockup's line breaks on desktop (phones wrap freely).
    subheadline:
      "We work with organisations to deliver\nmeaningful programmes that empower\nyoung people and strengthen communities.",
    stats: [
      { icon: "partnership", label: "Corporate\nPartnerships" },
      { icon: "people", label: "Youth\nEmpowerment" },
      { icon: "community", label: "Community\nImpact" },
    ],
    ctas: [
      { label: "Partner With Us", href: "#partner", variant: "primary", icon: "arrow" }, // TODO(links): /partner
      { label: "Watch in Action", href: "#watch", variant: "secondary", icon: "play", action: "watch" },
    ],
    image: {
      // The client's choice (assets/videos/slide 4.mp4 → scripts/prepare-video.py). It looks
      // like stock footage, not the academy's own: an exception to the content rules above.
      src: "/images/slide-04-csr-partnerships.jpg",
      expectedFile: "slide-04-csr-partnerships.jpg",
      alt: "A presenter speaks to a seated audience in a conference room, beside a screen of charts",
      width: 1920,
      height: 1080,
      status: "interim",
      video: {
        src: "/videos/slide-04-csr-partnerships.mp4",
        mobileSrc: "/videos/slide-04-csr-partnerships.mobile.mp4",
        // The presenters stay right of the copy for the whole shot (the camera moves).
        zoom: 1.15,
        origin: "4% 96%",
      },
      frame: "full",
      focal: { mobile: "44% 50%", desktop: "60% 30%" },
      grade: "contrast(1.04) saturate(1.1) brightness(1.06)",
    },
    // Clear and clean, at the client's request: no arcs, grain or dust, and the room
    // bright; only the copy's side is shaded, enough to read it.
    overlay: {
      copyShade: 1,
      // From the copy, as chapter 03 (the headline ends at mockup x = 750).
      screenShadeBy: "copy",
      screenShade: [
        [0, 0.76],
        [400, 0.7],
        [620, 0.54],
        [760, 0.28],
        [880, 0.08],
        [960, 0],
      ],
      topShade: 0.7,
      bottomShade: 0.2,
      texture: null,
      glow: null,
      grain: false,
    },
    // A little longer than the others, so the video is seen (it lasts 16.6 s).
    durationMs: 6000,
  },
];

/** Default time each chapter stays on screen during autoplay. */
export const HERO_AUTOPLAY_MS = 4000;
