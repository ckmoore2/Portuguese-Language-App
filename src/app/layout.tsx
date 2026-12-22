import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Rumo", template: "%s | Rumo" },
  description: "European Portuguese for Black Americans moving to or exploring Portugal.",
};

const NAV = [
  { href: "/", label: "Today" },
  { href: "/progress", label: "Your progress" },
  { href: "/tutor", label: "Tutor" },
  { href: "/notes", label: "Your notes" },
  { href: "/sources", label: "Sources" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col antialiased">
        <header className="bg-kiosk text-white">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
            <Link href="/" className="font-board text-3xl font-semibold">Rumo</Link>
            <nav aria-label="Main" className="flex flex-wrap gap-x-5">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="py-1.5 underline-offset-4 hover:underline">{item.label}</Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
