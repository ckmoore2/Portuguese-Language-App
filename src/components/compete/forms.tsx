"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import {
  changeListed, joinGames, joinPodWithCode, joinWithCode, leaveGames, quitPod, startMatch, startPledge, startPod, writeStoryLine, type MatchInput,
} from "@/app/compete/actions";
import { SELECT } from "@/components/compete/parts";
import { useCanHear } from "@/components/compete/useCanHear";
import { VoiceClip } from "@/components/compete/VoiceClip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLEDGE_DAYS, STAKES } from "@/lib/compete/rules";
import { DIFFICULTY_LABELS, DIRECTION_LABELS, GAME_INFO, GAMES, hasListening, RANKED_GAME, SIZES, type GameId } from "@/lib/compete/types";

const CHECKBOX = "flex items-start gap-3 [&>input]:mt-1 [&>input]:size-5 [&>input]:shrink-0 [&>input]:accent-kiosk";
const FIELD = "h-11 bg-card text-base md:text-base";
const Note = ({ state }: { state: { message: string } | null }) => <p role="status">{state?.message}</p>;

export function JoinForm({ names }: { names: string[] }) {
  const [state, action, pending] = useActionState(joinGames, null);
  const router = useRouter();
  return (
    <form action={action} className="max-w-prose space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Pick the name other players will see</legend>
        {names.map((name, i) => (
          <label key={name} className="flex items-center gap-3 border-2 border-input bg-card px-4 py-2.5 has-checked:border-kiosk">
            <input type="radio" name="name" value={name} defaultChecked={i === 0} className="size-5 accent-kiosk" /><span lang="pt-PT">{name}</span>
          </label>
        ))}
      </fieldset>
      <label className={CHECKBOX}><input type="checkbox" name="listed" defaultChecked /><span>Show me on leaderboards. You can change this later. People you play against always see your name and score.</span></label>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" type="submit" disabled={pending}>Join the games</Button>
        <Button size="lg" type="button" variant="outline" onClick={() => router.refresh()}>Show other names</Button>
      </div>
      <Note state={state} />
    </form>
  );
}

const SIZE_LABEL = (size: number) => (size === 1 ? "On my own" : size === 2 ? "1 on 1" : `Group of ${size}`);

