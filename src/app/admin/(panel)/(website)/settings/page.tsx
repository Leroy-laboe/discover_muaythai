import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { StaffForm, type Person } from "@/components/admin/AccountForms";
import { Card, PageTitle, buttonPlain } from "@/components/admin/ui";
import { dateTime } from "@/lib/admin/format";
import { contentType, isContentKey } from "@/lib/admin/schema";
import { ROLE_NAMES, requireAdmin, type Staff } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Settings" };

async function StaffList({ staff }: { staff: Staff }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_staff");
  if (error) throw new Error(`The staff list could not be read: ${error.message}`);
  return (
    <Card title="Staff" intro="Who can use this admin area. Their role applies at once.">
      <ul className="space-y-3">
        {(data as Person[]).map((person) => {
          const line = (
            <>
              <span className="min-w-0"><strong className="font-semibold">{person.display_name}</strong> <span className="break-all text-[#5d626b]">{person.email}</span></span>
              <span className="text-[#4d525b]">{person.is_active ? ROLE_NAMES[person.role as Staff["role"]] : "No access"}</span>
            </>
          );
          const row = "flex flex-wrap justify-between gap-x-4 px-4 py-3 text-[15px]";
          // Nobody changes their own access: another admin has to.
          if (person.id === staff.id) return <li key={person.id} className={`${row} rounded-lg border border-[#e6e8ec]`}>{line}</li>;
          return (
            <li key={person.id} className="rounded-lg border border-[#e6e8ec]">
              <details>
                <summary className="flex cursor-pointer list-none items-center rounded-lg hover:bg-[#f7f8fa]">
                  <span className={`${row} min-w-0 flex-1`}>{line}</span>
                  <ChevronDown aria-hidden className="mr-3 size-5 shrink-0 text-[#5d626b]" />
                </summary>
                <div className="border-t border-[#e6e8ec] p-4"><StaffForm key={JSON.stringify(person)} person={person} /></div>
              </details>
            </li>
          );
        })}
      </ul>
      <details className="mt-5">
        <summary className="cursor-pointer rounded py-1 text-[15.5px] font-semibold">Give someone access</summary>
        <p className="my-3 text-[15px] text-[#4d525b]">
          They need a confirmed login first: in Supabase, open Authentication, then Users, then Add user.
        </p>
        <StaffForm />
      </details>
    </Card>
  );
}

type Entry = { id: string; created_at: string; actor: string | null; action: string; entity_type: string | null; entity_id: string | null; is_self_approval: boolean };
const PAGE = 25;

async function ActivityLog({ before }: { before: string | null }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_audit_log", { p_limit: PAGE, p_before: before });
  if (error) throw new Error(`The activity log could not be read: ${error.message}`);
  const entries = data as Entry[];
  const words = (code: string) => code.charAt(0).toUpperCase() + code.slice(1).replaceAll("_", " ");
  return (
    <Card title="Activity log" intro="Every approval, access change and look at private records. It can't be edited.">
      {entries.length ? (
        <ul className="divide-y divide-[#e6e8ec] text-[15px]">
          {entries.map((entry) => {
            const type = entry.entity_type;
            return (
              <li key={entry.id} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                <span>
                  <strong className="font-semibold">{words(entry.action)}</strong>
                  {isContentKey(type) && <> <Link href={`/admin/edit/${type}/${entry.entity_id}`} className="text-[#a30c1d] underline underline-offset-2">{contentType(type).one}</Link></>}
                  {entry.is_self_approval && <span className="text-[#8a4b04]"> (own work)</span>}
                  <span className="block text-sm text-[#5d626b]">{entry.actor ?? "System"}</span>
                </span>
                <time dateTime={entry.created_at} className="text-sm text-[#5d626b]">{dateTime(entry.created_at)}</time>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-[15px] text-[#5d626b]">No entries.</p>}
      {entries.length === PAGE && (
        <Link href={`/admin/settings?before=${encodeURIComponent(entries[PAGE - 1].created_at)}#activity`} className={`${buttonPlain} mt-4`}>Show older</Link>
      )}
    </Card>
  );
}

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const staff = await requireAdmin();
  const { before } = await searchParams;
  const from = typeof before === "string" && !Number.isNaN(Date.parse(before)) ? before : null;
  return (
    <>
      <PageTitle title="Settings" intro="Staff access and the activity log." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <StaffList staff={staff} />
        <div id="activity"><ActivityLog before={from} /></div>
      </div>
    </>
  );
}
