import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findAloud } from "@/lib/content/aloud";
import { requireLearner } from "@/lib/learner";
import { AloudPlayer } from "./AloudPlayer";

type Props = PageProps<"/learn/aloud/[unit]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findAloud((await params).unit)?.title ?? "Lessons" };
}

export default async function AloudPage({ params }: Props) {
  await requireLearner();
  const { unit } = await params;
  const task = findAloud(unit);
  if (!task) notFound();
  return (
    <>
      <h1 className="sr-only">Say it three times: {task.title}</h1>
      <AloudPlayer key={unit} unitId={unit} />
    </>
  );
}
