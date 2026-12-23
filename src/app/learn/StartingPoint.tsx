"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const checks = [
  { prompt: "Queria ___ café, se faz favor.", choices: ["uma", "um", "umas"], answer: "um", reason: "Café is masculine and singular.", target: "A1 · Order in a café", href: "#order_food" },
  { prompt: "Ontem ___ ao mercado pela primeira vez na vida. (eu, ir)", choices: ["vou", "ia", "fui"], answer: "fui", reason: "A single completed trip calls for the simple past.", target: "A2 · Past events", href: "#work" },
  { prompt: "Quando eu ___ a Lisboa amanhã, aviso-te.", choices: ["chegar", "cheguei", "chego"], answer: "chegar", reason: "Use the future subjunctive for an arrival still to come.", target: "B1 · Future plans", href: "/learn/lesson/future_when" },
  { prompt: "Embora ___ frio agora, vou sair.", choices: ["está", "esteja", "estar"], answer: "esteja", reason: "Embora takes the subjunctive.", target: "B2 · Concession", href: "/learn/lesson/concession" },
  { prompt: "Se eu ___ estudado, teria passado.", choices: ["teria", "tiver", "tivesse"], answer: "tivesse", reason: "Use the pluperfect subjunctive for an unreal past condition.", target: "C1 · Past regret", href: "/learn/lesson/past_regret" },
];

export function StartingPoint() {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const check = checks[index];
  return (
    <details className="max-w-prose rounded-lg border p-4">
      <summary className="cursor-pointer font-semibold">Find a starting point</summary>
      <p className="my-3">Try up to five grammar questions. The first gap suggests a lesson. This won’t change your profile or certify a level.</p>
      <div aria-live="polite" aria-atomic="true" className="space-y-3">
        {done ? <>
          {check ? <p>Try <strong lang="pt-PT">{check.answer}</strong>. {check.reason}</p> : <p>You got all five. Try a formal writing pattern.</p>}
          <Link className="block underline" href={check?.href ?? "/learn/lesson/formal_clitics"}>{check?.target ?? "C2 · Formal notices"}</Link>
          <Button variant="outline" onClick={() => { setIndex(0); setDone(false); }}>Try again</Button>
        </> : <>
          <p>Question {index + 1} of {checks.length}</p>
          <p lang="pt-PT">{check.prompt}</p>
          <div className="flex flex-wrap gap-2">
            {check.choices.map((choice, i) => <Button key={i} lang="pt-PT" variant="outline" onClick={() => {
              if (choice !== check.answer) return setDone(true);
              setIndex(index + 1);
              if (index + 1 === checks.length) setDone(true);
            }}>{choice}</Button>)}
            <Button variant="ghost" onClick={() => setDone(true)}>I’m unsure</Button>
          </div>
        </>}
      </div>
    </details>
  );
}
