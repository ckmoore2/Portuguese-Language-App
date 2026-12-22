import Link from "next/link";

/** Shown only in development with no services connected. */
export function LocalModeNotice() {
  return (
    <p className="border-l-4 border-sun bg-card px-4 py-3">
      This copy is running in local mode, so there are no accounts to log in to. <Link href="/" className="underline">Continue without an account</Link>
    </p>
  );
}
