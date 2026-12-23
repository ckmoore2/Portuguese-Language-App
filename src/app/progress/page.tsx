import type { Metadata } from "next";
import Link from "next/link";
import { percent } from "@/components/SkillScores";
import { buttonVariants } from "@/components/ui/button";
import { FREE_RESOURCES, RESOURCES_CHECKED_ON } from "@/lib/content/free-resources";
import { itemsForRegion, MISSIONS } from "@/lib/content/missions";
import { CIPLE_URL, EXAM_PARTS, RESIDENCE_STEPS, RULES_CHECKED_ON, WEEKLY_PLAN } from "@/lib/content/residence";
import { keptItemIds, recentPlays } from "@/lib/db/repo";
import { MISSION_TYPES } from "@/lib/domain";
import { requireLearner } from "@/lib/learner";
import { CIPLE, EVIDENCE, FAMILIARITY_LABELS, judgeProgress, KEPT_INTERVAL_DAYS, nextSteps, SKILL_LABELS, SKILLS, STANDARD } from "@/lib/standards";

export const metadata: Metadata = { title: "Your progress" };

export default async function ProgressPage() {
  const { db, learner } = await requireLearner();
  const [plays, keptIds] = await Promise.all([recentPlays(db, learner.id), keptItemIds(db, learner.id, KEPT_INTERVAL_DAYS)]);
  const items = MISSION_TYPES.flatMap((type) => itemsForRegion(MISSIONS[type], learner.selectedRegion));
  const kept = new Set(keptIds);
  const progress = judgeProgress(plays, { kept: items.filter((item) => kept.has(item.id)).length, total: items.length });

  return (
    <div className="space-y-14">
      <section className="space-y-5">
        <h1>Your progress</h1>
        <p className="max-w-prose">Levels come from your last {EVIDENCE.latest} graded rounds in each skill. This is practice evidence, not an exam result.</p>
        <dl className="max-w-2xl divide-y border-y">
          {SKILLS.map((skill) => {
            const { score, graded, days, level } = progress.skills[skill];
            return (
              <div key={skill} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
                <dt className="font-semibold">{SKILL_LABELS[skill]}</dt>
                <dd>
                  <strong>{FAMILIARITY_LABELS[level]}</strong>
                  {score !== null && <span className="text-muted-foreground">, {percent(score)} over {graded} {graded === 1 ? "round" : "rounds"} on {days} {days === 1 ? "day" : "days"}</span>}
                </dd>
              </div>
            );
          })}
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
            <dt className="font-semibold">Words that stuck</dt>
            <dd><strong>{progress.words.kept} of {progress.words.total}</strong></dd>
          </div>
        </dl>
        <h2>What to do next</h2>
        <ul className="max-w-prose list-disc space-y-2 pl-5">{nextSteps(progress).map((step) => <li key={step}>{step}</li>)}</ul>
        <Link href="/session" className={buttonVariants({ size: "lg" })}>Start today&apos;s session</Link>
      </section>

      <section className="space-y-4">
        <h2>What counts as good enough</h2>
        <ul className="max-w-prose list-disc space-y-2 pl-5">
          <li><strong>A mission:</strong> {percent(STANDARD)} in speaking, listening and reading, each on its own. A strong skill can&apos;t hide a weak one.</li>
          <li><strong>A session:</strong> the same in its games, plus {percent(STANDARD)} of words typed from memory, both today&apos;s and older ones.</li>
          <li><strong>A skill:</strong> {percent(STANDARD)} over at least {EVIDENCE.rounds} graded rounds on {EVIDENCE.days} different days.</li>
          <li><strong>A word:</strong> said or typed correctly on at least three later days, with longer gaps each time.</li>
        </ul>
        <p className="max-w-prose">Why {percent(STANDARD)}? The A2 exam starts passing people at {percent(CIPLE.pass)}. Our rounds let you pick from a short list, so lucky guesses lift the score. The higher bar takes that out and leaves some room. It&apos;s our choice, not an official conversion.</p>
      </section>

      <section className="space-y-4">
        <h2>What Portugal asks for</h2>
        <p className="max-w-prose">Sources read on {RULES_CHECKED_ON}. Rules change often, so check with AIMA or an immigration lawyer before you apply. We don&apos;t ask which one fits you, and we don&apos;t save it.</p>
        <ul className="divide-y border-y">
          {RESIDENCE_STEPS.map((step) => (
            <li key={step.id} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[16rem_1fr]">
              <h3>{step.title}</h3>
              <div className="max-w-prose space-y-1">
                <p className="font-semibold">{step.needs}</p>
                <p>{step.detail}</p>
                <p className="flex flex-wrap gap-x-4 text-sm">
                  {step.sources.map((source) => <a key={source.url} className="underline" href={source.url} target="_blank" rel="noreferrer">{source.label}</a>)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2>The A2 exam, and what this app covers</h2>
        <p className="max-w-prose">
          <a className="underline" href={CIPLE_URL} target="_blank" rel="noreferrer">CIPLE</a> is the University of Lisbon&apos;s A2 exam. {percent(CIPLE.pass)} overall is the lowest passing grade. This app teaches {items.length} words and phrases for everyday errands. A2 takes many more, so use a course or a teacher as well.
        </p>
        <dl className="divide-y border-y">
          {EXAM_PARTS.map((row) => (
            <div key={row.part} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[16rem_1fr]">
              <dt className="font-semibold">{row.part}, {percent(row.weight)}</dt>
              <dd className="max-w-prose">
                <p><strong>Practice here:</strong> {row.inApp}</p>
                <p><strong>Practice elsewhere:</strong> {row.gap}</p>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="free" className="space-y-4">
        <h2>Free ways to learn</h2>
        <p className="max-w-prose">These all teach the Portuguese of Portugal. We don&apos;t run them and aren&apos;t paid to list them. Checked on {RESOURCES_CHECKED_ON}; free plans can change.</p>
        <ul className="divide-y border-y">
          {FREE_RESOURCES.map((resource) => (
            <li key={resource.id} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[16rem_1fr]">
              <h3>{resource.title}</h3>
              <div className="max-w-prose space-y-1">
                <p className="font-semibold">{resource.goodFor}</p>
                <p>{resource.notice && <strong>{resource.notice} </strong>}{resource.detail}</p>
                <p className="text-sm"><a className="underline" href={resource.link.url} target="_blank" rel="noreferrer">{resource.link.label}</a></p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2>A week that works</h2>
        <ul className="divide-y border-y">
          {WEEKLY_PLAN.map((habit) => (
            <li key={habit.title} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[16rem_1fr]">
              <h3>{habit.title}</h3>
              <div className="max-w-prose space-y-1">
                <p>{habit.what}</p>
                <p className="text-muted-foreground">{habit.why} <a className="underline" href={habit.source.url} target="_blank" rel="noreferrer">{habit.source.label}</a></p>
              </div>
            </li>
          ))}
        </ul>
        <p className="max-w-prose">Missed a few days? Pick up where you left off. Your results are saved, and due words will be waiting.</p>
      </section>
    </div>
  );
}
