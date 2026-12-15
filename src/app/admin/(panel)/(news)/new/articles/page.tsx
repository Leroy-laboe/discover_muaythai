import { NewRecord } from "@/components/admin/NewRecord";

export const metadata = { title: "Add: News article" };

export default function NewArticle() {
  return <NewRecord type="articles" />;
}
