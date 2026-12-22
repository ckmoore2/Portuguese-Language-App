"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CascadingCafe } from "@/components/games/CascadingCafe";
import { MissionGame, type MissionGameProps } from "@/components/games/MissionGame";

export function MissionPlayer(initial: Omit<MissionGameProps, "doneLabel" | "onDone">) {
  const router = useRouter();
  // Saving results refreshes this page's data. Keep the first values so the game doesn't restart.
  const [{ missionType, ...settings }] = useState(initial);
  const game = { ...settings, doneLabel: "Back to today", onDone: () => router.push("/") };
  return missionType === "cascading_cafe" ? <CascadingCafe {...game} /> : <MissionGame {...game} missionType={missionType} />;
}
