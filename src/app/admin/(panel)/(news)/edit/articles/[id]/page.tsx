import { EditRecord } from "@/components/admin/EditRecord";

export const metadata = { title: "Edit article" };

export default async function EditArticle({ params, searchParams }: PageProps<"/admin/edit/articles/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <EditRecord type="articles" id={id} isNew={query.new === "1"} />;
}
