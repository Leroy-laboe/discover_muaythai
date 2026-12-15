import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemTable } from "@/components/admin/ItemTable";
import { PageTitle, buttonPlain, card } from "@/components/admin/ui";
import { loadList } from "@/lib/admin/data";
import { SECTIONS, contentType, typesOf, type Section } from "@/lib/admin/schema";
import { requireAdmin } from "@/lib/admin/session";

// News and media have their own pages, in the news admin.
const HERE = (Object.keys(SECTIONS) as Section[]).filter((section) => section !== "news" && section !== "media");
const find = (name: string) => HERE.find((section) => section === name);

export const generateStaticParams = () => HERE.map((section) => ({ section }));

export async function generateMetadata({ params }: PageProps<"/admin/[section]">): Promise<Metadata> {
  const section = find((await params).section);
  return section ? { title: SECTIONS[section].title } : {};
}

export default async function SectionPage({ params }: PageProps<"/admin/[section]">) {
  const section = find((await params).section);
  const staff = await requireAdmin();
  if (!section) notFound();
  const types = typesOf(section);
  const lists = await Promise.all(types.map(loadList));

  return (
    <>
      <PageTitle title={SECTIONS[section].title} intro={SECTIONS[section].intro} />
      <div className="space-y-6">
        {types.map((key, i) => {
          const type = contentType(key);
          return (
            <section key={key} aria-labelledby={key} className={`${card} p-4 sm:p-5`}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-2xl">
                  <h2 id={key} className="text-[21px] font-bold tracking-[-0.02em]">{type.many} <span className="font-medium text-[#5d626b]">({lists[i].length})</span></h2>
                  <p className="mt-0.5 text-[15.5px] text-[#4d525b]">{type.intro}</p>
                  {type.noAddReason && <p className="mt-0.5 text-sm text-[#5d626b]">{type.noAddReason}</p>}
                </div>
                {type.canAdd && (
                  <Link href={`/admin/new/${key}`} className={buttonPlain}><Plus aria-hidden className="size-4" /> Add<span className="sr-only"> to {type.many}</span></Link>
                )}
              </div>
              {lists[i].length
                ? <ItemTable items={lists[i]} isApprover={staff.isApprover} />
                : <p className="rounded-lg bg-[#f7f8fa] px-4 py-6 text-center text-[#4d525b]">Nothing here yet.</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
