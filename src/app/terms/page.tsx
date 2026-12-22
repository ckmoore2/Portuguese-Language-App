import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { OwnerBlock } from "@/components/site/OwnerBlock";
import { APP_NAME, COMPANY_NAME } from "@/lib/brand";
import { LEGAL_UPDATED } from "@/lib/content/legal";

export const metadata: Metadata = { title: "Terms" };

export default async function TermsPage() {
  await connection();
  return (
    <article className="space-y-8 [&_p]:max-w-prose [&_section]:space-y-3">
      <header className="space-y-3"><h1>Terms</h1><p>Updated {LEGAL_UPDATED}. These cover your use of {APP_NAME}, made by {COMPANY_NAME}.</p></header>
      <section><h2>Who we are</h2><OwnerBlock /></section>
      <section><h2>Your account</h2><p>You need to be 18 or older. Keep your password private, and tell us if someone else gets into your account. You can delete your account at any time in <Link href="/settings" className="underline">settings</Link>.</p></section>
      <section><h2>What the app is, and isn&apos;t</h2><p>It&apos;s a study aid. It isn&apos;t a language certificate, a certified translation, or legal, medical or immigration advice. Finishing it doesn&apos;t mean you&apos;ll pass Portugal&apos;s A2 exam.</p><p>The tutor and translator use AI and can be wrong. Check anything important with a person or an official source.</p></section>
      <section><h2>Using it fairly</h2><p>Don&apos;t break the law with it, try to get into other people&apos;s accounts, overload it, or copy it in bulk. We may limit or close an account that does. We&apos;ll tell you why unless the law stops us.</p></section>
      <section><h2>Games and coins</h2><p>Coins are part of the game. They have no money value, and you can&apos;t buy, sell, trade or cash them out, or swap them for prizes. We may reset scores or coins if something breaks or someone cheats.</p><p>In a study pod, keep story lines friendly and leave out other people&apos;s private details.</p></section>
      <section><h2>Your words</h2><p>What you write stays yours. You let us process it only to run the app for you, as the <Link href="/privacy" className="underline">privacy notice</Link> describes.</p></section>
      <section><h2>Price</h2><p>The app is free. If that changes, you&apos;ll see the price and agree to it before you pay anything.</p></section>
      <section><h2>Changes and problems</h2><p>We may change or stop the app. If a change to these terms matters to you, we&apos;ll tell you before it applies. We&apos;re responsible for problems we cause as far as the law says. Nothing here takes away the rights that consumer law gives you where you live.</p></section>
    </article>
  );
}
