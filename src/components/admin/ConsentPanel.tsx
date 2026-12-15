"use client";

import { startTransition, useActionState, useState, useTransition, type SubmitEvent } from "react";
import { saveConsent, viewConsent, withdrawConsent, type Consent } from "@/app/admin/_actions/staff";
import { useAct } from "./RecordActions";
import { Message, buttonPlain, buttonQuiet, input } from "./ui";

/** Who agreed to a story or a photo. Whether consent is valid shows to everyone; the records need their own permission. */
export function ConsentPanel({ type, id, isValid, canManage, today }: {
  type: string; id: string; isValid: boolean; canManage: boolean; today: string;
}) {
  const [records, setRecords] = useState<Consent[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, load] = useTransition();
  const [saved, save, saving] = useActionState(saveConsent, null);
  const { state, busy, act } = useAct();

  const open = () =>
    load(async () => {
      const answer = await viewConsent(type, id);
      if ("error" in answer) setProblem(answer.error);
      else {
        setRecords(answer.records);
        setProblem(null);
      }
    });

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => save(data));
    setRecords(null);
  };

  return (
    <div className="space-y-4">
      <p className={`rounded-lg px-4 py-3 text-[15px] ${isValid ? "bg-[#eefaf1] text-[#14592a]" : "bg-[#fff5e6] text-[#7a4304]"}`}>
        {isValid ? "Consent is recorded and valid." : "No valid consent is recorded yet."}
      </p>
      {!canManage ? (
        <p className="text-sm text-[#5d626b]">An admin, or someone with access to consent records, can add it.</p>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-3 rounded-lg border border-[#e6e8ec] p-4">
            <h3 className="font-semibold">Record one person&apos;s consent</h3>
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="id" value={id} />
            <label className="block text-[15px] font-medium">
              Date they agreed
              <input type="date" name="obtained" required max={today} className={`${input} mt-1`} />
            </label>
            <label className="block text-[15px] font-medium">
              What they agreed to
              <textarea name="scope" required rows={2} placeholder="Photo and first name on the website" className={`${input} mt-1`} />
            </label>
            <label className="block text-[15px] font-medium">
              Ends on (if there is an end date)
              <input type="date" name="expires" className={`${input} mt-1`} />
            </label>
            <label className="flex min-h-11 items-center gap-3 text-[15px]">
              <input type="checkbox" name="guardian" className="size-5 accent-[#b50d20]" /> Given by a parent or guardian
            </label>
            <button disabled={saving} className={buttonPlain}>{saving ? "Saving…" : "Record consent"}</button>
            <Message state={saved} />
          </form>
          {records === null ? (
            <button type="button" onClick={open} disabled={loading} className={buttonQuiet}>
              {loading ? "Opening…" : "See the records (this is logged)"}
            </button>
          ) : records.length === 0 ? (
            <p className="text-[15px] text-[#5d626b]">No records.</p>
          ) : (
            <ul className="space-y-2">
              {records.map((record) => (
                <li key={record.id} className="rounded-lg bg-[#f7f8fa] px-4 py-3 text-[15px]">
                  <p>{record.scope}</p>
                  <p className="text-sm text-[#5d626b]">
                    Agreed {record.obtained_at}
                    {record.given_by_guardian && ", by a parent or guardian"}
                    {record.expires_on && `, ends ${record.expires_on}`}
                  </p>
                  {record.withdrawn_at ? (
                    <p className="text-sm font-semibold text-[#8c0a19]">Withdrawn</p>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className={`${buttonQuiet} -ml-3`}
                      onClick={() => {
                        act(() => withdrawConsent(record.id), "Withdraw this person's consent? What it covers is taken offline at once.");
                        setRecords(null);
                      }}
                    >
                      Withdraw
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {problem && <Message state={{ error: problem }} />}
          <Message state={state} />
        </>
      )}
    </div>
  );
}
