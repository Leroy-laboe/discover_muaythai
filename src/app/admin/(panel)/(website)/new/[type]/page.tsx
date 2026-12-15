import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewRecord } from "@/components/admin/NewRecord";
import { CONTENT_KEYS, NEWS_TYPES, contentType, isContentKey } from "@/lib/admin/schema";
import { requireAdmin } from "@/lib/admin/session";

export const generateStaticParams = () =>
  CONTENT_KEYS.filter((key) => contentType(key).canAdd && !NEWS_TYPES.includes(key)).map((type) => ({ type }));

export async function generateMetadata({ params }: PageProps<"/admin/new/[type]">): Promise<Metadata> {
  const { type } = await params;
  return isContentKey(type) ? { title: `Add: ${contentType(type).one}` } : {};
}

export default async function NewPage({ params }: PageProps<"/admin/new/[type]">) {
  const { type } = await params;
  await requireAdmin();
  if (!isContentKey(type) || !contentType(type).canAdd) notFound();
  return <NewRecord type={type} />;
}
