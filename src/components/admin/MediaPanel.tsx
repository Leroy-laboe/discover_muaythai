"use client";

import { FileText, Film, Plus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { attachMedia, detachMedia } from "@/app/admin/_actions/media";
import type { MediaChoice, MediaLink } from "@/lib/admin/data";
import { useAct } from "./RecordActions";
import { Message, StatusBadge, buttonPlain, buttonQuiet, input } from "./ui";

const ROLES: { value: string; label: string; kind: "image" | "video" }[] = [
  { value: "cover", label: "Main photo", kind: "image" },
  { value: "cover_mobile", label: "Main photo on phones", kind: "image" },
  { value: "gallery", label: "Gallery", kind: "image" },
  { value: "logo", label: "Logo", kind: "image" },
  { value: "video", label: "Video", kind: "video" },
  { value: "video_mobile", label: "Video on phones", kind: "video" },
];

function Preview({ file, className }: { file: { url: string | null; kind: string }; className: string }) {
  const Icon = file.kind === "video" ? Film : FileText;
  return (
    <span className={`relative flex items-center justify-center overflow-hidden bg-[#eef0f3] text-[#5d626b] ${className}`}>
      {file.kind === "image" && file.url ? (
        <Image src={file.url} alt="" fill unoptimized sizes="240px" className="object-cover" />
      ) : (
        <Icon aria-hidden className="size-8" strokeWidth={1.5} />
      )}
    </span>
  );
}

/** The photos and videos of a record, chosen from the media library. */
export function MediaPanel({ column, owner, links, library, canEdit }: {
  column: string; owner: string; links: MediaLink[]; library: MediaChoice[]; canEdit: boolean;
}) {
  const { state, busy, act } = useAct();
  const dialog = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState("cover");
  const [search, setSearch] = useState("");
  const kind = ROLES.find((item) => item.value === role)!.kind;
  const shown = library.filter((file) => file.kind === kind && file.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-4">
      {links.length > 0 ? (
        <ul className="space-y-3">
          {links.map((link) => (
            <li key={link.id} className="flex items-center gap-3">
              <Preview file={link} className="h-14 w-20 shrink-0 rounded-md" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{ROLES.find((item) => item.value === link.role)?.label}</span>
                <Link href={`/admin/edit/media_assets/${link.mediaId}`} className="block truncate text-sm text-[#4d525b] underline-offset-2 hover:underline">
                  {link.title}
                </Link>
                {link.status !== "published" && <span className="text-sm text-[#8a4b04]">Not published, so visitors won&apos;t see it</span>}
              </span>
              {canEdit && (
                <button type="button" disabled={busy} onClick={() => act(() => detachMedia(link.id))} className={`${buttonQuiet} shrink-0`}>
                  Remove<span className="sr-only"> {link.title}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-[#5d626b]">No photos yet.</p>
      )}
      {canEdit && (
        <button type="button" onClick={() => dialog.current?.showModal()} className={buttonPlain}>
          <Plus aria-hidden className="size-4" /> Add from the library
        </button>
      )}
      <Message state={state} />

      <dialog
        ref={dialog}
        aria-labelledby="library-title"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto max-h-[85svh] w-[min(56rem,calc(100vw-2rem))] rounded-xl bg-white p-0 text-[#0e1013] shadow-2xl backdrop:bg-black/55"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 id="library-title" className="text-xl font-bold">Add from the library</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-[#f0f1f4]">
              <X aria-hidden className="size-5" />
              <span className="sr-only">Close</span>
            </button>
          </div>
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <label className="text-[15px] font-semibold">
              Use it as
              <select value={role} onChange={(event) => setRole(event.target.value)} className={`${input} mt-1.5 font-normal`}>
                {ROLES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="text-[15px] font-semibold">
              Search
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className={`${input} mt-1.5 font-normal`} />
            </label>
          </div>
          {shown.length ? (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {shown.slice(0, 60).map((file) => (
                <li key={file.id}>
                  <button
                    type="button"
                    disabled={busy}
                    className="block w-full rounded-lg text-left disabled:opacity-50"
                    onClick={() => {
                      dialog.current?.close();
                      act(() => attachMedia(column, owner, file.id, role));
                    }}
                  >
                    <Preview file={file} className="aspect-4/3 w-full rounded-lg" />
                    <span className="mt-1.5 mb-1 line-clamp-2 text-sm font-medium break-words">{file.title}</span>
                    <StatusBadge status={file.status} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-[#f7f8fa] px-4 py-8 text-center text-[#4d525b]">
              No {kind === "video" ? "videos" : "pictures"} found.{" "}
              <Link href="/admin/media" className="font-semibold text-[#a30c1d] underline">Upload one</Link>
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
