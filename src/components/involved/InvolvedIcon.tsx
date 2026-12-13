import { useId } from "react";
import {
  Box,
  Briefcase,
  Building,
  CalendarCheck,
  Check,
  Handshake,
  Heart,
  Landmark,
  Layers,
  Megaphone,
  User,
  type LucideIcon,
} from "lucide-react";
import type { InvolvedIcon as Name } from "@/data/involved";

const ICONS: Record<Exclude<Name, "check" | "people">, LucideIcon> = {
  handshake: Handshake,
  heart: Heart,
  landmark: Landmark,
  megaphone: Megaphone,
  layers: Layers,
  box: Box,
  calendar: CalendarCheck,
  person: User,
  building: Building,
  briefcase: Briefcase,
};

/** One of the section's outline icons; "check" is a red disc with a white tick, as in the mockup. */
export function InvolvedIcon({ name, strokeWidth = 2, className = "" }: { name: Name; strokeWidth?: number; className?: string }) {
  if (name === "check") {
    return (
      <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#e8101f] text-white ${className}`}>
        <Check strokeWidth={3.4} className="size-[62%]" />
      </span>
    );
  }
  if (name === "people") return <People strokeWidth={strokeWidth} className={className} />;
  const Icon = ICONS[name];
  return <Icon aria-hidden strokeWidth={strokeWidth} className={`shrink-0 ${className}`} />;
}

const FRONT_BODY = "M5.4 20.6v-1.3a6.6 6.6 0 0 1 13.2 0v1.3z";
const BACK_BODY = "M1.4 19.4v-1a4.7 4.7 0 0 1 4.7-4.7h.6a4.7 4.7 0 0 1 4.7 4.7v1z";

/** The mockup's group of three (lucide has two): one in front, two behind its shoulders. */
function People({ strokeWidth, className }: { strokeWidth: number; className: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" stroke="none" />
        <g fill="#000" stroke="#000" strokeWidth={strokeWidth * 2.8}>
          <circle cx="12" cy="7.7" r="3.7" />
          <path d={FRONT_BODY} />
        </g>
      </mask>
      <g mask={`url(#${id})`}>
        <circle cx="6.4" cy="9" r="2.8" />
        <path d={BACK_BODY} />
        <g transform="matrix(-1 0 0 1 24 0)">
          <circle cx="6.4" cy="9" r="2.8" />
          <path d={BACK_BODY} />
        </g>
      </g>
      <circle cx="12" cy="7.7" r="3.7" />
      <path d={FRONT_BODY} />
    </svg>
  );
}
