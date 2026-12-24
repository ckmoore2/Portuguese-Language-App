import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { findAloud } from "@/lib/content/aloud";
import { OUTLINES, OUTLINES_READ_ON } from "@/lib/content/curriculum";
import { LOOM } from "@/lib/content/loom";
import { loomReviews } from "@/lib/db/repo";
import { findLesson } from "@/lib/content/lessons";
import { MISSIONS } from "@/lib/content/missions";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import { CHECKPOINTS } from "@/lib/content/extensions";
import { ADVANCED } from "@/lib/content/advanced";
import { dueLessons } from "@/lib/session/lesson-review";
import { StartingPoint } from "./StartingPoint";
import { requireLearner } from "@/lib/learner";
import type { UnitStatus } from "@/lib/session/path";
import { pathWithPlays } from "@/lib/session/plan";
import { STANDARD } from "@/lib/standards";
import { percent } from "@/components/SkillScores";

export const metadata: Metadata = { title: "Lessons" };

const STATUS: Record<UnitStatus, string> = {
  done: "Meets the standard",
  current: "You're here",
  revisit: "Come back to this",
  ahead: "Not finished yet",
  assumed: "Below your level, open if you want it",
  optional: "Optional, open if you want it",
};
const LEVELS = [
  { level: "A1", title: "A1: first steps", intro: "Everyday needs in short, set phrases." },
  { level: "A2", title: "A2: getting by", intro: "Past events, opinions and short messages." },
] as const;

