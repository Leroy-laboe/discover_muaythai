import { FilteredList } from "@/components/admin/FilteredList";
import { Uploader } from "@/components/admin/Uploader";
import { PageTitle, card } from "@/components/admin/ui";
import { loadIndex } from "@/lib/admin/data";
import { requireStaff } from "@/lib/admin/session";

export const metadata = { title: "Media" };

export default async function Media({ searchParams }: PageProps<"/admin/media">) {
  const staff = await requireStaff();
  const files = (await loadIndex("news")).filter((item) => item.type === "media_assets");
  return (
    <>
      <PageTitle title="Media" intro="Photos, videos and documents for your news." />
      <Uploader />
      <section aria-label="Library" className={`${card} p-4 sm:p-5`}>
        <FilteredList items={files} query={await searchParams} action="/admin/media" what="files" isApprover={staff.isApprover} />
      </section>
    </>
  );
}
