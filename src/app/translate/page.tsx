import type { Metadata } from "next";
import { isAiConfigured } from "@/lib/ai/provider";
import { requireLearner } from "@/lib/learner";
import { Translator } from "./Translator";

export const metadata: Metadata = { title: "Translate" };

export default async function TranslatePage() {
  await requireLearner();
  return (
    <div className="space-y-8">
      <header className="max-w-prose space-y-3">
        <h1>Translate</h1>
        <p>An AI translates between English and the Portuguese of Portugal. We don&apos;t save what you type, but the AI company receives it, so leave out ID and bank numbers.</p>
        <p>Portuguese offices may ask for a certified translation. This isn&apos;t one.</p>
      </header>
      {isAiConfigured() ? <Translator /> : (
        <p className="max-w-prose border-l-4 border-sun bg-card px-4 py-3">The translator needs an AI key. Add <code>ANTHROPIC_API_KEY</code> to <code>.env.local</code> and restart the server.</p>
      )}
    </div>
  );
}
