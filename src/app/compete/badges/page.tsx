import type { Metadata } from "next";
import Image from "next/image";
import { badgeStampFor } from "@/lib/content/assets";
import { badgeProgress } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Badges" };

export default async function BadgesPage() {
  const { db, learner } = await requireLearner();
  const badges = await badgeProgress(db, learner.id);
  return (
    <section className="space-y-6">
      <h1>Badges</h1>
      <p>{badges.filter((badge) => badge.earnedAt).length} of {badges.length} earned. Only you can see these.</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <li key={badge.id} className={badge.earnedAt ? "flex items-center gap-4 bg-kiosk px-4 py-3 text-white" : "flex items-center gap-4 border-2 border-dashed border-input px-4 py-3"}>
            <Image
              src={badgeStampFor(badge.id)}
              alt=""
              width={64}
              height={64}
              aria-hidden
              className={`size-16 shrink-0 rounded-full object-cover ${badge.earnedAt ? "" : "opacity-35 grayscale"}`}
            />
            <div className="min-w-0">
              <h2 className="text-2xl">{badge.title}</h2>
              <p>{badge.how}</p>
              <p className="text-sm">{badge.earnedAt ? `Earned ${badge.earnedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : `${badge.at} of ${badge.need}`}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
