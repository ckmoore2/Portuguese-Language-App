import { UNITS, type Unit } from "@/lib/content/curriculum";
import type { CefrLevel, MissionType, StudyKind } from "@/lib/domain";
import { STANDARD } from "@/lib/standards";

/**
 * Where a learner is in the units. Results move them on, not the number of games played.
 * Pure functions: no database, no React.
 */
export interface StudyRecord {
  kind: StudyKind;
  itemId: string;
  /** Best score so far, 0–1. Null for writing, which isn't graded. */
  best: number | null;
  tries: number;
}

export interface PathInput {
  cefr: CefrLevel;
  study: readonly StudyRecord[];
  plays: ReadonlyArray<{ missionType: MissionType; plays: number }>;
  /** Missions that met the standard at least once. Unscored speaking doesn't stop a mission from counting. */
  metMissions: readonly MissionType[];
}

/** After this many tries the path goes on without a pass, so nobody gets stuck. The unit stays marked for another visit. */
export const MOVE_ON_AFTER = 3;

export type UnitStatus =
  | "done"
  | "current"
  /** Tried several times, not up to standard yet. */
  | "revisit"
  | "ahead"
  /** Below the level the learner chose at setup. Open to them, but not checked. */
  | "assumed"
  /** The learner is already through a later unit. Open to them, but kept out of the session. */
  | "optional";

export interface UnitProgress {
  unit: Unit;
  status: UnitStatus;
  lessonsMet: string[];
  missionMet: boolean;
}

export interface Path {
  units: UnitProgress[];
  /** The unit to work on now. Once every unit is done, the first one that needs a revisit, or else the last unit. */
  current: Unit;
  unitsDone: number;
  /** Two lessons for today: the first from the current unit, the second one to catch up on, or else the next one. */
  lessons: [string, string];
  /** A story, or a short message to write: whichever this unit has had less of. */
  text: { kind: "story" | "writing"; id: string };
  /** Missions to come back to. */
  revisit: MissionType[];
}

export function buildPath({ cefr, study, plays, metMissions }: PathInput): Path {
  const record = (kind: StudyKind, id: string) => study.find((row) => row.kind === kind && row.itemId === id);
  const tries = (kind: StudyKind, id: string) => record(kind, id)?.tries ?? 0;
  const lessonMet = (id: string) => (record("lesson", id)?.best ?? 0) >= STANDARD;
  const missionPlays = (type: MissionType) => plays.find((row) => row.missionType === type)?.plays ?? 0;

  const start = cefr === "A0" || cefr === "A1" ? 0 : UNITS.findIndex((unit) => unit.level === "A2");
  const checked = UNITS.map((unit, index) => {
    const lessonsMet = unit.lessons.filter(lessonMet);
    const missionMet = metMissions.includes(unit.mission);
    // Lessons added later are caught up on below, so an update never takes back a finished unit.
    const required = unit.lessons.filter((id) => !unit.addedLater?.includes(id));
    const done = missionMet && required.every(lessonMet);
    const tired =
      required.every((id) => lessonMet(id) || tries("lesson", id) >= MOVE_ON_AFTER) && (missionMet || missionPlays(unit.mission) >= MOVE_ON_AFTER);
    return { unit, lessonsMet, missionMet, status: (done ? "done" : tired ? "revisit" : index < start ? "assumed" : "ahead") as UnitStatus };
  });
  const through = (entry: UnitProgress) => entry.status === "done" || entry.status === "revisit";
  checked.forEach((entry, index) => {
    if (entry.unit.optionalOncePast && entry.status === "ahead" && checked.slice(index + 1).some(through)) entry.status = "optional";
  });
  const active = checked.find((entry) => entry.status === "ahead");
  if (active) active.status = "current";
  const current = (active ?? checked.find((entry) => entry.status === "revisit") ?? checked[checked.length - 1]).unit;

  // Lessons that still need work come before ones already met.
  const neediestFirst = (ids: readonly string[]) =>
    [...ids].sort((a, b) => Number(lessonMet(a)) - Number(lessonMet(b)) || tries("lesson", a) - tries("lesson", b));
  const open = (id: string) => !lessonMet(id) && tries("lesson", id) < MOVE_ON_AFTER;
  const first = current.lessons.find(open) ?? neediestFirst(current.lessons)[0];
  const catchUp = checked.filter(through).flatMap((entry) => entry.unit.addedLater ?? []).filter((id) => id !== first);
  const later = UNITS.slice(UNITS.indexOf(current)).flatMap((unit) => unit.lessons).filter((id) => id !== first);
  const second = catchUp.find(open) ?? later.find(open) ?? neediestFirst(checked.filter((entry) => entry.status !== "assumed" && entry.status !== "optional").flatMap((entry) => entry.unit.lessons).filter((id) => id !== first))[0];

  const writeNext = tries("writing", current.writing) < tries("story", current.story);
  return {
    units: checked,
    current,
    unitsDone: checked.filter((entry) => entry.status === "done").length,
    lessons: [first, second],
    text: writeNext ? { kind: "writing", id: current.writing } : { kind: "story", id: current.story },
    revisit: checked.filter((entry) => entry.status === "revisit" && !entry.missionMet).map((entry) => entry.unit.mission),
  };
}

const REVISIT_EVERY = 3;

/**
 * The second game mixes in something other than the current unit, because practice that switches topics lasts longer.
 * It comes from the learner's own goals and the current level, least played first, and now and then from a unit to revisit.
 */
export function secondMission(path: Path, wanted: readonly MissionType[], plays: PathInput["plays"], step: number): MissionType {
  const played = (type: MissionType) => plays.find((row) => row.missionType === type)?.plays ?? 0;
  const others = (types: readonly MissionType[]) => types.filter((type) => type !== path.current.mission).sort((a, b) => played(a) - played(b));
  const revisit = others(path.revisit)[0];
  if (revisit && step % REVISIT_EVERY === 0) return revisit;
  const sameLevel = path.units.filter(({ unit, status }) => unit.level === path.current.level && status !== "optional").map(({ unit }) => unit.mission);
  return others([...new Set([...wanted, ...sameLevel])])[0];
}
