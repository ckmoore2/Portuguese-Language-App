import type { Metadata } from "next";
import { PledgeForm } from "@/components/compete/forms";
import { DAILY_GOAL } from "@/lib/compete/rules";
import { dailySummary, myPledge, settlePledges } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Coin goals" };

const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export default async function GoalsPage() {
  const { db, learner } = await requireLearner();
  await settlePledges(db);
  const [{ coins }, goal] = await Promise.all([dailySummary(db, learner.id), myPledge(db, learner.id)]);
  return (
    <section className="space-y-6">
      <h1>Coin goals</h1>
      <p className="font-board text-3xl">{coins} coins</p>
      <p className="max-w-prose">Set coins aside and promise to earn {DAILY_GOAL} points every day for 7 or 30 days. Everyone who starts the same length on the same day shares one pot. Keep your promise and you get your coins back, plus a share of what others missed.</p>
      <p className="max-w-prose border-l-4 border-sun bg-card px-4 py-3">Coins are for play only. You can&apos;t buy them, sell them, trade them or turn them into money or prizes. You earn 5 for meeting a daily goal and 20 for a badge.</p>
      {goal && !goal.settled && (
        <div className="max-w-prose space-y-1 border-y py-4">
          <h2>Your {goal.days}-day goal</h2>
          <p><strong>{goal.daysMet} of {goal.days} days met.</strong> It starts {longDate(goal.startDay)}. You set aside {goal.stake} coins.</p>
          <p>{goal.people === 1 ? "You're the only one in this pot so far." : `${goal.people} people share a pot of ${goal.pot} coins.`} Results come in about a day after the last day, once it has ended in every time zone.</p>
        </div>
      )}
      {goal?.settled && <p role="status">Your last goal: {goal.kept ? `you kept it and got ${goal.payout} coins.` : `you met ${goal.daysMet} of ${goal.days} days, so the ${goal.stake} coins went to the pot. You can start again any time.`}</p>}
      {(!goal || goal.settled) && <PledgeForm coins={coins} />}
    </section>
  );
}
