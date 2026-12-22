import Link from "next/link";
import { COMPANY_NAME } from "@/lib/brand";

const LINKS = [
  { href: "/sources", label: "Sources" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/accessibility", label: "Accessibility" },
];

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4">
        <p>Made by {COMPANY_NAME}</p>
        <nav aria-label="About and legal" className="flex flex-wrap gap-x-5">
          {LINKS.map((item) => <Link key={item.href} href={item.href} className="py-1.5 underline underline-offset-4">{item.label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
