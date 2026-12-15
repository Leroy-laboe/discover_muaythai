import { ForgotForm } from "@/components/admin/AccountForms";

export const metadata = { title: "Forgot password" };

export default function ForgotPassword() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">Forgot your password?</h1>
      <p className="mt-2 mb-6 text-[15.5px] text-[#4d525b]">We&apos;ll email you a link to choose a new one.</p>
      <ForgotForm />
    </>
  );
}
