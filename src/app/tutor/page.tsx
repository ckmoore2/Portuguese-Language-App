import type { Metadata } from "next";
import { isAiConfigured } from "@/lib/ai/provider";
import { requireLearner } from "@/lib/learner";
import { OpenTutor } from "./OpenTutor";

export const metadata: Metadata = { title: "Tutor" };

export default async function TutorPage() {
  const { learner } = await requireLearner();
  if (!isAiConfigured()) {
    return (
      <section className="space-y-4">
        <h1>Tutor</h1>
        <p className="max-w-prose">The tutor needs an AI key. Add <code>ANTHROPIC_API_KEY</code> to <code>.env.local</code> and restart the server. Lessons, stories and missions work without it.</p>
      </section>
    );
  }
  return <OpenTutor region={learner.selectedRegion} />;
}
