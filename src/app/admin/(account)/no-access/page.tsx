import { signOut } from "@/app/admin/_actions/auth";
import { buttonPlain } from "@/components/admin/ui";

export const metadata = { title: "No access" };

export default function NoAccess() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">No access yet</h1>
      <p className="mt-2 mb-6 text-[15.5px] text-[#4d525b]">
        You&apos;re signed in, but this account isn&apos;t active staff. Ask a DMT administrator to give you access under Settings.
      </p>
      <form action={signOut}><button className={`${buttonPlain} w-full`}>Sign out</button></form>
    </>
  );
}
