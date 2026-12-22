/**
 * Sign-in cookies end with the browser session unless the learner ticked "Keep me signed in".
 * EU guidance exempts login cookies from consent only for the length of a session.
 */
export const KEEP_COOKIE = "m3n-keep";
export const KEEP_SECONDS = 60 * 60 * 24 * 90;

interface Lifetime {
  maxAge?: number;
  expires?: Date | number;
}

export function sessionLifetime<T extends Lifetime>(options: T, keep: boolean): T {
  if (options.maxAge === 0) return options; // a deletion has to stay a deletion
  const { maxAge, expires, ...rest } = options;
  void maxAge;
  void expires;
  return (keep ? { ...rest, maxAge: KEEP_SECONDS } : rest) as T;
}
