import { Search } from "lucide-react";
import Link from "next/link";
import { ItemTable } from "@/components/admin/ItemTable";
import { PageTitle, buttonPlain, card, input } from "@/components/admin/ui";
import { isWaiting, loadIndex } from "@/lib/admin/data";
import { SECTIONS, STATUS_NAMES, contentType } from "@/lib/admin/schema";
import { requireAdmin } from "@/lib/admin/session";

export const metadata = { title: "All updates" };

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function Updates({ searchParams }: PageProps<"/admin/updates">) {
  const staff = await requireAdmin();
  const query = await searchParams;
  const [q, status, section] = [one(query.q).trim(), one(query.status), one(query.section)];

  const all = await loadIndex("all");
  const items = all.filter((item) =>
    (!q || item.title.toLowerCase().includes(q.toLowerCase())) &&
    (!section || contentType(item.type).section === section) &&
    (!status || (status === "waiting" ? isWaiting(item) : item.status === status)),
  );

  return (
    <>
      <PageTitle title="All updates" intro="Everything on the website that can be edited, newest change first." />
      <section className={`${card} p-4 sm:p-5`}>
        <form action="/admin/updates" key={`${q}|${status}|${section}`} className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
          <label><span className="sr-only">Search titles</span><input name="q" type="search" defaultValue={q} placeholder="Search titles" className={input} /></label>
          <label>
            <span className="sr-only">Status</span>
            <select name="status" defaultValue={status} className={input}>
              <option value="">Any status</option>
              <option value="waiting">Waiting for approval</option>
              {Object.entries(STATUS_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Section</span>
            <select name="section" defaultValue={section} className={input}>
              <option value="">Every section</option>
              {Object.entries(SECTIONS).map(([value, { title }]) => <option key={value} value={value}>{title}</option>)}
            </select>
          </label>
          <button className={buttonPlain}><Search aria-hidden className="size-4" /> Show</button>
        </form>
        {items.length ? (
          <>
            <ItemTable items={items} isApprover={staff.isApprover} showSection />
            <p className="pt-4 text-[15px] text-[#5d626b]">{items.length} of {all.length}</p>
          </>
        ) : (
          <p className="py-8 text-center text-[#4d525b]">Nothing matches. <Link href="/admin/updates" className="font-semibold text-[#a30c1d] underline">Show everything</Link></p>
        )}
      </section>
    </>
  );
}
