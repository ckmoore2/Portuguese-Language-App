"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LessonView, StoryView } from "@/components/session/blocks";
import { WritingView } from "@/components/study/WritingView";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { CHECKPOINTS } from "@/lib/content/extensions";
import { ADVANCED } from "@/lib/content/advanced";
import { findLesson } from "@/lib/content/lessons";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import type { StudyKind } from "@/lib/domain";

/** One lesson, story or writing task on its own, outside a session. */
export function StudyPlayer({ kind, id, tutorAvailable }: { kind: StudyKind; id: string; tutorAvailable: boolean }) {
  const router = useRouter();
  useEffect(() => stopSpeaking, []);
  const unit = ADVANCED.find(({ lesson, story, writing }) => [lesson.id, story.id, writing.id].includes(id));
  const anchor = unit?.lesson.id ?? CHECKPOINTS.find(check => check.id === id)?.id;
  const done = () => router.push(anchor ? `/learn#${anchor}` : "/learn");
  if (kind === "lesson") return <LessonView lesson={findLesson(id)!} seed={1} onDone={done} />;
  if (kind === "story") return <StoryView story={findStory(id)!} onDone={done} />;
  return <WritingView task={findWriting(id)!} tutorAvailable={tutorAvailable} onDone={done} />;
}
