import Link from "next/link";
import { Card, PageTitle, buttonRed } from "@/components/admin/ui";
import { requireStaff } from "@/lib/admin/session";

export const metadata = { title: "Help" };

const steps = "list-decimal space-y-2 pl-5 text-[16px] leading-relaxed text-[#2c3036] marker:font-semibold marker:text-[#b50d20]";
const link = "font-semibold text-[#a30c1d] underline underline-offset-2";

export default async function Help() {
  const staff = await requireStaff();
  // The address of whoever looks after the website. Until it is set, the page doesn't make one up.
  const email = process.env.ADMIN_HELP_EMAIL;
  return (
    <>
      <PageTitle title="Help" intro="How to share news, and who to ask." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card title="Share a news article">
          <ol className={steps}>
            <li>Open <Link href="/admin/new/articles" className={link}>Add News Article</Link>, write the title and text, and save the draft.</li>
            <li>On the saved article, choose “Add from the library” to give it a main photo.</li>
            <li>{staff.isApprover ? "Press “Approve and publish” when it is ready." : "Press “Send for review” when it is ready. An approver then publishes it."}</li>
          </ol>
        </Card>
        <Card title="Upload photos">
          <ol className={steps}>
            <li>Open <Link href="/admin/media" className={link}>Media</Link> and drop your photos in, or choose them from your device.</li>
            <li>Open each photo and describe what it shows, and say who owns it.</li>
            <li>If people can be recognised, their consent must be recorded before the photo can be published.</li>
          </ol>
        </Card>
        <Card title="Contact the DMT Web Admin">
          <p className="text-[16px] text-[#2c3036]">
            {email ? "For a forgotten password, a new login, or anything on the website besides news and photos." : "Ask the person who gave you your login. They can help with passwords, new logins, and anything on the website besides news and photos."}
          </p>
          {email && <a href={`mailto:${email}`} className={`${buttonRed} mt-4`}>{email}</a>}
        </Card>
      </div>
    </>
  );
}
