"use client";

import { startTransition, useActionState, useEffect, useState, type SubmitEvent } from "react";
import { createContent, saveContent } from "@/app/admin/_actions/content";
import type { Field, Option, Status } from "@/lib/admin/schema";
import { Message, buttonPlain, buttonRed, card, input } from "./ui";

export type Values = Record<string, string | boolean>;

function Control({ field, value, options, disabled }: { field: Field; value: string | boolean; options?: Option[]; disabled: boolean }) {
  const id = `field-${field.name}`;
  const help = field.help || field.toPublish ? `${id}-help` : undefined;
  const common = { id, name: field.name, disabled, "aria-describedby": help };

  if (field.kind === "boolean") {
    return (
      <div className="sm:col-span-2">
        <label className="flex min-h-11 items-center gap-3 text-[15.5px] font-medium">
          <input type="checkbox" {...common} defaultChecked={value === true} className="size-5 accent-[#b50d20]" />
          {field.label}
        </label>
        {field.help && <p id={help} className="text-sm text-[#5d626b]">{field.help}</p>}
      </div>
    );
  }
  const text = String(value);
  const choices = field.options ?? options;
  return (
    <div className={field.half ? "" : "sm:col-span-2"}>
      <label htmlFor={id} className="mb-1.5 block text-[15.5px] font-semibold">
        {field.label}
        {field.required && <span className="font-normal text-[#5d626b]"> (needed)</span>}
      </label>
      {choices ? (
        <select {...common} defaultValue={text} required={field.required} className={input}>
          {(!field.required || text === "") && <option value="">{field.required ? "Choose…" : "Not set"}</option>}
          {/* A choice that is no longer offered, such as an archived location, is kept until someone changes it. */}
          {text && !choices.some((option) => option.value === text) && <option value={text}>Archived record</option>}
          {choices.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : field.kind === "textarea" || field.kind === "list" ? (
        <textarea {...common} defaultValue={text} required={field.required} rows={field.rows ?? 3} className={`${input} leading-relaxed`} />
      ) : (
        <input
          {...common} defaultValue={text} required={field.required} className={input}
          type={field.kind === "number" ? "number" : field.kind === "date" ? "date" : "text"}
          step={field.kind === "number" ? (field.step ?? 1) : undefined}
        />
      )}
      {help && (
        <p id={help} className="mt-1.5 text-sm text-[#5d626b]">
          {field.help}{field.help && field.toPublish && " "}{field.toPublish && "Needed before publishing."}
        </p>
      )}
    </div>
  );
}

/** One form for every kind of content, drawn from lib/admin/schema.ts. Without an id it adds a new record. */
export function EditForm({ type, id, version, status, fields, values, options, isApprover }: {
  type: string;
  id?: string;
  version?: string;
  status?: Status;
  fields: Field[];
  values: Values;
  options: Record<string, Option[]>;
  isApprover: boolean;
}) {
  const [state, act, busy] = useActionState(id ? saveContent : createContent, null);
  const [dirty, setDirty] = useState(false);
  const locked = status === "in_review" || status === "archived";

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    // Sent by hand, because React empties a form it submits itself, also when the answer is an error.
    event.preventDefault();
    const pressed = event.nativeEvent.submitter as HTMLButtonElement | null;
    if (pressed?.value === "publish" && !confirm("Approve and publish this? Your name is recorded as the approver.")) return;
    const form = new FormData(event.currentTarget, pressed);
    setDirty(false);
    startTransition(() => act(form));
  };

  const main = fields.filter((field) => !field.more);
  const more = fields.filter((field) => field.more);
  const draw = (field: Field) => <Control key={field.name} field={field} value={values[field.name]} options={options[field.name]} disabled={locked} />;

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} className={`${card} p-5 sm:p-6`}>
      {/* Underscored, so they can't be mistaken for a field of the record, such as a partner's "type". */}
      <input type="hidden" name="_type" value={type} />
      {id && <input type="hidden" name="_id" value={id} />}
      {version && <input type="hidden" name="_version" value={version} />}

      {/* Drawn afresh when the stored values change (someone's proposal was applied), but not when only a photo did. */}
      <div key={JSON.stringify(values)}>
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">{main.map(draw)}</div>
        {more.length > 0 && (
          <details className="mt-6 border-t border-[#e6e8ec] pt-4">
            <summary className="cursor-pointer rounded py-1 text-[15.5px] font-semibold">More settings</summary>
            <div className="mt-4 grid gap-x-5 gap-y-5 sm:grid-cols-2">{more.map(draw)}</div>
          </details>
        )}
      </div>

      <div className="mt-6 space-y-4 border-t border-[#e6e8ec] pt-5">
        {dirty && !busy ? <p className="text-[15px] text-[#8a4b04]">You have unsaved changes.</p> : !busy && <Message state={state} />}
        {!locked && (
          <div className="flex flex-wrap gap-3">
            {!id ? (
              <button name="_intent" value="save" disabled={busy} className={buttonRed}>{busy ? "Saving…" : "Save as a draft"}</button>
            ) : status === "published" ? (
              <button name="_intent" value="save" disabled={busy} className={buttonRed}>
                {busy ? "Saving…" : isApprover ? "Save and update the live version" : "Send changes for approval"}
              </button>
            ) : (
              <>
                <button name="_intent" value="save" disabled={busy} className={buttonPlain}>{busy ? "Saving…" : "Save draft"}</button>
                {isApprover && <button name="_intent" value="publish" disabled={busy} className={buttonRed}>Approve and publish</button>}
                <button name="_intent" value="submit" disabled={busy} className={isApprover ? buttonPlain : buttonRed}>Send for review</button>
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
