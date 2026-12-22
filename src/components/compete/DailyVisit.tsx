"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { checkInToday } from "@/app/compete/actions";

/** Tells the server which day it is here, and shows any badge that just came in. */
export function DailyVisit() {
  const [badges, setBadges] = useState<string[]>([]);
  useEffect(() => {
    let shown = true;
    checkInToday(Intl.DateTimeFormat().resolvedOptions().timeZone).then((fresh) => shown && setBadges(fresh), () => undefined);
    return () => { shown = false; };
  }, []);
  if (badges.length === 0) return null;
  return (
    <p role="status" className="max-w-prose border-l-4 border-sun bg-card px-4 py-3">
      New {badges.length === 1 ? "badge" : "badges"}: <strong>{badges.join(", ")}</strong>. <Link href="/compete/badges" className="underline">See your badges</Link>
    </p>
  );
}
