"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveLoomCards } from "@/app/actions";
import { SpeakButton, SpeakLine } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { COGNATE_RULES, CONTRACTIONS, FALSE_FRIENDS, LOOM, LOOM_CARDS, PASSAGE, ROUNDS, SOUND_FILTER, type LoomCard } from "@/lib/content/loom";
import { PracticeView } from "./PracticeView";

const stages = ["Listen for patterns", "Shadow the speaker", "Make it your own", "Retell from memory", "Check your understanding"];
const tasks = [
  ["Change the subject", "Replace informação with solução. Where is it?", "A solução está na pasta."],
  ["Change the problem", "Use programa and rapidamente. What still isn’t working?", "O programa ainda não está a funcionar rapidamente."],
  ["Change the plan", "Use se and suggest a different day to talk.", "Se o problema continuar, fala comigo na terça-feira."],
];

export function LoomPlayer({ cards }: { cards: LoomCard[] }) {
  const router = useRouter();
  const [stage, setStage] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
    return stopSpeaking;
  }, [stage]);
  const next = () => setStage(step => step + 1);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/learn#loom" className="underline">← Lessons</Link>
      <header className="space-y-3">
        <p className="font-semibold text-tile">{LOOM.title} · {stage + 1} of 5{stage < 4 && " · About 5 min"}</p>
        <h1 ref={title} tabIndex={-1} className="outline-none">{stages[stage]}</h1>
        <div className="flex gap-1" aria-hidden>{stages.map((name, i) =>
          <span key={name} className={`h-2 flex-1 rounded-full ${i <= stage ? "bg-tile" : "bg-muted"}`} />)}</div>
      </header>
      {stage === 0 && <Cards cards={cards} next={next} />}
      {stage === 1 && <section className="space-y-5">
        <p>Listen once. Then play each line slowly and speak along with it. Match the rhythm before trying full speed.</p>
        <SpeakButton text={PASSAGE.map(line => line.pt).join(" ")} label="Hear the full passage" slow />
        {PASSAGE.map(line => <SpeakLine key={line.pt} text={line.pt} slow>
          <p lang="pt-PT" className="text-xl font-semibold">{line.pt}</p>
          <details className="mt-2"><summary className="cursor-pointer underline">Show meaning</summary>{line.en}</details>
        </SpeakLine>)}
        <div className="space-y-2 border-l-4 border-sun bg-card p-4">
          <h2>Listen closely</h2>
          <p><span lang="pt-PT">Na</span> combines <span lang="pt-PT">em + a</span>. In <span lang="pt-PT">está a funcionar</span>, the short <span lang="pt-PT">a</span> links the two verbs. Say them as one phrase.</p>
          <p>Listen for the nasal ending of <span lang="pt-PT">informação</span> and the quiet final vowel of <span lang="pt-PT">normalmente</span>.</p>
          <p><strong>Register note.</strong> <span lang="pt-PT">Fala comigo</span> is informal (<span lang="pt-PT">tu</span>). With a stranger, boss or clerk, say <span lang="pt-PT">fale comigo</span>.</p>
        </div>
        <Button onClick={next}>Make three sentences</Button>
      </section>}
      {stage === 2 && <Output next={next} />}
      {stage === 3 && <Fluency next={next} />}
      {stage === 4 && <PracticeView lesson={LOOM} seed={7} onDone={() => router.push("/learn#loom")} />}
      {stage < 3 && <Reference />}
    </div>
  );
}

