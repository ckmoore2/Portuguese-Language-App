"use client";

import { useRouter } from "next/navigation";
import { TutorChat } from "@/components/TutorChat";
import type { Region } from "@/lib/domain";

export function OpenTutor({ region }: { region: Region }) {
  const router = useRouter();
  return <TutorChat mode="open" mission="cascading_cafe" region={region} doneLabel="End and save notes" onDone={() => router.push("/notes")} />;
}
