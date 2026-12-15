import { Suspense } from "react";
import { NewsShell } from "@/components/admin/AdminShell";
import { AccountMenu, Bell } from "@/components/admin/Corner";
import { isWaiting, loadIndex } from "@/lib/admin/data";
import { ROLE_NAMES, requireStaff } from "@/lib/admin/session";

async function Corner() {
  const staff = await requireStaff();
  const waiting = (await loadIndex("news")).filter(isWaiting).map(({ type, id, title }) => ({ type, id, title }));
  return (
    <>
      <Bell waiting={waiting} />
      <span aria-hidden className="mx-1 h-8 w-px bg-[#eceef1]" />
      <AccountMenu name={staff.name} role={ROLE_NAMES[staff.role]} isAdmin={staff.isAdmin} />
    </>
  );
}

export default function NewsLayout({ children }: LayoutProps<"/admin">) {
  return <NewsShell corner={<Suspense fallback={<div className="h-12" />}><Corner /></Suspense>}>{children}</NewsShell>;
}
