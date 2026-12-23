"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AloudView } from "@/components/study/AloudView";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { findAloud, usefulLines } from "@/lib/content/aloud";

/** The page has already checked that the unit exists. */
export function AloudPlayer({ unitId }: { unitId: string }) {
  const router = useRouter();
  useEffect(() => stopSpeaking, []);
  const task = findAloud(unitId)!;
  return <AloudView task={task} lines={usefulLines(task)} onDone={() => router.push("/learn")} />;
}
