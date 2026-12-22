import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LocalModeNotice } from "@/components/site/LocalModeNotice";
import { buttonVariants } from "@/components/ui/button";
import { getUserId } from "@/lib/auth";
import { isLocalMode } from "@/lib/config";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const local = isLocalMode();
  if (!local && (await getUserId())) redirect("/");
  const { error, deleted } = await searchParams;
  return (
    <section className="mx-auto max-w-md space-y-6">
      <h1>Log in</h1>
      {local && <LocalModeNotice />}
      {error && <p role="alert" className="text-brick">That link has expired or was already used. Log in with your password, or send a new link.</p>}
      {deleted && <p role="status">Your account and learning data are deleted.</p>}
      <LoginForm />
      <div className="space-y-3 border-t pt-6">
        <h2>New here?</h2>
        <Link href="/signup" className={buttonVariants({ variant: "outline", size: "lg" })}>Sign up</Link>
      </div>
    </section>
  );
}
