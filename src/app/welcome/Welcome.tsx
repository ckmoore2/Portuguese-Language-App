"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { GeminiMark, MercuryMark } from "@/components/brand/marks";
import { APP_NAME, COMPANY_NAME } from "@/lib/brand";

const SCREEN_MS = 2600;

/** Screen 1 is the app, screen 2 the company, then login. Each moves on by itself or with a tap. */
export function Welcome({ next }: { next: "/" | "/login" }) {
  const router = useRouter();
  const [screen, setScreen] = useState<1 | 2>(1);
  // replace, so the back button doesn't return to the opening screens
  const advance = useCallback(() => (screen === 1 ? setScreen(2) : router.replace(next)), [screen, next, router]);

  useEffect(() => router.prefetch(next), [router, next]);
  useEffect(() => {
    const timer = setTimeout(advance, SCREEN_MS);
    return () => clearTimeout(timer);
  }, [advance]);

  return (
    <div className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-kiosk px-6 text-center text-white" onClick={advance}>
      <div key={screen} className="opening flex flex-col items-center gap-6">
        {screen === 1 ? (
          <>
            <MercuryMark className="size-40" />
            <h1 className="text-5xl sm:text-6xl">{APP_NAME}</h1>
            <p className="text-lg">Language Translation App</p>
          </>
        ) : (
          <>
            <GeminiMark className="size-40" />
            <h1 className="text-5xl sm:text-6xl">{COMPANY_NAME}</h1>
          </>
        )}
      </div>
      <button type="button" className="absolute bottom-10 min-h-11 px-6 underline underline-offset-4 focus-visible:outline-sun" onClick={(e) => { e.stopPropagation(); advance(); }}>
        Continue
      </button>
    </div>
  );
}
