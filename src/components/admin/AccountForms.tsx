"use client";

import Link from "next/link";
import { startTransition, useActionState, type ReactNode, type SubmitEvent } from "react";
import { changePassword, confirmLink, requestReset, setPassword, signIn, type FormState } from "@/app/admin/_actions/auth";
import { saveStaff } from "@/app/admin/_actions/staff";
import { Message, buttonPlain, buttonRed, input } from "./ui";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** A form that keeps what was typed when the answer is an error, and says what happened. */
function ActionForm({ action, submit, plain, children }: { action: Action; submit: string; plain?: boolean; children?: ReactNode }) {
  const [state, act, busy] = useActionState(action, null);
  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    startTransition(() => act(data));
    for (const field of form.querySelectorAll<HTMLInputElement>("input[type=password]")) field.value = "";
  };
  return (
    // "post" matters if the page's code hasn't loaded yet: a password must never end up in the address.
    <form method="post" onSubmit={send} className="space-y-4">
      {children}
      {!busy && <Message state={state} />}
      <button disabled={busy} className={plain ? buttonPlain : `${buttonRed} w-full`}>{busy ? "One moment…" : submit}</button>
    </form>
  );
}

function Input({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-[15.5px] font-semibold">
      {label}
      <input {...props} className={`${input} mt-1.5 font-normal`} />
    </label>
  );
}

const NewPassword = () => (
  <>
    <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required />
    <Input label="New password again" name="again" type="password" autoComplete="new-password" minLength={10} required />
    <p className="text-sm text-[#5d626b]">At least 10 characters. A few words together are easy to remember and hard to guess.</p>
  </>
);

export const SignInForm = ({ next }: { next: string }) => (
  <>
    <ActionForm action={signIn} submit="Sign in">
      <input type="hidden" name="next" value={next} />
      <Input label="Email" name="email" type="email" autoComplete="username" required />
      <Input label="Password" name="password" type="password" autoComplete="current-password" required />
    </ActionForm>
    <p className="mt-5 text-center text-[15px]"><Link href="/admin/forgot-password" className="font-medium text-[#a30c1d] underline">Forgot your password?</Link></p>
  </>
);

export const ForgotForm = () => (
  <>
    <ActionForm action={requestReset} submit="Send the link"><Input label="Email" name="email" type="email" autoComplete="username" required /></ActionForm>
    <p className="mt-5 text-center text-[15px]"><Link href="/admin/sign-in" className="font-medium text-[#a30c1d] underline">Back to sign in</Link></p>
  </>
);

export const ConfirmForm = ({ values }: { values: Record<string, string> }) => (
  <ActionForm action={confirmLink} submit="Continue">
    {Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
  </ActionForm>
);

export const SetPasswordForm = () => <ActionForm action={setPassword} submit="Save and continue"><NewPassword /></ActionForm>;

export const ChangePasswordForm = () => (
  <ActionForm action={changePassword} submit="Change password" plain>
    <Input label="Current password" name="current" type="password" autoComplete="current-password" required />
    <NewPassword />
  </ActionForm>
);

export type Person = {
  id: string; email: string; display_name: string; role: string; can_handle_enquiries: boolean; can_manage_consent: boolean; is_active: boolean;
};

export function StaffForm({ person }: { person?: Person }) {
  const check = "flex min-h-11 items-center gap-3 text-[15px]";
  return (
    <ActionForm action={saveStaff} submit={person ? "Save access" : "Give access"} plain>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Email" name="email" type="email" autoComplete="off" defaultValue={person?.email} readOnly={!!person} required />
        <Input label="Name" name="name" autoComplete="off" defaultValue={person?.display_name} maxLength={120} required />
      </div>
      <label className="block text-[15.5px] font-semibold">
        Role
        <select name="role" defaultValue={person?.role ?? "editor"} className={`${input} mt-1.5 font-normal`}>
          <option value="editor">Editor: writes drafts and proposes changes</option>
          <option value="approver">Approver: also publishes and archives</option>
          <option value="admin">Administrator: also manages staff</option>
        </select>
      </label>
      <div>
        <label className={check}><input type="checkbox" name="consent" defaultChecked={person?.can_manage_consent} className="size-5 accent-[#b50d20]" /> May see and record consent</label>
        <label className={check}><input type="checkbox" name="enquiries" defaultChecked={person?.can_handle_enquiries} className="size-5 accent-[#b50d20]" /> May handle enquiries</label>
        <label className={check}><input type="checkbox" name="active" defaultChecked={person?.is_active ?? true} className="size-5 accent-[#b50d20]" /> Active (clear this to remove their access)</label>
      </div>
    </ActionForm>
  );
}
