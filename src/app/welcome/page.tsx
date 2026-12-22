import type { Metadata } from "next";
import { getUserId } from "@/lib/auth";
import { isLocalMode } from "@/lib/config";
import { Welcome } from "./Welcome";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage() {
  // Local mode always has a user, but still shows login so the whole opening can be seen.
  const signedIn = !isLocalMode() && (await getUserId()) !== null;
  return <Welcome next={signedIn ? "/" : "/login"} />;
}
