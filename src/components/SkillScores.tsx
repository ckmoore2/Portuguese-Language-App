import { SKILL_LABELS, SKILLS, STANDARD, type SkillScores, type Verdict } from "@/lib/standards";
import { cn } from "@/lib/utils";

export const percent = (score: number) => `${Math.round(score * 100)}%`;

const VERDICTS: Record<Verdict, (what: string) => string> = {
  met: (what) => `You met the ${what} standard in every skill.`,
  partial: (what) => `You met the ${what} standard in everything that was measured.`,
  not_yet: (what) => `Not at the ${what} standard yet. The lowest score below shows where to work.`,
  unmeasured: (what) => `Nothing was graded, so there's no ${what} result.`,
};

export function VerdictLine({ what, verdict }: { what: "mission" | "session"; verdict: Verdict }) {
  return <p className="max-w-prose font-semibold">{VERDICTS[verdict](what)}</p>;
}

export function ScoreRow({ label, score, empty }: { label: string; score: number | null; empty: string }) {
  const met = score !== null && score >= STANDARD;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 py-2">
      <dt className="font-semibold">{label}</dt>
      <dd className={cn(score === null ? "text-muted-foreground" : !met && "text-brick")}>
        {score === null ? empty : `${percent(score)}, ${met ? "meets the standard" : "below the standard"}`}
      </dd>
    </div>
  );
}

export function SkillScoreList({ skills, children }: { skills: SkillScores; children?: React.ReactNode }) {
  return (
    <div className="max-w-xl space-y-2">
      <dl className="divide-y border-y">
        {SKILLS.map((skill) => <ScoreRow key={skill} label={SKILL_LABELS[skill]} score={skills[skill].score} empty="Not measured this time" />)}
        {children}
      </dl>
      <p className="text-sm text-muted-foreground">The standard is {percent(STANDARD)}. A second try earns half credit.</p>
    </div>
  );
}
