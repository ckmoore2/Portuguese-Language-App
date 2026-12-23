import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { isAiConfigured } from "@/lib/ai/provider";
import { findLesson } from "@/lib/content/lessons";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import { STUDY_KINDS } from "@/lib/domain";
import { requireLearner } from "@/lib/learner";
import { LOOM, loomDeck } from "@/lib/content/loom";
import { loomReviews } from "@/lib/db/repo";
import { LoomPlayer } from "@/components/study/LoomPlayer";
import { StudyPlayer } from "./StudyPlayer";

const paramsSchema = z.object({ kind: z.enum(STUDY_KINDS), id: z.string() });

async function read(params: PageProps<"/learn/[kind]/[id]">["params"]) {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return null;
  const { kind, id } = parsed.data;
  const found = kind === "lesson" ? findLesson(id) : kind === "story" ? findStory(id) : findWriting(id);
  return found ? { kind, id, title: found.title } : null;
}

export async function generateMetadata({ params }: PageProps<"/learn/[kind]/[id]">): Promise<Metadata> {
  return { title: (await read(params))?.title ?? "Lessons" };
}

export default async function StudyPage({ params }: PageProps<"/learn/[kind]/[id]">) {
  const { db, learner } = await requireLearner();
  const found = await read(params);
  if (!found) notFound();
  if (found.kind === "lesson" && found.id === LOOM.id) {
    const deck = loomDeck(await loomReviews(db, learner.id), new Date());
    return <LoomPlayer cards={deck} />;
  }
  return (
    <>
      <h1 className="sr-only">{found.title}</h1>
      <StudyPlayer key={found.id} kind={found.kind} id={found.id} tutorAvailable={isAiConfigured()} />
    </>
  );
}
