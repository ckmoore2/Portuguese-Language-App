import { blockLabel } from "@/lib/session/labels";
import type { Block } from "@/lib/session/rotation";
import { cn } from "@/lib/utils";

/** The session as a departures board: what's done, what's now, what's next. */
export function Board({ blocks, current }: { blocks: readonly Block[]; current?: number }) {
  return (
    <ol className="bg-kiosk p-4 text-white">
      {blocks.map((block, i) => (
        <li key={i} aria-current={i === current ? "step" : undefined}
          className={cn("border-b border-kiosk-line px-2 py-1.5 font-board text-2xl last:border-0", i === current && "bg-sun text-foreground", current !== undefined && i < current && "opacity-55")}>
          {blockLabel(block)}
          {current !== undefined && i < current && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}
