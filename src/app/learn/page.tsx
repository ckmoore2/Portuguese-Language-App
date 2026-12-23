import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { findAloud } from "@/lib/content/aloud";
import { OUTLINES, OUTLINES_READ_ON } from "@/lib/content/curriculum";
import { findLesson } from "@/lib/content/lessons";
import { MISSIONS } from "@/lib/content/missions";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import { studyRecords } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";
import type { UnitStatus } from "@/lib/session/path";
import { loadPath } from "@/lib/session/plan";
import { STANDARD } from "@/lib/standards";
import { percent } from "@/components/SkillScores";

export const metadata: Metadata = { title: "Lessons" };

const STATUS: Record<UnitStatus, string> = {
  done: "Meets the standard",
  current: "You're here",
  revisit: "Come back to this",
  ahead: "Not finished yet",
  assumed: "Below your level, open if you want it",
};
const LEVELS = [
  { level: "A1", title: "A1: first steps", intro: "Everyday needs in short, set phrases." },
  { level: "A2", title: "A2: getting by", intro: "Past events, opinions and short messages." },
] as const;

export default async function LearnPage() {
  const { db, learner } = await requireLearner();
  const [path, study] = await Promise.all([loadPath(db, learner), studyRecords(db, learner.id)]);
  const tried = new Set(study.map((row) => row.itemId));

  return (
    <div className="space-y-14">
      <section className="space-y-4">
        <h1>Lessons</h1>
        <p className="max-w-prose">Your daily session follows these units in order. You can also open anything here whenever you like. A unit is finished when each lesson and its mission reach {percent(STANDARD)}. Lessons marked extra come up in your session but don&apos;t hold a unit back. In Speaking you say one message three times against the clock. It isn&apos;t scored.</p>
        <Link href="/session" className={buttonVariants({ size: "lg" })}>Start today&apos;s session</Link>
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
