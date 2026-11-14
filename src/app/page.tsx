import { HeroSection } from "@/components/hero/HeroSection";
import { heroSlides } from "@/data/heroSlides";

export default function Home() {
  return (
    <main>
      <HeroSection slides={heroSlides} />
      {/* TODO: homepage sections below the hero (mission, programme, impact, stories, get involved). */}
    </main>
  );
}
