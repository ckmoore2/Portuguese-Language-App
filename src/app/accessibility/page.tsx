import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { OwnerBlock } from "@/components/site/OwnerBlock";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Accessibility" };

export default async function AccessibilityPage() {
  await connection();
  return (
    <article className="space-y-8 [&_p]:max-w-prose [&_section]:space-y-3 [&_ul]:max-w-prose [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
      <header className="space-y-3"><h1>Accessibility</h1><p>We want everyone to be able to use {APP_NAME}. We&apos;re aiming for the WCAG 2.2 AA guidelines. Nobody outside the team has tested the app against them yet.</p></header>
      <section>
        <h2>What helps now</h2>
        <ul>
          <li>Larger text and no animations, in <Link href="/settings" className="underline">settings</Link></li>
          <li>Every control works with a keyboard</li>
          <li>Speaking rounds can be skipped, and skipping never counts against you</li>
        </ul>
      </section>
      <section><h2>Known gaps</h2><ul><li>Listening rounds have no version for deaf learners</li><li>We haven&apos;t tested with screen reader users</li></ul></section>
      <section><h2>Tell us about a problem</h2><OwnerBlock /></section>
    </article>
  );
}
