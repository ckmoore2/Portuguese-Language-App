"use client";

import { useEffect, useState } from "react";
import { canSpeak } from "@/lib/audio/client/speaker";

/** Whether listening questions will work here. Null while the browser loads its list of voices. */
export function useCanHear(serverVoice: boolean): boolean | null {
  const [canHear, setCanHear] = useState<boolean | null>(serverVoice ? true : null);
  useEffect(() => {
    let current = true;
    const check = () => void canSpeak(serverVoice).then((result) => { if (current) setCanHear(result); });
    check();
    // Some browsers finish loading their voices late.
    const listening = new AbortController();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.addEventListener("voiceschanged", check, { signal: listening.signal });
    return () => {
      current = false;
      listening.abort();
    };
  }, [serverVoice]);
  return canHear;
}
