import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getUserId()) redirect("/");
  return (
    <section className="max-w-md space-y-5">
      <h1>Sign in</h1>
      {(await searchParams).error && <p role="alert" className="text-brick">That link has expired or was already used. Send a new one.</p>}
      <LoginForm />
    </section>
  );
}
