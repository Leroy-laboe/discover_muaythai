import Link from "next/link";
import { buttonRed } from "@/components/admin/ui";

export default function AdminNotFound() {
  return (
    <div className="max-w-xl py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Nothing here</h1>
      <p className="mt-3 text-[17px] text-[#4d525b]">This record may have been deleted, or the address is wrong.</p>
      <Link href="/admin" className={`${buttonRed} mt-6`}>Go to the dashboard</Link>
    </div>
  );
}
