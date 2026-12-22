"use client";

import { MissionGame, type MissionGameProps } from "./MissionGame";

/**
 * Cascading Café. The rules live in content/missions.ts and MissionGame, so every mission gets
 * the same visual, audio and speaking rounds. Café-only features belong here.
 */
export function CascadingCafe(props: Omit<MissionGameProps, "missionType">) {
  return <MissionGame {...props} missionType="cascading_cafe" />;
}
