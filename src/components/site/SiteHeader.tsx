"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MercuryMark } from "@/components/brand/marks";
import { APP_NAME } from "@/lib/brand";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/learn", label: "Lessons" },
  { href: "/games", label: "Games" },
  { href: "/translate", label: "Translate" },
  { href: "/tutor", label: "Tutor" },
  { href: "/compete", label: "Compete" },
  { href: "/progress", label: "Your progress" },
  { href: "/notes", label: "Your notes" },
  { href: "/profile", label: "Profile" },
  { href: "/settings", label: "Settings" },
];
/** Pages seen before signing in: the app's name, but no menu. */
const SIGNED_OUT = ["/login", "/signup", "/forgot-password", "/reset-password"];

export function SiteHeader() {
  const path = usePathname();
  if (path === "/welcome") return null;
  const signedOut = SIGNED_OUT.includes(path);
  return (
    <header className="bg-kiosk text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
        <Link href={signedOut ? "/login" : "/"} className="flex items-center gap-2 font-board text-3xl font-semibold">
          <MercuryMark className="size-9" />{APP_NAME}
        </Link>
        {!signedOut && (
          <nav aria-label="Main" className="flex flex-wrap gap-x-5">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href || (item.href !== "/" && path.startsWith(`${item.href}/`)) ? "page" : undefined} className="py-1.5 underline-offset-4 hover:underline aria-[current=page]:underline">{item.label}</Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
