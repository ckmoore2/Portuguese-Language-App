import Link from "next/link";

const PAGES = [
  { href: "/compete", label: "Play" }, { href: "/compete/boards", label: "Leaderboards" }, { href: "/compete/pod", label: "Study pod" },
  { href: "/compete/goals", label: "Coin goals" }, { href: "/compete/badges", label: "Badges" },
];

export default function CompeteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-10">
      <nav aria-label="Compete" className="flex flex-wrap gap-x-6 gap-y-1 border-b pb-3">
        {PAGES.map((page) => <Link key={page.href} href={page.href} className="py-1.5 underline underline-offset-4">{page.label}</Link>)}
      </nav>
      {children}
    </div>
  );
}
