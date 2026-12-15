import { Plus } from "lucide-react";
import Link from "next/link";
import { FilteredList } from "@/components/admin/FilteredList";
import { PageTitle, buttonRed, card } from "@/components/admin/ui";
import { loadIndex } from "@/lib/admin/data";
import { requireStaff } from "@/lib/admin/session";

export const metadata = { title: "News & Updates" };

export default async function News({ searchParams }: PageProps<"/admin/news">) {
  const staff = await requireStaff();
  const articles = (await loadIndex("news")).filter((item) => item.type === "articles");
  return (
    <>
      <PageTitle title="News & Updates" intro="Every article, newest change first." />
      <section aria-label="Articles" className={`${card} p-4 sm:p-5`}>
        <div className="mb-5 flex justify-end">
          <Link href="/admin/new/articles" className={`${buttonRed} h-12 text-[16.5px] max-sm:w-full`}><Plus aria-hidden className="size-5" /> Add News Article</Link>
        </div>
        <FilteredList items={articles} query={await searchParams} action="/admin/news" what="articles" isApprover={staff.isApprover} />
      </section>
    </>
  );
}
