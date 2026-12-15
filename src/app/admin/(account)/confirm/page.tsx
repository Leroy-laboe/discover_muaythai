import Link from "next/link";
import { ConfirmForm } from "@/components/admin/AccountForms";

// The link holds a one-time code, so it is kept out of any request this page makes.
export const metadata = { title: "Confirm", referrer: "no-referrer" as const };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

/** Where the links in invitation and password emails lead. */
export default async function Confirm({ searchParams }: PageProps<"/admin/confirm">) {
  const query = await searchParams;
  const values = { token_hash: one(query.token_hash), type: one(query.type), code: one(query.code) };
  const hasLink = values.token_hash !== "" || values.code !== "";
  return hasLink ? (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">{values.type === "invite" ? "Welcome to the team" : "Choose a new password"}</h1>
      <p className="mt-2 mb-6 text-[15.5px] text-[#4d525b]">
        {values.type === "invite" ? "Continue to accept the invitation and choose your password." : "Continue to confirm it's you, then choose your new password."}
      </p>
      <ConfirmForm values={values} />
    </>
  ) : (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">This link doesn&apos;t work</h1>
      <p className="mt-2 text-[15.5px] text-[#4d525b]">
        It has expired or was already used. <Link href="/admin/forgot-password" className="font-medium text-[#a30c1d] underline">Ask for a new one</Link>, or ask the person who invited you.
      </p>
    </>
  );
}
