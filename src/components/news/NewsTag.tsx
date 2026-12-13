import { GraduationCap, Handshake, Trophy, UsersRound } from "lucide-react";
import type { NewsStory, NewsTagIcon } from "@/data/news";

const icons: Record<NewsTagIcon, typeof GraduationCap> = {
  community: UsersRound,
  programme: GraduationCap,
  partnership: Handshake,
  athlete: Trophy,
};

/** A story's tag: a red pill with its icon, as on the carousel mockup's side cards. */
export function NewsTag({ tag, className = "" }: { tag: NewsStory["tag"]; className?: string }) {
  const Icon = icons[tag.icon];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(90deg,#e8020f,#fb1d45)] font-bold uppercase leading-none tracking-[0.02em] text-white shadow-[0_6px_16px_-6px_rgb(236_2_15/0.7)] ${className}`}
    >
      <Icon aria-hidden strokeWidth={2.2} className="size-[1.45em] shrink-0" />
      {tag.label}
    </span>
  );
}
