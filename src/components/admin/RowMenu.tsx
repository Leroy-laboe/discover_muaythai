"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { moveContent, type SaveState } from "@/app/admin/_actions/content";
import type { Item } from "@/lib/admin/data";
import { useDropdown } from "./useDropdown";

const entry = "flex min-h-11 w-full items-center px-4 text-left text-[15px] hover:bg-[#f3f4f6] disabled:opacity-50";

/** The "…" at the end of a row. Publishing isn't here: it should follow a look at the record. */
export function RowMenu({ item, isApprover }: { item: Item; isApprover: boolean }) {
  const { open, setOpen, box, button } = useDropdown();
  const [result, setResult] = useState<SaveState>(null);
  const [busy, start] = useTransition();

  const move = (step: "submit" | "archive" | "return") =>
    start(async () => {
      const answer = await moveContent(item.type, item.id, step, item.updatedAt);
      setResult(answer);
      if (!answer?.error) setOpen(false);
    });

  return (
    <div ref={box} className="relative inline-block">
      <button
        ref={button} type="button" onClick={() => { setResult(null); setOpen(!open); }} aria-expanded={open}
        className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-[#eff0f3]"
      >
        <Ellipsis aria-hidden className="size-[23px]" strokeWidth={2.8} />
        <span className="sr-only">Actions for {item.title}</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-20 w-56 overflow-hidden rounded-lg border border-[#e1e3e8] bg-white py-1 text-left whitespace-normal shadow-lg">
          <Link href={`/admin/edit/${item.type}/${item.id}`} className={entry}>Open</Link>
          {item.status === "draft" && (
            <button type="button" disabled={busy} onClick={() => move("submit")} className={entry}>Send for review</button>
          )}
          {(item.status === "in_review" || (item.status === "archived" && isApprover)) && (
            <button type="button" disabled={busy} onClick={() => move("return")} className={entry}>Return to draft</button>
          )}
          {item.status === "published" && isApprover && (
            <button
              type="button" disabled={busy} className={entry}
              onClick={() => confirm(`Archive "${item.title}"? It will no longer be published.`) && move("archive")}
            >
              Archive
            </button>
          )}
          {result?.error && <p role="alert" className="px-4 py-2 text-sm text-[#8c0a19]">{result.error}</p>}
        </div>
      )}
    </div>
  );
}