export function MatchForm({ speech, serverVoice }: { speech: boolean; serverVoice: boolean }) {
  const [form, setForm] = useState<MatchInput>({ game: "sprint", difficulty: "starter", direction: "both", size: 2, ranked: false, withFriends: false });
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const set = (change: Partial<MatchInput>) => setForm((old) => ({ ...old, ...change }));
  const canRank = form.game === RANKED_GAME && form.size > 1 && !form.withFriends;
  const canHear = useCanHear(serverVoice);
  /** Listening questions you can't hear are guesses, so they shouldn't move a rating. */
  const mustHear = canRank && canHear !== true && hasListening(form.game, form.direction);
  const ranked = canRank && !mustHear && form.ranked;
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); start(async () => setMessage((await startMatch({ ...form, ranked })).message)); }}>
      <fieldset>
        <legend className="mb-3 font-semibold">Game</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game: GameId) => {
            const off = game === "shadow" && !speech;
            return (
              <label key={game} className={`flex gap-3 border-2 border-input bg-card px-4 py-3 has-checked:border-kiosk ${off ? "opacity-60" : ""}`}>
                <input type="radio" name="game" value={game} disabled={off} checked={form.game === game} onChange={() => set({ game })} className="mt-1.5 size-5 shrink-0 accent-kiosk" />
                <span><span className="block font-board text-2xl font-semibold">{GAME_INFO[game].title}</span><span className="block text-sm text-muted-foreground">{GAME_INFO[game].type}</span>{off ? "Needs a speech service, which isn't set up yet." : GAME_INFO[game].how}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="size" className="text-base">Players</Label>
          <select id="size" className={SELECT} value={form.size} onChange={(e) => set({ size: Number(e.target.value) })}>{SIZES.map((size) => <option key={size} value={size}>{SIZE_LABEL(size)}</option>)}</select>
        </div>
        {GAME_INFO[form.game].directed && (
          <>
            <div className="space-y-2">
              <Label htmlFor="difficulty" className="text-base">Level</Label>
              <select id="difficulty" className={SELECT} value={form.difficulty} onChange={(e) => set({ difficulty: e.target.value as MatchInput["difficulty"] })}>{Object.entries(DIFFICULTY_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="direction" className="text-base">Language</Label>
              <select id="direction" className={SELECT} value={form.direction} onChange={(e) => set({ direction: e.target.value as MatchInput["direction"] })}>{Object.entries(DIRECTION_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            </div>
          </>
        )}
      </div>
      {form.size > 1 && <label className={CHECKBOX}><input type="checkbox" checked={form.withFriends} onChange={(e) => set({ withFriends: e.target.checked })} /><span>Only friends I invite. You&apos;ll get a code to share.</span></label>}
      {canRank && <label className={CHECKBOX}><input type="checkbox" checked={ranked} disabled={mustHear} onChange={(e) => set({ ranked: e.target.checked })} /><span>Ranked. The result changes your rating and earns league points.{mustHear && canHear === false && " This device has no voice from Portugal, so ranked play here needs English to Portuguese, which has no listening questions."}</span></label>}
      <Button size="lg" type="submit" disabled={pending}>{pending ? "Finding a match…" : form.size === 1 ? "Play" : form.withFriends ? "Create the match" : "Find a match"}</Button>
      <Note state={{ message }} />
    </form>
  );
}

function CodeField({ id, label, button, pending }: { id: string; label: string; button: string; pending: boolean }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base">{label}</Label>
      <div className="flex max-w-md flex-wrap gap-3">
        <Input id={id} name="code" required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false} className={`${FIELD} w-44 tracking-widest uppercase`} />
        <Button type="submit" variant="outline" disabled={pending}>{button}</Button>
      </div>
    </div>
  );
}

export function MatchCodeForm() {
  const [state, action, pending] = useActionState(joinWithCode, null);
  return <form action={action} className="space-y-2"><CodeField id="match-code" label="Have a friend's match code?" button="Join match" pending={pending} /><Note state={state} /></form>;
}

export function PodForms({ speech }: { speech: boolean }) {
  const [made, make, making] = useActionState(startPod, null);
  const [joined, join, joining] = useActionState(joinPodWithCode, null);
  return (
    <div className="space-y-8">
      <form action={make} className="space-y-4">
        {speech && <label className={CHECKBOX}><input type="checkbox" name="voice" /><span>Also ask for a 15-second voice check-in each day.</span></label>}
        <Button size="lg" type="submit" disabled={making}>Start a pod</Button>
        <Note state={made} />
      </form>
      <form action={join} className="space-y-2"><CodeField id="pod-code" label="Have a pod code?" button="Join pod" pending={joining} /><Note state={joined} /></form>
    </div>
  );
}

export function CheckIn() {
  const [heard, setHeard] = useState("");
  const router = useRouter();
  if (heard) return <p role="status">You&apos;re checked in. We heard: <span lang="pt-PT">“{heard}”</span></p>;
  return <VoiceClip maxSeconds={15} onDone={(result) => { setHeard(result.transcript ?? ""); router.refresh(); }} />;
}

export function StoryForm({ fresh }: { fresh: boolean }) {
  const [state, action, pending] = useActionState(writeStoryLine, null);
  return (
    <form action={action} className="max-w-prose space-y-3">
      <Label htmlFor="line" className="text-base">{fresh ? "Start a new story with one line in Portuguese" : "Your line, in Portuguese"}</Label>
      <Input id="line" name="line" lang="pt-PT" required minLength={2} maxLength={140} autoComplete="off" className={FIELD} />
      <Button size="lg" type="submit" disabled={pending}>{pending ? "Checking…" : "Add line"}</Button>
      <Note state={state} />
    </form>
  );
}

export function PledgeForm({ coins }: { coins: number }) {
  const [state, action, pending] = useActionState(startPledge, null);
  return (
    <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="days" className="text-base">Meet my daily goal for</Label><select id="days" name="days" className={SELECT}>{PLEDGE_DAYS.map((n) => <option key={n} value={n}>{n} days in a row</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="stake" className="text-base">Coins to set aside</Label><select id="stake" name="stake" className={SELECT}>{STAKES.map((n) => <option key={n} value={n} disabled={n > coins}>{n} coins</option>)}</select></div>
      <div className="space-y-2 sm:col-span-2"><Button size="lg" type="submit" disabled={pending || coins < STAKES[0]}>Start tomorrow</Button><Note state={state} /></div>
    </form>
  );
}

export function PlayerSettings({ listed }: { listed: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      <label className={CHECKBOX}><input type="checkbox" defaultChecked={listed} disabled={pending} onChange={(e) => { const on = e.target.checked; start(() => changeListed(on)); }} /><span>Show me on leaderboards</span></label>
      <Confirm summary="Leave the games" button="Leave and delete my results" action={leaveGames}>This deletes your player name, rating, league points, match results and pod place. Matches you shared keep your score and rating with no name, so other players still get their result, and an unfinished one counts as a loss. Your practice, badges and coins stay.</Confirm>
    </div>
  );
}

export const LeavePod = () => <Confirm summary="Leave this pod" button="Leave the pod" action={quitPod}>Your lines in the pod&apos;s story are deleted too.</Confirm>;

function Confirm({ summary, button, action, children }: { summary: string; button: string; action: () => Promise<void>; children: React.ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer underline">{summary}</summary>
      <form action={action} className="mt-3 max-w-prose space-y-3"><p>{children}</p><Button type="submit" variant="destructive">{button}</Button></form>
    </details>
  );
}
