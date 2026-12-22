import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logOut, logOutEverywhere } from "@/app/auth-actions";
import { PasswordForm } from "@/components/site/PasswordForm";
import { Button, buttonVariants } from "@/components/ui/button";
import { canDeleteAccounts } from "@/lib/account";
import { getAccount } from "@/lib/auth";
import { isLocalMode } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { getLearner } from "@/lib/db/repo";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { DisplayForm } from "./DisplayForm";
import { NotesToggle } from "./NotesToggle";

export const metadata: Metadata = { title: "Settings" };

/** Works before setup is finished too, so anyone with a login can leave. */
export default async function SettingsPage() {
  const account = await getAccount();
  if (!account) redirect("/welcome");
  const learner = await getLearner(await getDb(), account.id);
  return (
    <div className="space-y-12">
      <h1>Settings</h1>
      <section className="space-y-4">
        <h2>Display</h2>
        <DisplayForm />
      </section>
      {learner && (
        <section className="space-y-4">
          <h2>Tutor memory</h2>
          <NotesToggle on={learner.saveTutorNotes} />
          <p><Link href="/notes" className="underline">See or remove your notes</Link></p>
        </section>
      )}
      <section className="space-y-4">
        <h2>Your data</h2>
        <p className="max-w-prose">Download everything the app stores about you as a JSON file, which other programs can read.</p>
        <a href="/api/account/export" download className={buttonVariants({ variant: "outline" })}>Download my data</a>
      </section>
      <section className="space-y-6">
        <h2>Account</h2>
        {isLocalMode() ? <p>Local mode has no account. Password, log out and account deletion appear once Supabase is connected.</p> : (
          <>
            <p>Logged in as {account.email}.</p>
            <div className="flex flex-wrap gap-3">
              <form action={logOut}><Button type="submit" variant="outline">Log out</Button></form>
              <form action={logOutEverywhere}><Button type="submit" variant="outline">Log out on every device</Button></form>
            </div>
            <details>
              <summary className="cursor-pointer underline">Change password</summary>
              <div className="mt-3"><PasswordForm askCurrent /></div>
              <p className="max-w-prose">If you&apos;ve only used email links, <Link href="/forgot-password" className="underline">set a password by email</Link>.</p>
            </details>
            <details>
              <summary className="cursor-pointer underline">Delete my account</summary>
              {canDeleteAccounts() ? <DeleteAccountForm /> : <p className="mt-3 max-w-prose">Deletion isn&apos;t set up on this server yet. Email the address in the <Link href="/privacy" className="underline">privacy notice</Link> and ask for your account to be deleted.</p>}
            </details>
          </>
        )}
      </section>
    </div>
  );
}