export default async function LearnPage() {
  const { db, learner } = await requireLearner();
  const [{ path, study }, listening] = await Promise.all([pathWithPlays(db, learner), loomReviews(db, learner.id)]);
  const now = new Date();
  const cardsDue = listening.filter(card => card.dueAt <= now).length;
  const loomScore = study.find(row => row.itemId === LOOM.id)?.best;
  const due = dueLessons(study, new Date()).filter(id => findLesson(id)).slice(0, 3);
  const tried = new Set(study.map((row) => row.itemId));

  return (
    <div className="space-y-14">
      <section className="space-y-4">
        <h1>Lessons</h1>
        <p className="max-w-prose">Your daily session follows these units in order. You can also open anything here whenever you like. A unit is finished when each lesson and its mission reach {percent(STANDARD)}. Lessons marked extra come up in your session but don&apos;t hold a unit back. A unit marked optional stays out of your session. In Speaking you say one message three times against the clock. It isn&apos;t scored.</p>
        <Link href="/session" className={buttonVariants({ size: "lg" })}>Start today&apos;s session</Link>
        <StartingPoint />
        <Link href="/games" className="block underline">Practice on your own with card and tile games</Link>
        <a className="block underline" href="#workshops">Explore B1–C2 workshops</a>
        {due.length > 0 && <section className="space-y-2">
          <h2>Ready for review</h2>
          <p>Try these again from memory. Your oldest reviews come first.</p>
          <ul className="space-y-2">{due.map(id => <Item key={id} what="Review" href={`/learn/lesson/${id}`} title={findLesson(id)!.title} note="" />)}</ul>
        </section>}
      </section>
      <section id="loom" className="space-y-3 rounded-xl bg-kiosk p-5 text-white sm:p-8">
        <p className="font-semibold text-sun">Daily listening · About 20 minutes</p>
        <h2 className="text-white">{LOOM.title}</h2>
        <p className="max-w-prose">Hear the small words that hold a sentence together. Spot familiar endings, repeat a short passage and retell it in your own words.</p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/learn/lesson/loom" className="rounded-lg bg-sun px-4 py-3 font-semibold text-kiosk-deep hover:underline">Start Loom practice</Link>
          {cardsDue > 0 && <span>{cardsDue} listening {cardsDue === 1 ? "card" : "cards"} due</span>}
          {loomScore != null && <span>Best check · {percent(loomScore)}</span>}
        </div>
      </section>
      {LEVELS.map(({ level, title, intro }) => (
        <section key={level} className="space-y-4">
          <h2>{title}</h2>
          <p className="max-w-prose">{intro}</p>
          <ul className="divide-y border-y">
            {path.units.filter((entry) => entry.unit.level === level).map(({ unit, status, lessonsMet, missionMet }) => (
              <li key={unit.id} id={unit.id} className="grid scroll-mt-4 gap-x-8 gap-y-3 py-5 md:grid-cols-[16rem_1fr]">
                <div className="space-y-1">
                  <h3>{unit.title}</h3>
                  <p className={status === "current" ? "w-fit bg-sun px-2 font-semibold" : "text-muted-foreground"}>{STATUS[status]}</p>
                </div>
                <div className="max-w-prose space-y-3">
                  <p>{unit.canDo}</p>
                  <ul className="space-y-1.5">
                    {unit.lessons.map((id) => (
                      <Item key={id} what="Lesson" href={`/learn/lesson/${id}`} title={findLesson(id)!.title} note={lessonsMet.includes(id) ? "met" : tried.has(id) ? "try again" : unit.addedLater?.includes(id) ? "extra" : ""} />
                    ))}
                    <Item what="Story" href={`/learn/story/${unit.story}`} title={findStory(unit.story)!.titleEn} note={tried.has(unit.story) ? "read" : ""} />
                    <Item what="Writing" href={`/learn/writing/${unit.writing}`} title={findWriting(unit.writing)!.title} note={tried.has(unit.writing) ? "done" : ""} />
                    <Item what="Speaking" href={`/learn/aloud/${unit.id}`} title={findAloud(unit.id)!.title} note="" />
                    <Item what="Mission" href={`/missions/${unit.mission}`} title={MISSIONS[unit.mission].title} note={missionMet ? "met" : ""} />
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="space-y-4">
        <h2 id="workshops">B1–C2 workshops</h2>
        <p className="max-w-prose">Pick a level. Each unit includes a scored lesson, a reading with audio, a spoken challenge and a writing task. Speaking is self-directed. These units are separate from the A1–A2 daily path.</p>
        {CHECKPOINTS.map(({ level, id, title }) => {
          const best = study.find(row => row.kind === "lesson" && row.itemId === id)?.best;
          return (
            <section key={level} id={id} className="space-y-3 border-t pt-5">
              <h3>{level} · {({ B1: "Everyday decisions", B2: "Making a case", C1: "Evidence and inference", C2: "Tone and implication" })[level]}</h3>
              <div className="grid gap-4 lg:grid-cols-2">
                {ADVANCED.filter(unit => unit.lesson.level === level).map(({ lesson, story, writing, speak }) => {
                  const score = study.find(row => row.kind === "lesson" && row.itemId === lesson.id)?.best;
                  const passed = score != null && score >= STANDARD;
                  const read = tried.has(story.id);
                  const written = tried.has(writing.id);
                  return (
                    <article key={lesson.id} id={lesson.id} className="min-w-0 space-y-3 rounded-lg border bg-card p-5">
                      <p className="font-semibold">{[passed, read, written].filter(Boolean).length} of 3 tracked goals</p>
                      <ul className="space-y-2">
                        <Item what="Lesson" href={`/learn/lesson/${lesson.id}`} title={lesson.title} note={passed ? "met" : score != null ? "try again" : ""} />
                        <Item what="Read" href={`/learn/story/${story.id}`} title={story.titleEn} note={read ? "read" : ""} />
                        <Item what="Write" href={`/learn/writing/${writing.id}`} title={writing.title} note={written ? "done" : ""} />
                      </ul>
                      <p><strong>Speak aloud. </strong>{speak}</p>
                    </article>
                  );
                })}
              </div>
              <p><Link className="font-semibold underline" href={`/learn/lesson/${id}`}>{title}</Link>
                {best != null && ` · Best ${percent(best)} · ${best >= STANDARD ? "met" : "try again"}`}</p>
            </section>
          );
        })}
      </section>
      <section className="space-y-4">
        <h2>Where the order comes from</h2>
        <p className="max-w-prose">
          We wrote every lesson, story and exercise ourselves. To see which topics and grammar an A1 and A2 learner needs, we compared ours with public outlines, read on {OUTLINES_READ_ON}. Their owners haven&apos;t reviewed or approved this app, and finishing these units is not a certificate.
        </p>
        <ul className="max-w-prose list-disc space-y-1 pl-5">
          {OUTLINES.map((outline) => <li key={outline.url}><a className="underline" href={outline.url} target="_blank" rel="noreferrer">{outline.label}</a> ({outline.by})</li>)}
        </ul>
      </section>
    </div>
  );
}

function Item({ what, href, title, note }: { what: string; href: string; title: string; note: string }) {
  return (
    <li className="flex flex-wrap gap-x-3">
      <span className="w-18 text-muted-foreground">{what}</span>
      <span className="min-w-0 flex-1"><Link href={href} className="underline">{title}</Link>{note && <span className="text-muted-foreground">, {note}</span>}</span>
    </li>
  );
}
