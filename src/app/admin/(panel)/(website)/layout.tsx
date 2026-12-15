import { ChevronRight, User } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { WebsiteShell } from "@/components/admin/AdminShell";
import { ROLE_NAMES, requireAdmin } from "@/lib/admin/session";

async function Account() {
  const staff = await requireAdmin();
  return (
    <Link href="/admin/account" className="my-3 flex items-center gap-3 rounded-lg px-[17px] py-2 hover:bg-white/8">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-[#111315]">
        <User aria-hidden className="size-6" fill="currentColor" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold">{staff.name}</span>
        <span className="block text-[15px] text-[#c3c5ca]">{ROLE_NAMES[staff.role]}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}

export default function WebsiteLayout({ children }: LayoutProps<"/admin">) {
  return <WebsiteShell account={<Suspense fallback={<div className="h-[84px]" />}><Account /></Suspense>}>{children}</WebsiteShell>;
}
