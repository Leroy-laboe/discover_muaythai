import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { HighlightsPanel, SourcesPanel, type Highlight } from "@/components/admin/ChildPanels";
import { ConsentPanel } from "@/components/admin/ConsentPanel";
import { EditForm } from "@/components/admin/EditForm";
import { MediaPanel } from "@/components/admin/MediaPanel";
import { ProposalButtons, RecordActions } from "@/components/admin/RecordActions";
import { PageTitle, StatusBadge, card } from "@/components/admin/ui";
import { fileUrls, loadMediaPanel, loadOptions, loadProposals, loadRecord, loadStaffNames, type Row } from "@/lib/admin/data";
import { dateTime, fileSize, toDateInput } from "@/lib/admin/format";
import { SECTIONS, contentType, titleOf, type ContentKey, type Field } from "@/lib/admin/schema";
import { mayEdit, requireStaff } from "@/lib/admin/session";
import { formValues, readable } from "@/lib/admin/values";
import { createClient } from "@/lib/supabase/server";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} p-5`}>
      <h2 className="mb-4 text-[18px] font-bold tracking-[-0.01em]">{title}</h2>
      {children}
    </section>
  );
}

const EXPLAIN = {
  draft: "Only staff can see this.",
  in_review: "Waiting for an approver. It can't be edited until it is published or returned to draft.",
  published: "Approved for the website.",
  archived: "Taken off the website. An approver can restore it as a draft.",
};

async function FilePreview({ row }: { row: Row }) {
  const file = { bucket: String(row.bucket), path: String(row.path), kind: String(row.kind) };
  const supabase = await createClient();
  // An archived file may have been deleted, while its record stays.
  const isStored = row.status !== "archived" || (await supabase.storage.from(file.bucket).exists(file.path)).data;
  const url = isStored && (await fileUrls([file])).get(`${file.bucket}/${file.path}`);
  const facts = [
    row.width && row.height ? `${row.width} × ${row.height}` : null,
    row.duration_seconds ? `${Math.round(Number(row.duration_seconds))} seconds` : null,
    row.size_bytes ? fileSize(Number(row.size_bytes)) : null,
  ].filter(Boolean);
  return (
    <Panel title="File">
      {!url ? <p className="text-[15px] text-[#5d626b]">The file is no longer stored.</p>
        : file.kind === "image" ? <Image src={url} alt="" width={Number(row.width) || 800} height={Number(row.height) || 600} unoptimized className="max-h-96 w-full rounded-lg bg-[#eef0f3] object-contain" />
        : file.kind === "video" ? <video src={url} controls preload="metadata" className="w-full rounded-lg bg-black" />
        : <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-[#a30c1d] underline">Open the document</a>}
      <p className="mt-3 text-sm text-[#5d626b]">{facts.join(", ")}</p>
      {row.status === "archived" && url && <p className="mt-2 text-sm text-[#8a4b04]">Archived, but the file can still be opened by anyone with its old address until you delete it.</p>}
    </Panel>
  );
}

const SOURCES: [column: string, table: ContentKey][] = [
  ["service_id", "services"], ["location_id", "locations"], ["programme_id", "academy_programmes"], ["intake_id", "academy_intakes"],
  ["stat_id", "impact_stats"], ["story_id", "success_stories"], ["partner_id", "partners"], ["partnership_id", "partnerships"],
  ["article_id", "articles"], ["option_id", "involvement_options"],
];

async function Sources({ entry, canEdit }: { entry: string; canEdit: boolean }) {
  const supabase = await createClient();
  const fields = SOURCES.map(([name, table]): Field => ({ name, table, label: contentType(table).many, kind: "relation" }));
  const [options, { data, error }] = await Promise.all([
    loadOptions(fields),
    supabase.from("knowledge_sources").select("*").eq("entry_id", entry).order("created_at"),
  ]);
  if (error) throw new Error(`The sources could not be read: ${error.message}`);
  const sources = data.map((source) => {
    const column = SOURCES.find(([name]) => source[name])?.[0];
    const found = column && options[column].find((option) => option.value === source[column]);
    return { id: String(source.id), label: source.source_url ?? (found ? found.label : "An archived record") };
  });
  return <SourcesPanel entry={entry} sources={sources} canEdit={canEdit} choices={fields.map((field) => ({ column: field.name, label: field.label, options: options[field.name] }))} />;
}

async function Highlights({ slide, canEdit }: { slide: string; canEdit: boolean }) {
  const supabase = await createClient();
  const [options, { data, error }] = await Promise.all([
    loadOptions([{ name: "stat", label: "Figure", kind: "relation", table: "impact_stats" }]),
    supabase.from("hero_slide_highlights").select("id,label,impact_stat_id,icon_key,sort_order").eq("slide_id", slide).order("sort_order"),
  ]);
  if (error) throw new Error(`The key facts could not be read: ${error.message}`);
  return <HighlightsPanel slide={slide} rows={data as Highlight[]} stats={options.stat} canEdit={canEdit} />;
}

/** The page of one record: its form, its status and whatever hangs on it. */
export async function EditRecord({ type, id, isNew }: { type: ContentKey; id: string; isNew: boolean }) {
  const staff = await requireStaff();
  if (!mayEdit(staff, type)) redirect("/admin");
  const row = await loadRecord(type, id);
  if (!row) notFound();

  const { fields, section, mediaColumn, one, needsConsent, canAdd } = contentType(type);
  const isMedia = type === "media_assets";
  const supabase = await createClient();
  const [options, proposals, names, media, consent] = await Promise.all([
    loadOptions(fields, id),
    row.status === "published" ? loadProposals(type, row) : [],
    loadStaffNames(),
    mediaColumn ? loadMediaPanel(mediaColumn, id) : null,
    needsConsent ? supabase.rpc("check_consent", { p_entity_type: type, p_entity_id: id }) : null,
  ]);
  const canEdit = row.status === "draft" || (row.status === "published" && staff.isApprover);
  const who = (value: unknown) => names.get(String(value)) ?? null;
  const history: [string, string | null, unknown][] = [
    ["Added", who(row.created_by), row.created_at],
    ["Last edited", who(row.updated_by), row.updated_at],
    ["Approved", who(row.verified_by), row.verified_at],
    ["Archived", null, row.archived_at],
  ];

  return (
    <>
      <PageTitle
        title={titleOf(type, row)}
        back={<Link href={`/admin/${section}`} className="mb-2 inline-flex min-h-9 items-center gap-2 text-[15px] font-medium text-[#a30c1d] hover:underline"><ArrowLeft aria-hidden className="size-4" /> {SECTIONS[section].title}</Link>}
        intro={one}
      />
      {isNew && row.status === "draft" && (
        <p className="mb-5 rounded-lg border border-[#bfe6ca] bg-[#eefaf1] px-4 py-3 text-[15px] text-[#14592a]">
          Draft saved.{mediaColumn && " You can now add photos."}
        </p>
      )}

      {proposals.map((proposal) => (
        <section key={proposal.id} className={`${card} mb-6 border-[#c8d8f8] p-5`}>
          <h2 className="text-[18px] font-bold">A change is waiting for approval</h2>
          <p className="mt-1 text-[15px] text-[#4d525b]">From {proposal.author}, {dateTime(proposal.createdAt)}.</p>
          {proposal.isOutdated && (
            <p className="mt-3 rounded-lg bg-[#fff5e6] px-4 py-3 text-[15px] text-[#7a4304]">
              The live version has changed since this was written, so it can&apos;t be applied. Copy what you need into the form below, then turn it down.
            </p>
          )}
          <dl className="mt-4 space-y-4">
            {fields.filter((field) => field.name in proposal.changes).map((field) => (
              <div key={field.name}>
                <dt className="text-[15px] font-semibold">{field.label}</dt>
                <dd className="mt-1 grid gap-2 text-[15px] whitespace-pre-line sm:grid-cols-2">
                  <span className="rounded-lg bg-[#f7f8fa] px-3 py-2 text-[#5d626b]"><span className="block text-sm font-medium">Now</span>{readable(field, row[field.name], options)}</span>
                  <span className="rounded-lg bg-[#eef4ff] px-3 py-2"><span className="block text-sm font-medium text-[#1c4aa8]">Proposed</span>{readable(field, proposal.changes[field.name], options)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <ProposalButtons id={proposal.id} isApprover={staff.isApprover} isMine={proposal.isMine} isOutdated={proposal.isOutdated} />
        </section>
      ))}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <EditForm
          type={type} id={id} version={row.updated_at} status={row.status} fields={fields}
          values={formValues(fields, row)} options={options} isApprover={staff.isApprover}
        />
        <div className="space-y-6">
          <Panel title="Status">
            <StatusBadge status={row.status} large />
            <p className="mt-3 mb-4 text-[15px] text-[#4d525b]">{EXPLAIN[row.status]}</p>
            <RecordActions
              type={type} id={id} version={row.updated_at} status={row.status} canDelete={row.published_at === null && (isMedia || canAdd)}
              isApprover={staff.isApprover} canDeleteFile={staff.isApprover || staff.canManageConsent}
            />
            <dl className="mt-4 space-y-1.5 border-t border-[#e6e8ec] pt-4 text-sm text-[#4d525b]">
              {history.filter(([, , time]) => time).map(([label, name, time]) => (
                <div key={label} className="flex flex-wrap justify-between gap-x-4">
                  <dt>{label}</dt><dd className="text-right">{dateTime(String(time))}{name && `, ${name}`}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          {isMedia && <FilePreview row={row} />}
          {needsConsent && (!isMedia || row.needs_consent === true) && (
            <Panel title="Consent">
              <ConsentPanel type={type} id={id} isValid={consent?.data === true} canManage={staff.canManageConsent} today={toDateInput(new Date().toISOString())} />
            </Panel>
          )}
          {media && mediaColumn && (
            <Panel title="Photos and videos"><MediaPanel column={mediaColumn} owner={id} {...media} canEdit={canEdit} /></Panel>
          )}
          {type === "hero_slides" && <Panel title="Key facts"><Highlights slide={id} canEdit={canEdit} /></Panel>}
          {type === "knowledge_entries" && <Panel title="Answered by"><Sources entry={id} canEdit={canEdit} /></Panel>}
        </div>
      </div>
    </>
  );
}