function Cards({ cards, next }: { cards: LoomCard[]; next: () => void }) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const card = cards[answers.length];
  const reveal = useRef<HTMLButtonElement>(null);
  function rate(hit: boolean) {
    stopSpeaking();
    setAnswers([...answers, hit]);
    setOpen(false);
    reveal.current?.focus();
  }
  async function save() {
    setStatus("saving");
    try {
      await saveLoomCards(cards.map(({ id }, i) => ({ id, remembered: answers[i] })));
      next();
    } catch {
      setStatus("failed");
    }
  }
  if (!card) return <section className="space-y-4">
    <h2>Recalled {answers.filter(Boolean).length} of {cards.length}</h2>
    <p>Save your ratings to schedule another listen. Missed cards return tomorrow.</p>
    {status === "failed" && <p role="alert">Your ratings weren’t saved. Try again or continue without saving.</p>}
    <Button disabled={status === "saving"} onClick={save}>{status === "saving" ? "Saving…" : "Save and listen"}</Button>
    {status === "failed" && <Button variant="outline" onClick={next}>Continue without saving</Button>}
  </section>;
  return <section className="space-y-4">
    <p>Play the sound and say what it means before revealing the words. If audio is unavailable, read the card instead.</p>
    <div className="space-y-5 rounded-xl border bg-card p-5 sm:p-8">
      <p aria-live="polite" className="font-semibold text-tile">Card {answers.length + 1} of {cards.length} · {card.kind === "particle" ? "Connecting words" : "Cognate pattern"}</p>
      <SpeakButton key={card.id} text={card.pt} label="Play listening card" slow />
      <div><Button ref={reveal} variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide words" : "Reveal words"}</Button></div>
      {open && <div className="space-y-4">
        <p lang="pt-PT" className="font-board text-4xl font-semibold">{card.pt}</p>
        <p className="text-xl">{card.en}</p>
        <p>{card.tip}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => rate(false)}>Review tomorrow</Button>
          <Button onClick={() => rate(true)}>I remembered</Button>
        </div>
      </div>}
    </div>
  </section>;
}

