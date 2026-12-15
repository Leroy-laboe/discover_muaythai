"use client";

import { useEffect } from "react";
import { buttonRed } from "@/components/admin/ui";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="max-w-xl py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">This page couldn&apos;t load</h1>
      <p className="mt-3 text-[17px] text-[#4d525b]">
        The database didn&apos;t answer. Check your connection and try again. Nothing you saved earlier is lost.
      </p>
      <button type="button" onClick={() => retry()} className={`${buttonRed} mt-6`}>Try again</button>
    </div>
  );
}
