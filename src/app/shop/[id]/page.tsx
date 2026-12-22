import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ShopFooter } from "@/components/shop/ShopClosing";
import { ShopNavigation } from "@/components/shop/ShopNavigation";
import { FloatingContact } from "@/components/ui/FloatingContact";
import { checkout, formatPrice, previewImage, productById, products, railPieceById, type Product } from "@/data/shop";

/*
 * A product's own page (/shop/<id>). It is what the links in the WhatsApp order
 * message open, and its link-preview picture (og/<name>.jpg) is what WhatsApp
 * shows for the order's first link.
 */

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

/** The rail's description for a piece sold from the rail only; a product with its own photo
 * (whose print differs from its rail photo's) is described by its features. */
function describe(product: Product) {
  const rail = product.image ? undefined : railPieceById.get(product.id)?.description;
  return rail ?? `${product.features.join(" · ")}. Official Discover Muaythai merchandise.`;
}

export async function generateMetadata({ params }: PageProps<"/shop/[id]">): Promise<Metadata> {
  const product = productById.get((await params).id);
  if (!product) notFound();
  const title = `${product.name} — The DMT Shop`;
  const description = `${formatPrice(product.price)} · ${describe(product)}`;
  const image = previewImage(product);
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: product.name }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

interface Shot {
  src: string;
  alt: string;
  /** "cutout": on the cards' grey; "photo": a scene, shown whole over a blurred copy; "hanger": the rail's photos. */
  style: "cutout" | "photo" | "hanger";
}

function shotsOf(product: Product): Shot[] {
  const shots: Shot[] = [];
  if (product.image) shots.push({ src: product.image, alt: product.name, style: product.imageStyle === "photo" ? "photo" : "cutout" });
  const piece = railPieceById.get(product.id);
  if (piece) {
    shots.push({ src: `/images/shop/rail/${piece.photo}-front.webp`, alt: `${product.name}, front`, style: "hanger" });
    shots.push({ src: `/images/shop/rail/${piece.photo}-back.webp`, alt: `${product.name}, back`, style: "hanger" });
  }
  return shots;
}

function ShotFrame({ shot, main }: { shot: Shot; main: boolean }) {
  const aspect = shot.style === "hanger" ? "aspect-[645/1000]" : "aspect-[227/198]";
  return (
    <div className={`relative overflow-hidden rounded-2xl ${shot.style === "photo" ? "bg-[#0c0c0d]" : "bg-[#f2f2f2]"} ${aspect}`}>
      {shot.style === "photo" && (
        <Image src={shot.src} alt="" aria-hidden fill sizes="20vw" quality={60} className="scale-125 object-cover opacity-70 blur-xl" />
      )}
      <Image
        src={shot.src}
        alt={shot.alt}
        fill
        preload={main}
        sizes={main ? "(min-width: 1024px) 45vw, 100vw" : "(min-width: 1024px) 22vw, 50vw"}
        quality={90}
        className={`object-contain ${shot.style === "hanger" ? "p-[6%]" : ""}`}
      />
    </div>
  );
}

/** The page's frame is static; the product (read from the URL) fills it, a plain placeholder until then. */
export default function ProductPage({ params }: PageProps<"/shop/[id]">) {
  return (
    <>
      <ShopNavigation />
      <main className="shop-unit min-h-svh bg-[#fdfdfe] pb-16 pt-28 sm:pt-32 lg:pb-[calc(var(--m)*44)] lg:pt-[max(7.5rem,calc(var(--u)*150))]">
        <div className="px-5 sm:px-8 lg:px-[calc(var(--m)*40)]">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 font-section text-sm font-semibold text-[#55575c] transition-colors hover:text-[#db1a1b] lg:text-[max(0.875rem,calc(var(--m)*9))]"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={2.2} />
            Back to the shop
          </Link>
          <Suspense fallback={<div aria-hidden className="mt-6 aspect-[227/198] max-w-2xl rounded-2xl bg-[#f2f2f2] lg:mt-[calc(var(--m)*16)]" />}>
            <ProductDetails params={params} />
          </Suspense>
        </div>
      </main>
      <div className="shop-unit">
        <ShopFooter />
      </div>
      <CartDrawer />
      <FloatingContact />
    </>
  );
}

async function ProductDetails({ params }: { params: PageProps<"/shop/[id]">["params"] }) {
  const product = productById.get((await params).id);
  if (!product) notFound();
  const shots = shotsOf(product);
  // Two rail photos side by side read best; a product photo leads, any others under it.
  const [lead, ...rest] = shots;
  const sideBySide = !product.image && shots.length === 2;

  return (
    <div className="mt-6 grid items-start gap-8 lg:mt-[calc(var(--m)*16)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-[calc(var(--m)*40)]">
      {lead && (
        <div className={sideBySide ? "grid grid-cols-2 gap-3 lg:gap-[calc(var(--m)*10)]" : "grid gap-3 lg:gap-[calc(var(--m)*10)]"}>
          <ShotFrame shot={lead} main />
          {rest.length > 0 && (
            <div className={sideBySide ? "contents" : "grid grid-cols-2 gap-3 lg:gap-[calc(var(--m)*10)]"}>
              {rest.map((shot) => (
                <ShotFrame key={shot.src} shot={shot} main={false} />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="lg:sticky lg:top-[calc(var(--u)*130)]">
        {product.badge && (
          <span className="inline-block rounded-full bg-[#db1a1b] px-3 py-1 font-section text-xs font-bold leading-none text-white">
            {product.badge}
          </span>
        )}
        <h1 className="mt-3 font-heading text-[2rem] font-black uppercase italic leading-[0.95] tracking-[-0.01em] text-[#141416] sm:text-[2.5rem] lg:text-[max(2rem,calc(var(--m)*34))]">
          {product.name}
        </h1>
        <p className="mt-4 font-section text-[1.75rem] font-extrabold text-[#db1a1b] lg:text-[max(1.5rem,calc(var(--m)*22))]">
          {formatPrice(product.price)}
        </p>
        <p className="mt-4 max-w-[48ch] font-section text-base leading-relaxed text-[#3c3e43] lg:text-[max(1rem,calc(var(--m)*10.5))]">
          {describe(product)}
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {(railPieceById.get(product.id)?.details ?? product.features).map((f) => (
            <li key={f} className="rounded-full bg-[#efefef] px-3 py-1.5 font-section text-[0.8125rem] font-semibold text-[#1c1d20]">
              {f}
            </li>
          ))}
        </ul>
        {product.sizes && (
          <p className="mt-5 font-section text-sm text-[#55575c]">
            Sizes: {product.sizes.join(" · ")} <span className="text-[#8a8c91]">(choose yours in the cart)</span>
          </p>
        )}
        <div className="mt-7">
          <AddToCartButton productId={product.id} className="[--btn-u:1px]" />
        </div>
        <p className="mt-6 max-w-[48ch] font-section text-[0.8125rem] leading-relaxed text-[#6b6d72]">{checkout.note}</p>
      </div>
    </div>
  );
}
