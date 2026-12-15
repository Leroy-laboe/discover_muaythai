import { LogOut } from "lucide-react";
import { signOut } from "@/app/admin/_actions/auth";
import { ChangePasswordForm } from "@/components/admin/AccountForms";
import { Card, PageTitle, buttonPlain } from "@/components/admin/ui";
import { ROLE_NAMES, requireStaff } from "@/lib/admin/session";

export const metadata = { title: "Your account" };

export default async function Account() {
  const staff = await requireStaff();
  return (
    <>
      <PageTitle title="Your account" intro="Your name, role and password." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card title={staff.name} intro={ROLE_NAMES[staff.role]}>
          <p className="mb-5 text-[16px] break-all text-[#4d525b]">{staff.email}</p>
          <form action={signOut}><button className={buttonPlain}><LogOut aria-hidden className="size-4" /> Sign out</button></form>
        </Card>
        <Card title="Change your password"><ChangePasswordForm /></Card>
      </div>
    </>
  );
}
