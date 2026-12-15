import { notFound } from "next/navigation";
import { EditRecord } from "@/components/admin/EditRecord";
import { isContentKey } from "@/lib/admin/schema";
import { requireAdmin } from "@/lib/admin/session";

export const metadata = { title: "Edit" };

export default async function EditPage({ params, searchParams }: PageProps<"/admin/edit/[type]/[id]">) {
  const [{ type, id }, query] = await Promise.all([params, searchParams, requireAdmin()]);
  if (!isContentKey(type)) notFound();
  return <EditRecord type={type} id={id} isNew={query.new === "1"} />;
}
