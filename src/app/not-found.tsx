import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="space-y-5">
      <h1>That page isn&apos;t here</h1>
      <p className="max-w-prose">The link may be old or mistyped. Your progress is safe.</p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>Back to today</Link>
    </section>
  );
}
