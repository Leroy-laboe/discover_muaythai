import type { Metadata } from "next";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ShopBanner, ShopFooter, ShopPromises } from "@/components/shop/ShopClosing";
import { ShopCatalogue } from "@/components/shop/ShopCatalogue";
import { ShopHero } from "@/components/shop/ShopHero";
import { ShopNavigation } from "@/components/shop/ShopNavigation";
import { FloatingContact } from "@/components/ui/FloatingContact";

export const metadata: Metadata = {
  title: "The DMT Shop — Discover Muaythai",
  description:
    "Official Discover Muaythai merchandise, training gear and apparel. Every purchase helps grow Muaythai programmes for young people across Malaysia.",
  openGraph: {
    title: "The DMT Shop — Discover Muaythai",
    description: "Official merchandise, training gear and apparel for the Muaythai community.",
  },
};

/** The DMT shop, from the client's shop mockup (assets/shop/shop-mockup.png). */
export default function ShopPage() {
  return (
    <>
      <ShopNavigation />
      <main>
        <ShopHero />
        {/* The white part of the page: products, promises, banner. */}
        <div className="shop-unit bg-[#fdfdfe] pb-14 lg:pb-[calc(var(--m)*20)]">
          <ShopCatalogue />
          <ShopPromises />
          <ShopBanner />
        </div>
        <div className="shop-unit">
          <ShopFooter />
        </div>
      </main>
      <CartDrawer />
      <FloatingContact />
    </>
  );
}