function Reference() {
  return <details className="rounded-lg border p-4">
    <summary className="cursor-pointer font-semibold">Sound guide, contractions and word families</summary>
    <div className="mt-4 space-y-5">
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Sound-to-spelling filter</h2>
        <p className="text-sm text-muted-foreground">These are clues for Lisbon-standard European Portuguese, not rigid rules.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Written</th>
                <th className="py-2 pr-3 font-semibold">EP sound</th>
                <th className="py-2 pr-3 font-semibold">Example</th>
                <th className="py-2 font-semibold">Cue</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {SOUND_FILTER.map(row => (
                <tr key={row.written}>
                  <td className="py-2 pr-3">{row.written}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{row.sound}</td>
                  <td className="py-2 pr-3"><SpeakLine text={row.example} slow><span lang="pt-PT" className="font-semibold">{row.example}</span></SpeakLine></td>
                  <td className="py-2">{row.cue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2 border-t pt-4">
        <h2 className="text-xl font-semibold">Prepositions and mandatory contractions</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">Base</th>
                <th className="py-2 pr-3 font-semibold">Meaning</th>
                <th className="py-2 pr-3 font-semibold">+ o / a</th>
                <th className="py-2 pr-3 font-semibold">+ um / uma</th>
                <th className="py-2 font-semibold">Spoken EP note</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {CONTRACTIONS.map(row => (
                <tr key={row.base}>
                  <td className="py-2 pr-3 font-semibold" lang="pt-PT">{row.base}</td>
                  <td className="py-2 pr-3">{row.meaning}</td>
                  <td className="py-2 pr-3" lang="pt-PT">{row.definite}</td>
                  <td className="py-2 pr-3" lang="pt-PT">{row.indefinite}</td>
                  <td className="py-2"><SpeakLine text={row.speak} slow><span>{row.note}</span></SpeakLine></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2 border-t pt-4">
        <h2 className="text-xl font-semibold">Cognate suffix rules</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">English</th>
                <th className="py-2 pr-3 font-semibold">Portuguese</th>
                <th className="py-2 pr-3 font-semibold">Examples</th>
                <th className="py-2 font-semibold">Pronunciation cue</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {COGNATE_RULES.map(rule => (
                <tr key={rule.enSuffix}>
                  <td className="py-2 pr-3 font-mono text-xs">{rule.enSuffix}</td>
                  <td className="py-2 pr-3 font-semibold" lang="pt-PT">{rule.ptSuffix}</td>
                  <td className="py-2 pr-3"><SpeakLine text={rule.ptExample.replaceAll(" / ", ", ")} slow><span lang="pt-PT" className="font-semibold">{rule.ptExample}</span> <span className="text-muted-foreground">({rule.enExample})</span></SpeakLine></td>
                  <td className="py-2">{rule.cue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2 border-t pt-4">
        <h2 className="text-xl font-semibold">Watch out: false friends</h2>
        <ul className="divide-y text-sm">
          {FALSE_FRIENDS.map(item => (
            <li key={item.pt} className="py-2">
              <SpeakLine text={item.pt} slow><strong lang="pt-PT">{item.pt}</strong> — {item.means}. <span className="text-muted-foreground">{item.trap}</span></SpeakLine>
            </li>
          ))}
        </ul>
      </section>

      {(["particle", "cognate"] as const).map(kind => <details key={kind} className="border-t pt-3">
        <summary className="cursor-pointer font-semibold">{kind === "particle" ? "All connecting-word cards" : "All cognate cards"}</summary>
        <ul className="divide-y">{LOOM_CARDS.filter(c => c.kind === kind).map(c => <li key={c.id} className="py-3">
          <SpeakLine text={c.pt}><strong lang="pt-PT">{c.pt}</strong> · {c.en}<p>{c.tip}</p></SpeakLine>
        </li>)}</ul>
      </details>)}
    </div>
  </details>;
}

function Output({ next }: { next: () => void }) {
  const [done, setDone] = useState([false, false, false]);
  return <section className="space-y-5">
    <p>Say three new sentences aloud. Try your own version before listening to an example. Nothing is recorded.</p>
    {tasks.map(([title, prompt, example], i) => <div key={title} className="space-y-2 rounded-lg border bg-card p-4">
      <h2>{i + 1}. {title}</h2>
      <p>{prompt}</p>
      <details><summary className="cursor-pointer underline">One possible answer</summary>
        <SpeakLine text={example} slow><p lang="pt-PT">{example}</p></SpeakLine>
      </details>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={done[i]} onChange={() => setDone(done.map((flag, j) => i === j ? !flag : flag))} />Sentence {i + 1} ready</label>
    </div>)}
    <Button disabled={!done.every(Boolean)} onClick={next}>Practice from memory</Button>
  </section>;
}

function Fluency({ next }: { next: () => void }) {
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState<number>(ROUNDS[0]);
  const [deadline, setDeadline] = useState<number | null>(null);
  const running = deadline !== null && left > 0;
  useEffect(() => {
    if (!running || deadline === null) return;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 200);
    return () => clearInterval(timer);
  }, [deadline, running]);
  function restart(index: number) {
    setRound(index);
    setDeadline(null);
    setLeft(ROUNDS[index]);
  }
  return <section className="space-y-5">
    <p>Retell the same three ideas without notes. Keep the meaning as you shorten the story from 60 to 45 to 30 seconds. The timer uses no microphone.</p>
    <div className="rounded-xl bg-kiosk p-6 text-center text-white">
      <p role="status" className="font-semibold text-sun">Round {round + 1} of 3 · {left === 0 ? "Time’s up" : running ? "Speak now" : "Ready"}</p>
      <p role="timer" className="font-board text-7xl tabular-nums">{left} s</p>
    </div>
    <div className="flex flex-wrap gap-2">
      {left > 0 ? <Button onClick={() => setDeadline(running ? null : Date.now() + left * 1000)}>{running ? "Pause" : left === ROUNDS[round] ? "Start timer" : "Resume"}</Button>
        : round < ROUNDS.length - 1 ? <Button onClick={() => restart(round + 1)}>Next round</Button> : <Button onClick={next}>Start final check</Button>}
      <Button variant="outline" onClick={() => restart(round)}>Reset round</Button>
      {(left > 0 || round < ROUNDS.length - 1) && <Button variant="ghost" onClick={next}>Skip to final check</Button>}
    </div>
  </section>;
}
