import { SetPasswordForm } from "@/components/admin/AccountForms";

export const metadata = { title: "Choose a password" };

export default function SetPassword() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">Choose a password</h1>
      <SetPasswordForm />
    </>
  );
}
