import { EditRecord } from "@/components/admin/EditRecord";

export const metadata = { title: "Edit file" };

export default async function EditFile({ params }: PageProps<"/admin/edit/media_assets/[id]">) {
  return <EditRecord type="media_assets" id={(await params).id} isNew={false} />;
}
