import { cn } from "@/lib/utils";

/** Always on the page, so screen readers announce the message when it arrives. */
export function FormMessage({ state }: { state: { message: string; ok?: boolean } | null }) {
  return <p aria-live="polite" className={cn("min-h-7", state && !state.ok && "text-brick")}>{state?.message}</p>;
}
