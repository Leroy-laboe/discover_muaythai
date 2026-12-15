import Image from "next/image";
import { card } from "@/components/admin/ui";

/** The pages before the admin area itself: one card on the dark ground of its menu. */
export default function AccountLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[#111315] px-4 py-10">
      <Image src="/images/discover-muaythai-logo.png" alt="Discover Muaythai" width={820} height={263} sizes="220px" loading="eager" className="h-auto w-[210px]" />
      <p className="mt-2 text-[16px] text-[#eceded]">Website Admin</p>
      <main className={`${card} mt-7 w-full max-w-[430px] border-transparent p-6 sm:p-8`}>
        {children}
      </main>
    </div>
  );
}
