import { DAILY_GOAL } from "@/lib/compete/rules";
import type { BoardRow } from "@/lib/db/repo";

export const SELECT = "h-11 w-full rounded-lg border border-input bg-card px-3 text-base";

export function DailyMeter({ points, streak }: { points: number; streak: number }) {
  const done = points >= DAILY_GOAL;
  return (
    <div className="max-w-md space-y-2">
      <p><strong>{points} of {DAILY_GOAL} points today.</strong> {done ? "Goal met." : ""} {streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"} in a row.` : "Meet the goal to start a streak."}</p>
      <div role="progressbar" aria-label="Points today" aria-valuenow={Math.min(points, DAILY_GOAL)} aria-valuemin={0} aria-valuemax={DAILY_GOAL} className="h-3 bg-muted">
        <div className="h-full bg-kiosk" style={{ width: `${Math.min(100, (points / DAILY_GOAL) * 100)}%` }} />
      </div>
    </div>
  );
}

export function Leaderboard({ rows, unit, empty }: { rows: readonly BoardRow[]; unit: string; empty: string }) {
  if (rows.length === 0) return <p className="max-w-prose">{empty}</p>;
  return (
    <ol className="max-w-2xl bg-kiosk p-3 text-white">
      {rows.map((row, i) => (
        <li key={row.name} className={`flex items-baseline gap-4 border-b border-kiosk-line px-2 py-1.5 font-board text-2xl last:border-0 ${row.isMe ? "bg-sun text-foreground" : ""}`}>
          <span className="w-8 shrink-0 tabular-nums">{i + 1}</span>
          <span className="min-w-0 flex-1"><span lang="pt-PT">{row.name}</span>{row.isMe && " (you)"}</span>
          <span className="shrink-0 tabular-nums">{row.value} {unit}{row.ms !== undefined && <span className="ml-3 text-lg">{(row.ms / 1000).toFixed(1)} s</span>}</span>
        </li>
      ))}
    </ol>
  );
}
