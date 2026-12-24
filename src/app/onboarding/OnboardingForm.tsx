"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { completeOnboarding, type OnboardingInput } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GOALS, type GoalId } from "@/lib/content/goals";
import { REGION_IMAGES } from "@/lib/content/assets";
import { REGION_PROFILES } from "@/lib/content/regions";
import { REGIONS } from "@/lib/domain";
import { cn } from "@/lib/utils";

type Draft = Omit<OnboardingInput, "region" | "interest"> & { region: OnboardingInput["region"] | null };

const LEVELS = [
  { value: "A0", label: "I'm brand new" },
  { value: "A1", label: "I know greetings and a few phrases" },
  { value: "A2", label: "I can handle simple errands" },
  { value: "B1", label: "I can hold a conversation" },
  { value: "B2", label: "I'm comfortable and want polish" },
] as const;
const TIMELINES = [
  { value: "exploring", label: "Just exploring" },
  { value: "within_6_months", label: "Within 6 months" },
  { value: "within_1_year", label: "Within a year" },
  { value: "later", label: "More than a year out" },
  { value: "already_there", label: "I'm already in Portugal" },
] as const;
const STYLES = [
  { value: "examples", label: "Lots of examples" },
  { value: "rules", label: "The rule first" },
  { value: "comparisons", label: "Comparisons with English" },
] as const;

function Choices<T extends string>({ legend, name, options, value, onChange }: { legend: string; name: string; options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 font-heading text-2xl font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className={cn("cursor-pointer border-2 bg-card px-4 py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-tile", value === option.value ? "border-kiosk bg-kiosk text-white" : "hover:border-tile")}>
            <input type="radio" name={name} className="sr-only" checked={value === option.value} onChange={() => onChange(option.value)} />{option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OnboardingForm({ initial }: { initial: Omit<Draft, "region"> & { region: OnboardingInput["region"] } | null }) {
  const [draft, setDraft] = useState<Draft>(initial ?? { region: null, cefr: "A0", timeline: "exploring", style: "examples", goals: [] });
  const [interest, setInterest] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const update = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }));
  const toggle = (id: GoalId) => update({ goals: draft.goals.includes(id) ? draft.goals.filter((g) => g !== id) : [...draft.goals, id] });
  const { region } = draft;

  function submit() {
    if (!region) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await completeOnboarding({ ...draft, region, interest });
      } catch (error) {
        // redirect() travels as a thrown error; let Next.js handle it.
        if (error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT")) throw error;
        setFailed(true);
      }
    });
  }

  return (
    <form className="space-y-10" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <header className="max-w-prose space-y-3">
        <h1>{initial ? "Change your plan" : "Where in Portugal are you headed?"}</h1>
        <p>Your region sets the menus, transit, local words and stories. You can change it any time.</p>
      </header>
      <fieldset>
        <legend className="mb-3 font-heading text-2xl font-semibold">Region</legend>
        <div className="divide-y divide-kiosk-line bg-kiosk text-white">
          {REGIONS.map((id) => (
            <label key={id} className={cn("flex cursor-pointer items-center gap-4 px-4 py-3 has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-sun", region === id ? "bg-sun text-foreground" : "hover:bg-kiosk-deep")}>
              <input type="radio" name="region" className="sr-only" checked={region === id} onChange={() => update({ region: id })} />
              <Image
                src={REGION_IMAGES[id]}
                alt=""
                width={96}
                height={72}
                aria-hidden
                className="h-18 w-24 shrink-0 rounded object-cover"
              />
              <div className="min-w-0 flex-1">
                <span className="block font-board text-3xl leading-tight font-semibold">{REGION_PROFILES[id].name}</span>
                <span className="block">{REGION_PROFILES[id].summary}</span>
              </div>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 font-heading text-2xl font-semibold">What do you want to be able to do?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GOALS.map((goal) => (
            <label key={goal.id} className={cn("flex cursor-pointer items-center gap-3 border-2 bg-card px-4 py-3", draft.goals.includes(goal.id) ? "border-kiosk" : "hover:border-tile")}>
              <input type="checkbox" className="size-5 accent-kiosk" checked={draft.goals.includes(goal.id)} onChange={() => toggle(goal.id)} />{goal.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Choices legend="Your Portuguese today" name="cefr" options={LEVELS} value={draft.cefr} onChange={(cefr) => update({ cefr })} />
      <Choices legend="Your timeline" name="timeline" options={TIMELINES} value={draft.timeline} onChange={(timeline) => update({ timeline })} />
      <Choices legend="What helps you learn" name="style" options={STYLES} value={draft.style} onChange={(style) => update({ style })} />
      <div className="max-w-prose space-y-2">
        <label htmlFor="interest" className="font-heading text-2xl font-semibold">Anything the tutor should know?</label>
        <p id="interest-help">Optional. A neighborhood you like, a hobby, who&apos;s coming with you.</p>
        <Input id="interest" aria-describedby="interest-help" value={interest} maxLength={200} onChange={(e) => setInterest(e.target.value)} className="h-11 bg-card text-base md:text-base" />
      </div>
      <div className="space-y-3">
        <Button type="submit" size="lg" disabled={!region || draft.goals.length === 0 || pending}>{pending ? "Saving…" : "Save my plan"}</Button>
        {(!region || draft.goals.length === 0) && <p>Pick a region and at least one goal to continue.</p>}
        {failed && <p role="alert" className="text-brick">Your plan wasn&apos;t saved. Try again.</p>}
      </div>
    </form>
  );
}
