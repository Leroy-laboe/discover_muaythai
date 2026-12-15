"use client";

import { useState, type SubmitEvent } from "react";
import { removeChild, saveChild } from "@/app/admin/_actions/content";
import type { Option } from "@/lib/admin/schema";
import { useAct } from "./RecordActions";
import { Message, buttonPlain, buttonQuiet, input } from "./ui";

export type Highlight = { id: string; label: string; impact_stat_id: string | null; icon_key: string | null; sort_order: number };

const ICONS = ["people", "education", "work", "school", "leadership", "teamwork", "idea", "growth", "partnership", "community"];
const small = "block text-sm font-medium";

/** The short key facts on a hero slide. A figure always comes from the impact figures, so a number is kept in one place. */
export function HighlightsPanel({ slide, rows, stats, canEdit }: { slide: string; rows: Highlight[]; stats: Option[]; canEdit: boolean }) {
  const { state, busy, act } = useAct();
  const [adding, setAdding] = useState(false);

  const submit = (event: SubmitEvent<HTMLFormElement>, row?: Highlight) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    act(() =>
      saveChild("hero_slide_highlights", slide, row?.id ?? null, {
        label: String(data.get("label")).replace(/\r\n?/g, "\n").trim(),
        impact_stat_id: String(data.get("stat")) || null,
        icon_key: String(data.get("icon")) || null,
        sort_order: Number(data.get("order")) || 0,
      }),
    );
    setAdding(false);
  };

  const form = (row?: Highlight) => (
    <form key={row ? JSON.stringify(row) : "new"} onSubmit={(event) => submit(event, row)} className="space-y-3 rounded-lg border border-[#e6e8ec] p-4">
      <label className={small}>
        Text
        <textarea name="label" required rows={2} defaultValue={row?.label} disabled={!canEdit} className={`${input} mt-1`} />
      </label>
      <label className={small}>
        Figure
        <select name="stat" defaultValue={row?.impact_stat_id ?? ""} disabled={!canEdit} className={`${input} mt-1`}>
          <option value="">No figure</option>
          {stats.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={small}>
          Icon
          <select name="icon" defaultValue={row?.icon_key ?? ""} disabled={!canEdit} className={`${input} mt-1`}>
            <option value="">None</option>
            {[...new Set([...ICONS, ...(row?.icon_key ? [row.icon_key] : [])])].map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className={small}>
          Position
          <input type="number" name="order" defaultValue={row?.sort_order ?? rows.length + 1} disabled={!canEdit} className={`${input} mt-1`} />
        </label>
      </div>
      {canEdit && (
        <div className="flex gap-2">
          <button disabled={busy} className={buttonPlain}>{row ? "Save" : "Add"}</button>
          {row ? (
            <button type="button" disabled={busy} className={buttonQuiet} onClick={() => act(() => removeChild("hero_slide_highlights", row.id), "Remove this key fact?")}>
              Remove
            </button>
          ) : (
            <button type="button" className={buttonQuiet} onClick={() => setAdding(false)}>Cancel</button>
          )}
        </div>
      )}
    </form>
  );

  return (
    <div className="space-y-3">
      {rows.map((row) => <div key={row.id}>{form(row)}</div>)}
      {adding ? form() : canEdit && <button type="button" className={buttonPlain} onClick={() => setAdding(true)}>Add a key fact</button>}
      <Message state={state} />
    </div>
  );
}

export type SourceChoice = { column: string; label: string; options: Option[] };

/** The records a chatbot answer is drawn from, so the answer follows when they change. */
export function SourcesPanel({ entry, sources, choices, canEdit }: {
  entry: string; sources: { id: string; label: string }[]; choices: SourceChoice[]; canEdit: boolean;
}) {
  const { state, busy, act } = useAct();
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const [column, id] = String(new FormData(event.currentTarget).get("source")).split(":");
    if (id) act(() => saveChild("knowledge_sources", entry, null, { [column]: id }));
  };
  const addLink = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = String(new FormData(event.currentTarget).get("url")).trim();
    if (url) act(() => saveChild("knowledge_sources", entry, null, { source_url: url }));
  };
  return (
    <div className="space-y-4">
      {sources.length ? (
        <ul className="space-y-1">
          {sources.map((source) => (
            <li key={source.id} className="flex items-center justify-between gap-3 text-[15px]">
              <span className="min-w-0 break-words">{source.label}</span>
              {canEdit && (
                <button type="button" disabled={busy} className={buttonQuiet} onClick={() => act(() => removeChild("knowledge_sources", source.id))}>
                  Remove<span className="sr-only"> {source.label}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-[#5d626b]">None linked.</p>
      )}
      {canEdit && (
        <form onSubmit={submit} className="space-y-3">
          <label className={small}>
            Link a record
            <select name="source" required defaultValue="" className={`${input} mt-1`}>
              <option value="">Choose…</option>
              {choices.filter((choice) => choice.options.length).map((choice) => (
                <optgroup key={choice.column} label={choice.label}>
                  {choice.options.map((option) => <option key={option.value} value={`${choice.column}:${option.value}`}>{option.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <button disabled={busy} className={buttonPlain}>Link it</button>
        </form>
      )}
      {canEdit && (
        <form key={sources.length} onSubmit={addLink} className="space-y-3">
          <label className={small}>
            Or add a button with a link
            <input name="url" required placeholder="https://wa.me/60…" className={`${input} mt-1`} />
          </label>
          <p className="text-sm text-[#5d626b]">A WhatsApp, email, phone or web address. Visitors see it under the answer.</p>
          <button disabled={busy} className={buttonPlain}>Add the link</button>
        </form>
      )}
      <Message state={state} />
    </div>
  );
}
