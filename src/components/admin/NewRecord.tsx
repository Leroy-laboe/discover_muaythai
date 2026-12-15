import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EditForm } from "@/components/admin/EditForm";
import { PageTitle } from "@/components/admin/ui";
import { loadOptions } from "@/lib/admin/data";
import { SECTIONS, contentType, type ContentKey } from "@/lib/admin/schema";
import { mayEdit, requireStaff } from "@/lib/admin/session";
import { formValues } from "@/lib/admin/values";

/** What a new record starts with, where the database has a default. */
const DEFAULTS: Record<string, string> = { sort_order: "0", enquiry_type: "general", enrolment_status: "not_announced" };

/** The empty form for a record of a type that can be added. */
export async function NewRecord({ type }: { type: ContentKey }) {
  const staff = await requireStaff();
  if (!mayEdit(staff, type)) redirect("/admin");
  const { fields, one, section } = contentType(type);
  const options = await loadOptions(fields);

  return (
    <div className="max-w-4xl">
      <PageTitle
        title={`Add: ${one}`}
        intro="It starts as a draft, which visitors can't see. You can add photos once it is saved."
        back={<Link href={`/admin/${section}`} className="mb-2 inline-flex min-h-9 items-center gap-2 text-[15px] font-medium text-[#a30c1d] hover:underline"><ArrowLeft aria-hidden className="size-4" /> {SECTIONS[section].title}</Link>}
      />
      <EditForm type={type} fields={fields} values={{ ...formValues(fields), ...Object.fromEntries(fields.filter((field) => field.name in DEFAULTS).map((field) => [field.name, DEFAULTS[field.name]])) }} options={options} isApprover={staff.isApprover} />
    </div>
  );
}
