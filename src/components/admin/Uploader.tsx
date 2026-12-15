"use client";

import { createClient } from "@supabase/supabase-js";
import { CloudUpload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { finishUpload, startUpload } from "@/app/admin/_actions/media";
import { supabaseConfig } from "@/lib/supabase/config";
import { card } from "./ui";

type Upload = { key: string; name: string; state: "waiting" | "uploading" | "done" | "failed"; id?: string; error?: string };
type Size = { width: number | null; height: number | null; seconds: number | null };

const UNKNOWN: Size = { width: null, height: null, seconds: null };

/** Width, height and length, read from the file in the browser. */
async function measure(file: File): Promise<Size> {
  if (file.type.startsWith("image/")) {
    const picture = await createImageBitmap(file).catch(() => null);
    if (!picture) return UNKNOWN;
    const size = { width: picture.width, height: picture.height, seconds: null };
    picture.close();
    return size;
  }
  if (!file.type.startsWith("video/")) return UNKNOWN;
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  const size = await new Promise<Size>((resolve) => {
    video.onloadedmetadata = () => resolve({ width: video.videoWidth, height: video.videoHeight, seconds: video.duration });
    video.onerror = () => resolve(UNKNOWN);
    setTimeout(() => resolve(UNKNOWN), 10_000);
    video.src = url;
  });
  URL.revokeObjectURL(url);
  return size;
}

/** Sends files straight from the browser to private storage, each with a one-time permit from the server. */
export function Uploader() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [over, setOver] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const busy = uploads.some((upload) => upload.state === "waiting" || upload.state === "uploading");

  const update = (key: string, change: Partial<Upload>) =>
    setUploads((all) => all.map((upload) => (upload.key === key ? { ...upload, ...change } : upload)));

  const send = async (file: File): Promise<Partial<Upload>> => {
    const failed = (error: string): Partial<Upload> => ({ state: "failed", error });
    try {
      const permit = await startUpload(file.name, file.type, file.size);
      if ("error" in permit) return failed(permit.error);
      const { url, key } = supabaseConfig();
      const { storage } = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await storage.from("media-drafts").uploadToSignedUrl(permit.path, permit.token, file, { contentType: file.type });
      if (error) return failed("The upload stopped. Try this file again.");
      const saved = await finishUpload({ path: permit.path, mime: file.type, bytes: file.size, ...(await measure(file)) });
      return "error" in saved ? failed(saved.error) : { state: "done", id: saved.id };
    } catch {
      return failed("The connection was lost. Try this file again.");
    }
  };

  const add = async (files: File[]) => {
    if (!files.length || busy) return;
    const queue = files.map((file) => ({ file, key: crypto.randomUUID() }));
    setUploads(queue.map(({ file, key }) => ({ key, name: file.name, state: "waiting" })));
    // One at a time, so a slow connection finishes the first before it starts the next.
    for (const { file, key } of queue) {
      update(key, { state: "uploading" });
      update(key, await send(file));
    }
  };

  return (
    <section aria-labelledby="upload-title" className={`${card} mb-6 p-4 sm:p-5`}>
      <h2 id="upload-title" className="mb-4 text-[21px] font-bold tracking-[-0.02em]">Upload files</h2>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          void add([...event.dataTransfer.files]);
        }}
        className={`rounded-xl border-2 border-dashed px-4 py-8 text-center ${over ? "border-[#b50d20] bg-[#fdf3f4]" : "border-[#cfd2d9] bg-[#fafbfc]"}`}
      >
        <CloudUpload aria-hidden className="mx-auto size-10 text-[#b50d20]" strokeWidth={1.6} />
        <p className="mt-2 text-[16px]">
          Drop files here, or{" "}
          <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="min-h-9 rounded font-semibold text-[#a30c1d] underline disabled:opacity-50">
            choose files
          </button>
        </p>
        <p className="mt-1 text-sm text-[#5d626b]">Photos, MP4 or WebM videos, and PDFs, up to 50 MB each. They stay private until approved.</p>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,application/pdf"
          onChange={(event) => {
            void add([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </div>
      <ul aria-live="polite" className="mt-4 space-y-2 empty:hidden">
        {uploads.map((upload) => (
          <li key={upload.key} className="flex flex-wrap items-center justify-between gap-x-4 rounded-lg bg-[#f7f8fa] px-4 py-2.5 text-[15px]">
            <span className="min-w-0 truncate font-medium">{upload.name}</span>
            {upload.state === "done" ? (
              <Link href={`/admin/edit/media_assets/${upload.id}`} className="font-semibold text-[#17692f] underline">Uploaded. Add its details</Link>
            ) : (
              <span className={upload.state === "failed" ? "text-[#8c0a19]" : "text-[#5d626b]"}>
                {upload.state === "failed" ? upload.error : upload.state === "uploading" ? "Uploading…" : "Waiting"}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
