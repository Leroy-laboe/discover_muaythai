import { SignInForm } from "@/components/admin/AccountForms";

export const metadata = { title: "Sign in" };

export default async function SignIn({ searchParams }: PageProps<"/admin/sign-in">) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Sign in</h1>
      <SignInForm next={typeof next === "string" ? next : "/admin"} />
    </>
  );
}
