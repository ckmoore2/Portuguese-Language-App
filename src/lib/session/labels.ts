import { MISSIONS } from "@/lib/content/missions";
import type { Block } from "./rotation";

export function blockLabel(block: Block): string {
  switch (block.kind) {
    case "review": return "Quick recall";
    case "lesson": return "Pattern";
    case "story": return "Story";
    case "writing": return "Short message";
    case "game": return MISSIONS[block.mission].title;
    case "tutor": return block.mode === "journal" ? "Journal" : "Role-play";
    case "fact": return "Life in Portugal";
    case "check": return "Exit check";
    case "break": return `Break, ${block.minutes} min`;
  }
}
