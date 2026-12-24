import type { Metadata } from "next";
import Link from "next/link";
import { CheckIn, LeavePod, PodForms, StoryForm } from "@/components/compete/forms";
import { Leaderboard } from "@/components/compete/parts";
import { isAiConfigured } from "@/lib/ai/provider";
import { isSpeechScored } from "@/lib/audio/stt";
import { DAILY_GOAL, dayIn, weekOf } from "@/lib/compete/rules";
import { promptFor } from "@/lib/compete/shadow";
import { dailySummary, effortBoard, getPlayer, getPod, getStory, POD_LIMIT, STORY_LENGTH, STORY_LIVES } from "@/lib/db/repo";
import { ownerDetails } from "@/lib/config";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Study pod" };

export default async function PodPage() {
  const { db, learner } = await requireLearner();
  const owner = ownerDetails();
  const intro = <p className="max-w-prose">A pod is a small private group, up to {POD_LIMIT} people. The shared streak grows on days when everyone earns {DAILY_GOAL} points. Four or more works best.</p>;
  if (!(await getPlayer(db, learner.id))) return <section className="space-y-4"><h1>Study pod</h1>{intro}<p><Link className="underline" href="/compete">Join the games first</Link>, so your friends have a name to see.</p></section>;
  const pod = await getPod(db, learner.id);
  if (!pod) return <section className="space-y-6"><h1>Study pod</h1>{intro}<PodForms speech={isSpeechScored()} /></section>;

  const week = weekOf(dayIn("UTC", new Date()));
  const [today, rows, story] = await Promise.all([dailySummary(db, learner.id), effortBoard(db, learner.id, week, pod.id), getStory(db, learner.id, pod.id)]);
  const prompt = promptFor(today.today);
  return (
    <div className="space-y-14">
      <section className="space-y-5">
        <h1>Study pod</h1>
        <p className="font-board text-3xl">{pod.streak} {pod.streak === 1 ? "day" : "days"} in a row together</p>
        {pod.members.length < 2 && <p className="max-w-prose">The streak starts once a second person joins.</p>}
        <p>Pod code: <strong className="font-board text-2xl tracking-widest">{pod.code}</strong>. Only share it with people you know.</p>
        <ul className="max-w-2xl divide-y border-y">
          {pod.members.map((member) => (
            <li key={member.name} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
              <strong><span lang="pt-PT">{member.name}</span>{member.isMe && " (you)"}</strong>
              <span>{member.done ? "Done for today" : `${member.points} of ${DAILY_GOAL} points`}{pod.needsVoice && (member.spokeUp ? ", checked in" : ", no voice check-in yet")}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-4">
        <h2>Voice check-in</h2>
        <p className="max-w-prose">Today&apos;s question: <strong lang="pt-PT">{prompt.pt}</strong> ({prompt.en})</p>
        <p className="max-w-prose">Answer out loud in Portuguese, in up to 15 seconds. Your pod sees that you checked in, not what you said. We don&apos;t keep the recording.</p>
        {today.spokeUp ? <p>You&apos;ve checked in today.</p> : isSpeechScored() ? <CheckIn /> : <p>Check-ins need a speech service, which isn&apos;t set up yet.</p>}
      </section>
      <section className="space-y-4">
        <h2>Story relay</h2>
        <p className="max-w-prose">Take turns adding one line. An AI checks each one. A mistake costs the pod one of its {STORY_LIVES} lives, and {STORY_LENGTH} good lines finish the story. Everyone in the pod can read it, so leave out private details.</p>
        <p><strong>{story.over ? (story.lives === 0 ? "Out of lives. A new story starts with the next line." : "Finished. A new story starts with the next line.") : `${story.lives} ${story.lives === 1 ? "life" : "lives"} left, line ${story.lines.length + 1} of ${STORY_LENGTH}`}</strong></p>
        {story.lines.length > 0 && <ol className="max-w-prose space-y-2 border-l-4 border-tile bg-card px-4 py-3">{story.lines.map((line) => <li key={line.id}><span lang="pt-PT">{line.text}</span> <span className="text-sm text-muted-foreground">{line.name}</span></li>)}</ol>}
        {owner && story.lines.length > 0 && (
          <details className="max-w-prose rounded-lg border p-3">
            <summary className="cursor-pointer font-semibold">Report a story line</summary>
            <p>Choose a line to open an email draft. Describe your concern without adding private details. Your email address will be visible to the support team if you send it.</p>
            <ul className="space-y-2">
              {story.lines.map((line, index) => (
                <li key={line.id}><a className="underline" href={`mailto:${encodeURIComponent(owner.email).replace("%40", "@")}?subject=${encodeURIComponent("Story report " + line.id)}`}>Report line {index + 1} by {line.name}</a></li>
              ))}
            </ul>
          </details>
        )}
        {!isAiConfigured() ? <p>The relay needs an AI key to check lines, and none is set up yet.</p> : story.over || story.myTurn ? <StoryForm key={story.story} fresh={story.over} /> : <p>Someone else goes next.</p>}
      </section>
      <section className="space-y-4"><h2>This week in the pod</h2><Leaderboard rows={rows} unit="points" empty="No points yet this week." /></section>
      <LeavePod />
    </div>
  );
}
