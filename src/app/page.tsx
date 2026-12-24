import Image from "next/image";
import Link from "next/link";
import { DailyVisit } from "@/components/compete/DailyVisit";
import { DailyMeter } from "@/components/compete/parts";
import { Board } from "@/components/session/Board";
import { buttonVariants } from "@/components/ui/button";
import { MISSION_IMAGES, REGION_IMAGES } from "@/lib/content/assets";
import { MISSIONS } from "@/lib/content/missions";
import { REGION_PROFILES } from "@/lib/content/regions";
import { dailySummary, missionStats } from "@/lib/db/repo";
import { MISSION_TYPES } from "@/lib/domain";
import { requireLearner } from "@/lib/learner";
import { planSession } from "@/lib/session/plan";
import { PHASE_NAMES } from "@/lib/session/rotation";

export default async function TodayPage() {
  const { db, learner } = await requireLearner();
  const [plan, stats, today] = await Promise.all([planSession(db, learner), missionStats(db, learner.id), dailySummary(db, learner.id)]);
  const region = REGION_PROFILES[learner.selectedRegion];
  return (
    <div className="space-y-14">
      <section className="grid items-start gap-8 md:grid-cols-2">
        <div className="space-y-5">
          <Image
            src={REGION_IMAGES[learner.selectedRegion]}
            alt={`Illustrated view of ${region.name}`}
            width={448}
            height={336}
            className="aspect-[4/3] w-full max-w-md rounded-md border object-cover"
          />
          <h1>Rumo a {region.name.split(" ")[0]}</h1>
          <p className="max-w-prose">Bound for {region.name}. {region.summary} {region.accent}</p>
          <p className="max-w-prose">Now: <Link href={`/learn#${plan.path.current.id}`} className="font-semibold underline">{plan.path.current.title}</Link>, level {plan.path.current.level}. {plan.path.current.canDo}</p>
          <p>You&apos;re in phase {plan.phase} of 4: {PHASE_NAMES[plan.phase].toLowerCase()}.</p>
          <Link href="/learn/lesson/loom" className="block font-semibold underline">The Loom of Language · 20-minute practice</Link>
          <div className="flex flex-wrap gap-3">
            <Link href="/session" className={buttonVariants({ size: "lg" })}>Start today&apos;s session</Link>
            <Link href="/onboarding" className={buttonVariants({ size: "lg", variant: "outline" })}>Change region or goals</Link>
          </div>
        </div>
        <Board blocks={plan.blocks} />
      </section>
      <section className="space-y-4">
        <DailyVisit />
        <DailyMeter points={today.points} streak={today.streak} />
        <Link href="/compete" className={buttonVariants({ size: "lg", variant: "outline" })}>Play a quick game</Link>
      </section>
      <section className="space-y-4">
        <h2>Missions</h2>
        <ul className="divide-y border-y">
          {MISSION_TYPES.map((type) => {
            const played = stats.find((row) => row.missionType === type);
            const cover = MISSION_IMAGES[type];
            return (
              <li key={type} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                <div className="flex items-center gap-4">
                  {cover && (
                    <Image
                      src={cover}
                      alt=""
                      width={96}
                      height={54}
                      aria-hidden
                      className="hidden h-14 w-24 shrink-0 rounded border object-cover sm:block"
                    />
                  )}
                  <div>
                    <h3><Link href={`/missions/${type}`} className="underline-offset-4 hover:underline">{MISSIONS[type].title}</Link></h3>
                    <p>{MISSIONS[type].learningGoal}</p>
                  </div>
                </div>
                <p className="text-muted-foreground">
                  {!played ? "Not played yet" : `Played ${played.plays === 1 ? "once" : `${played.plays} times`}${played.best === null ? "" : `, best ${Math.round(played.best * 100)}%`}`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
