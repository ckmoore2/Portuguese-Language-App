import type { Metadata } from "next";
import Link from "next/link";
import { eraseMyData, forgetFact } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { findLesson } from "@/lib/content/lessons";
import { findItem } from "@/lib/content/missions";
import { listContext, recentFriction } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Your notes" };

export default async function NotesPage() {
  const { db, learner } = await requireLearner();
  const [facts, friction] = await Promise.all([listContext(db, learner.id), recentFriction(db, learner.id)]);
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h1>Your notes</h1>
        <p className="max-w-prose">This is everything the tutor remembers about you. Remove anything you don&apos;t want it to use. Voice recordings are never saved.</p>
        {facts.length === 0 ? <p>Nothing yet. Talk with the tutor and it will note your goals here.</p> : (
          <ul className="divide-y border-y">
            {facts.map((fact) => (
              <li key={fact.id} className="flex items-center justify-between gap-4 py-3">
                <span>{fact.factText}</span>
                <form action={forgetFact}><input type="hidden" name="id" value={fact.id} /><Button type="submit" variant="outline" aria-label={`Remove: ${fact.factText}`}>Remove</Button></form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-4">
        <h2>What&apos;s been tricky</h2>
        {friction.length === 0 ? <p>Nothing in the last 30 days.</p> : (
          <ul className="space-y-1">
            {friction.map(({ tag, count }) => {
              const item = findItem(tag);
              return <li key={tag}><strong lang={item ? "pt-PT" : undefined}>{item?.phrase ?? findLesson(tag)?.title ?? tag.replaceAll("_", " ")}</strong>, {count === 1 ? "once" : `${count} times`}</li>;
            })}
          </ul>
        )}
      </section>
      <section className="space-y-4">
        <h2>Your data</h2>
        <details className="max-w-prose">
          <summary className="cursor-pointer underline">Erase all my learning data</summary>
          <p className="my-3">This deletes your goals, notes, lesson and game results, and reviews. It can&apos;t be undone.</p>
          <form action={eraseMyData}><Button type="submit" variant="destructive">Erase everything</Button></form>
        </details>
        <p>To download your data or change what the tutor keeps, go to <Link href="/settings" className="underline">settings</Link>.</p>
      </section>
    </div>
  );
}
