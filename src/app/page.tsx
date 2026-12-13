import { HeroSection } from "@/components/hero/HeroSection";
import { FloatingContact } from "@/components/ui/FloatingContact";
import { heroSlides } from "@/data/heroSlides";

export default function Home() {
  return (
    <>
      <main>
        <HeroSection slides={heroSlides} />
      </main>
      <FloatingContact />
    </>
  );
}
