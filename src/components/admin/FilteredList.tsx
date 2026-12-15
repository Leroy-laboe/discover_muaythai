import { Search } from "lucide-react";
import Link from "next/link";
import { isWaiting, type Item } from "@/lib/admin/data";
import { STATUS_NAMES } from "@/lib/admin/schema";
import { ItemTable } from "./ItemTable";
import { buttonPlain, input } from "./ui";

type Query = Record<string, string | string[] | undefined>;

const one = (value: Query[string]) => (Array.isArray(value) ? value[0] : value) ?? "";

/** A list with a search box and a status filter, both kept in the page's address. */
export function FilteredList({ items, query, action, what, isApprover }: {
  items: Item[]; query: Query; action: string; what: string; isApprover: boolean;
}) {
  const [q, status] = [one(query.q).trim(), one(query.status)];
  const shown = items.filter((item) =>
    (!q || item.title.toLowerCase().includes(q.toLowerCase())) &&
    (!status || (status === "waiting" ? isWaiting(item) : item.status === status)),
  );
  return (
    <>
      <form action={action} key={`${q}|${status}`} className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label><span className="sr-only">Search {what}</span><input name="q" type="search" defaultValue={q} placeholder={`Search ${what}`} className={input} /></label>
        <label>
          <span className="sr-only">Status</span>
          <select name="status" defaultValue={status} className={input}>
            <option value="">Any status</option>
            <option value="waiting">Waiting for approval</option>
            {Object.entries(STATUS_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className={buttonPlain}><Search aria-hidden className="size-4" /> Show</button>
      </form>
      {shown.length ? (
        <>
          <ItemTable items={shown} isApprover={isApprover} large />
          <p className="pt-4 text-[15px] text-[#5d626b]">{shown.length} of {items.length}</p>
        </>
      ) : (
        <p className="rounded-lg bg-[#f7f8fa] px-4 py-8 text-center text-[16px] text-[#4d525b]">
          {items.length ? <>Nothing matches. <Link href={action} className="font-semibold text-[#a30c1d] underline">Show all {what}</Link></> : `No ${what} yet.`}
        </p>
      )}
    </>
  );
}
