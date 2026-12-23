import { expect, it } from "vitest";
import { dueLessons, type DatedStudy } from "@/lib/session/lesson-review";

it("reviews weak, passing and perfect lessons after one, three and seven days", () => {
  const row: DatedStudy = { itemId: "weak", best: 0.5, kind: "lesson", tries: 1, updatedAt: new Date(0) };
  const rows: DatedStudy[] = [
    { ...row, itemId: "perfect", best: 1 },
    { ...row, itemId: "pass", best: 0.875 },
    { ...row, kind: "story" },
    { ...row, best: null },
    row,
  ];
  const at = (days: number) => dueLessons(rows, new Date(days * 86400000));
  expect(at(0.99)).toEqual([]);
  expect(at(1)).toEqual(["weak"]);
  expect(at(3)).toEqual(["weak", "pass"]);
  expect(at(7)).toEqual(["weak", "pass", "perfect"]);
});
