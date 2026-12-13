import type { LineIconName } from "@/components/ui/LineIcon";

/**
 * "Our Programmes & Services" (the section after the stories), from the
 * client's mockup.
 * TODO(content): confirm the four programmes and their copy with the client.
 * TODO(links): placeholder anchors until the programme pages exist.
 */
export interface Programme {
  /** "\n" = the mockup's line break. */
  title: string;
  /** "\n" = the mockup's line breaks (desktop; phones wrap it to fit). */
  summary: string;
  icon: LineIconName;
  href: string;
  photo: { src: string; alt: string };
}

export const programmes = {
  eyebrow: "What we do",
  headline: { lead: "Our Programmes &", accent: "Services." },
  intro:
    "Four core offerings that use Muay Thai, education and\npersonal development to empower young people,\nworkplaces and communities.",
  backdrop: {
    src: "/images/programmes/paper.webp",
    brushTop: "/images/programmes/brush-top.webp",
    brushBottom: "/images/programmes/brush-bottom.webp",
  },
  cards: [
    {
      title: "Dragon\nMuay Thai Gym",
      summary: "Our home academy for Muay Thai\ntraining, character building and\nathlete development.",
      icon: "gloves",
      href: "#programme-gym",
      photo: { src: "/images/programmes/card-gym.webp", alt: "A coach in a Superbon Muaythai Academy shirt holding pads for a student's punches, with others training on the bags in a bright gym." },
    },
    {
      title: "Mobile\nMuay Thai",
      summary: "Bringing professional Muay Thai\ntraining to schools, workplaces\nand communities.",
      icon: "van",
      href: "#programme-mobile",
      photo: { src: "/images/programmes/card-mobile.webp", alt: "A Muay Thai fighter demonstrating a knee strike on mats in a shopping mall, a partner kneeling in front of him." },
    },
    {
      title: "Sports\nEntrepreneurship",
      summary: "Building mindset, life skills and\nentrepreneurial thinking through\nsport and real-world learning.",
      icon: "education",
      href: "#programme-entrepreneurship",
      photo: {
        src: "/images/programmes/card-entrepreneurship.webp",
        alt: "A Discover Muaythai coach leading a youth entrepreneurship workshop around a table.",
      },
    },
    {
      title: "CSR\nPartnerships",
      summary: "Working with organisations to\ndeliver social-impact programmes\nthat create lasting change.",
      icon: "people",
      href: "#programme-csr",
      photo: { src: "/images/programmes/card-csr.webp", alt: "Partners from different organisations around a round table at a workshop, one of them speaking into a microphone." },
    },
  ] satisfies Programme[],
  explore: { label: "Explore All Services", href: "#all-programmes" },
};
