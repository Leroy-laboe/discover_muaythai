import { ContactSection } from "@/components/contact/ContactSection";
import { HeroSection } from "@/components/hero/HeroSection";
import { ImpactSection } from "@/components/impact/ImpactSection";
import { InvolvedSection } from "@/components/involved/InvolvedSection";
import { LocationsSection } from "@/components/locations/LocationsSection";
import { NewsSection } from "@/components/news/NewsSection";
import { PartnersSection } from "@/components/partners/PartnersSection";
import { FloatingContact } from "@/components/ui/FloatingContact";
import { RestOffScreen } from "@/components/ui/RestOffScreen";
import { ProgrammesSection } from "@/components/programmes/ProgrammesSection";
import { ReachSection } from "@/components/reach/ReachSection";
import { StoriesSection } from "@/components/stories/StoriesSection";
import { heroSlides } from "@/data/heroSlides";

export default function Home() {
  return (
    <>
      <main>
        {/* The sections follow one another as the page scrolls, straight edge to straight edge;
            what is in each comes in as it rises into view. */}
        <HeroSection slides={heroSlides} />
        <ImpactSection />
        <StoriesSection />
        <ProgrammesSection />
        <ReachSection />
        <NewsSection />
        <PartnersSection />
        <LocationsSection />
        <InvolvedSection />
        <ContactSection />
      </main>
      <RestOffScreen />
      <FloatingContact />
    </>
  );
}
