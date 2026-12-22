import Image from "next/image";
import Link from "next/link";
import { Leaf, MapPin, Shield, Truck } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { ButtonArrow, GlassButton, buttonClass } from "@/components/ui/GlassButton";
import { SocialIcon } from "@/components/contact/ContactIcons";
import { footer } from "@/data/contact";
import { promises, shopBanner, shopFooter } from "@/data/shop";

/*
 * The shop's last part, from the client's shop mockup: the four promises, the
 * "Wear the Muaythai Spirit" banner and the footer. Desktop sizes are
 * `calc(var(--m)*N)`, N in mockup px (1024 wide).
 */

const PROMISE_ICON = { truck: Truck, shield: Shield, leaf: Leaf, pin: MapPin } as const;

export function ShopPromises() {
  return (
    <section aria-label="Why shop with DMT" className="px-5 pt-14 sm:px-8 lg:px-[calc(var(--m)*40)] lg:pt-[calc(var(--m)*22)]">
      <ul className="grid gap-8 border-t border-black/[0.07] pt-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:pt-[calc(var(--m)*18)]">
        {promises.map((p, i) => {
          const Icon = PROMISE_ICON[p.icon];
          return (
            <li
              key={p.title}
              className={`flex gap-4 lg:gap-[calc(var(--m)*14)] lg:px-[calc(var(--m)*14)] ${i ? "lg:border-l lg:border-black/[0.08]" : ""}`}
            >
              <Icon aria-hidden strokeWidth={1.5} className="size-8 shrink-0 text-[#18191c] lg:size-[calc(var(--m)*30)]" />
              <div>
                <h3 className="font-section text-base font-bold text-[#141416] lg:text-[max(0.9375rem,calc(var(--m)*12.5))]">{p.title}</h3>
                <p className="mt-1 whitespace-pre-line font-section text-sm leading-snug text-[#3b3d42] lg:mt-[calc(var(--m)*4)] lg:text-[max(0.8125rem,calc(var(--m)*9.6))]">
                  {p.text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ShopBanner() {
  const { title, text, cta, image } = shopBanner;
  return (
    <section aria-labelledby="shop-banner" className="px-5 pt-14 sm:px-8 lg:px-[calc(var(--m)*36)] lg:pt-[calc(var(--m)*32)]">
      <div className="relative isolate overflow-hidden rounded-2xl bg-[#1a0607] px-6 py-10 text-white sm:px-10 lg:flex lg:h-[calc(var(--m)*130)] lg:items-center lg:justify-between lg:rounded-[calc(var(--m)*10)] lg:py-0 lg:pl-0 lg:pr-[calc(var(--m)*32)]">
        {/* The dark red ground, and the hands wrapping on the right (cut from the mockup), melting into it. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-20"
          style={{
            background:
              "radial-gradient(60% 120% at 28% 70%, rgb(120 16 22 / 0.55), transparent 70%), linear-gradient(90deg, #2a0709 0%, #3a0a0d 38%, #1b0606 70%, #0e0404 100%)",
          }}
        />
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-full sm:w-[62%] lg:w-[calc(var(--m)*428)]">
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 42vw, 62vw"
            quality={90}
            className="object-cover object-left opacity-60 [mask-image:linear-gradient(to_right,transparent,#000_30%)] sm:opacity-100"
          />
        </div>
        <span
          aria-hidden
          className="absolute left-6 top-9 hidden h-20 w-[5px] skew-x-[-14deg] bg-[#e01b22] sm:left-8 sm:block lg:left-[calc(var(--m)*42)] lg:top-[calc(var(--m)*24)] lg:h-[calc(var(--m)*82)] lg:w-[calc(var(--m)*6)]"
        />
        <div className="relative sm:pl-6 lg:pl-[calc(var(--m)*58)]">
          <h2
            id="shop-banner"
            className="font-heading text-[2rem] font-black uppercase italic leading-[0.95] tracking-[-0.01em] sm:text-[2.5rem] lg:text-[calc(var(--m)*27)]"
          >
            <span className="block">{title[0]}</span>
            <span className="block">{title[1]}</span>
          </h2>
          <p className="mt-3 max-w-[40ch] font-section text-base text-white/90 lg:mt-[calc(var(--m)*10)] lg:max-w-none lg:text-[max(0.9375rem,calc(var(--m)*11.5))]">{text}</p>
        </div>
        <Link
          href={cta.href}
          className={`${buttonClass({ variant: "liquid", size: "lg" })} relative mt-6 [--btn-u:0.85px] sm:ml-6 lg:ml-0 lg:mt-0 lg:[--btn-u:calc(var(--m)*0.72)]`}
        >
          {cta.label}
          <ButtonArrow variant="liquid" />
        </Link>
      </div>
    </section>
  );
}

export function ShopFooter() {
  return (
    <footer className="bg-[#0b0b0c] px-5 pb-28 pt-12 font-section text-white sm:px-8 lg:px-[calc(var(--m)*55)] lg:pb-[calc(var(--m)*30)] lg:pt-[calc(var(--m)*30)]">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[calc(var(--m)*338)_calc(var(--m)*200)_calc(var(--m)*212)_1fr] lg:gap-0">
        <div>
          <BrandMark />
          <p className="mt-5 whitespace-pre-line text-[0.9375rem] leading-relaxed text-white/85 lg:mt-[calc(var(--m)*18)] lg:text-[max(0.875rem,calc(var(--m)*10.5))]">
            {shopFooter.tagline}
          </p>
          <ul className="mt-6 flex gap-4 lg:mt-[calc(var(--m)*20)] lg:gap-[calc(var(--m)*14)]">
            {footer.social.map((s) => (
              <li key={s.network}>
                <Link
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="block transition-transform duration-300 ease-strike hover:scale-110"
                >
                  <span className="sr-only">{s.label}</span>
                  <SocialIcon network={s.network} className="size-8 lg:size-[max(1.75rem,calc(var(--m)*20))]" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {shopFooter.columns.map((col) => (
          <nav key={col.title} aria-labelledby={`shop-footer-${col.title}`}>
            <h2 id={`shop-footer-${col.title}`} className="text-lg font-bold lg:text-[max(1rem,calc(var(--m)*12.5))]">
              {col.title}
            </h2>
            <ul className="mt-3 space-y-2 lg:mt-[calc(var(--m)*10)] lg:space-y-[calc(var(--m)*4)]">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className={`text-[0.9375rem] transition-colors hover:text-white lg:text-[max(0.875rem,calc(var(--m)*10))] ${l.href === "/shop" ? "text-[#ff2b33]" : "text-white/80"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            {col.title === "Get Involved" && (
              <GlassButton
                label={shopFooter.cta.label}
                href={shopFooter.cta.href}
                size="md"
                className="mt-6 [--btn-u:0.85px] lg:mt-[calc(var(--m)*14)] lg:[--btn-u:calc(var(--m)*0.66)]"
              />
            )}
          </nav>
        ))}
      </div>
      <p className="mt-12 border-t border-white/10 pt-6 text-xs text-white/50 lg:mt-[calc(var(--m)*26)] lg:pt-[calc(var(--m)*14)] lg:text-[max(0.75rem,calc(var(--m)*8.5))]">
        © {footer.year} {footer.brand}. All Rights Reserved.
      </p>
    </footer>
  );
}
