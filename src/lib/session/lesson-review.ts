import { STANDARD } from "@/lib/standards";
import type { StudyRecord } from "./path";

export type DatedStudy = StudyRecord & { updatedAt: Date };

/** Only best score and last attempt are stored. Avoid increasing intervals for repeated guesses. */
export function dueLessons(records: readonly DatedStudy[], now: Date) {
  const day = 86_400_000;
  return records.filter(row => row.kind === "lesson" && row.best !== null)
    .map(row => {
      const days = row.best! < STANDARD ? 1 : row.best === 1 ? 7 : 3;
      return { id: row.itemId, due: row.updatedAt.getTime() + days * day };
    })
    .filter(row => row.due <= now.getTime())
    .sort((a, b) => a.due - b.due)
    .map(row => row.id);
}
