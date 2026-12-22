/**
 * The database address with encryption switched on, for the app and for migrations. The driver's default is
 * no encryption, and with `require` it gives up rather than send anything to a server that can't encrypt.
 *
 * `require` doesn't check who the server is. To check that too, download Supabase's certificate and add
 * `?sslmode=verify-full&sslrootcert=/path/to/it.crt` to the address. A stricter setting like that is kept.
 */
export function encryptedUrl(address: string): string {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    // The original error carries the whole address, password included, so it mustn't reach a log.
    throw new Error("DATABASE_URL isn't a valid address. If the password has symbols such as # or /, percent-encode them.");
  }
  const query = url.searchParams;
  const strict = query.has("sslrootcert") || [query.get("sslmode"), query.get("ssl")].some((mode) => mode === "true" || mode?.startsWith("verify-"));
  query.delete("ssl");
  query.set("sslmode", strict ? "verify-full" : "require");
  return url.toString();
}
