import { useId } from "react";
import { MapPin, Store } from "lucide-react";
import type { LocationIcon } from "@/data/locations";

/** A place's red outline icon: a pin, or a shop front for the gym. */
export function PlaceIcon({ icon, className = "" }: { icon: LocationIcon; className?: string }) {
  const Icon = icon === "gym" ? Store : MapPin;
  return <Icon aria-hidden strokeWidth={2.1} className={`shrink-0 text-[#e8101f] ${className}`} />;
}

/** The map's pin: a red teardrop with a white dot (drawn, as in the mockup). */
export function MapPinMark({ className = "" }: { className?: string }) {
  const id = `pin-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg aria-hidden viewBox="0 0 40 53" className={`overflow-visible ${className}`}>
      <defs>
        <linearGradient id={id} x1="0.2" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor="#ff5a64" />
          <stop offset="0.5" stopColor="#f0142a" />
          <stop offset="1" stopColor="#c4001a" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M20 1C9.5 1 1 9.4 1 19.8 1 33.5 20 52 20 52s19-18.5 19-32.2C39 9.4 30.5 1 20 1Z"
        style={{ filter: "drop-shadow(0 3px 4px rgb(150 0 20 / 0.35))" }}
      />
      <circle cx="20" cy="19.5" r="8.6" fill="#fff" />
    </svg>
  );
}
