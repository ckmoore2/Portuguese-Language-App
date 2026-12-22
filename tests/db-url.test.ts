import { createServer, type AddressInfo } from "node:net";
import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db/client";
import { encryptedUrl } from "@/lib/db/url";

const modeOf = (address: string) => new URL(encryptedUrl(address)).searchParams.get("sslmode");

describe("database encryption", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is always on, and a stricter setting is kept", () => {
    const base = "postgresql://postgres.ref:p%23ss@aws-0-eu-central-1.pooler.supabase.com:6543/postgres";
    expect(encryptedUrl(base)).toBe(`${base}?sslmode=require`);
    for (const weak of ["sslmode=disable", "sslmode=prefer", "sslmode=allow", "ssl=false"]) expect(modeOf(`${base}?${weak}`), weak).toBe("require");
    for (const strict of ["sslmode=verify-full", "sslmode=verify-ca", "ssl=true", "sslrootcert=/tmp/ca.crt"]) expect(modeOf(`${base}?${strict}`), strict).toBe("verify-full");
    expect(encryptedUrl(`${base}?ssl=false`)).not.toContain("ssl=false");
  });

  it("doesn't repeat the password when the address is wrong", () => {
    let error: unknown;
    try { encryptedUrl("postgresql://user:hunter2@host:port/db"); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(Error);
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain("hunter2");
  });

  it("sends nothing but the encryption request to a server that can't encrypt", async () => {
    const received: Buffer[] = [];
    const server = createServer((socket) => {
      socket.on("error", () => undefined);
      socket.on("data", (data) => { received.push(data); socket.write("N"); }); // Postgres for "no encryption here"
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    vi.stubEnv("DATABASE_URL", `postgresql://someone:hunter2@127.0.0.1:${(server.address() as AddressInfo).port}/db?sslmode=disable`);
    try {
      const db = await getDb();
      const error = await db.execute(sql`select 1`).then(() => null, (caught: Error) => caught);
      expect(error?.cause).toMatchObject({ code: "SSL_NOT_SUPPORTED" });
      const request = Buffer.concat(received);
      expect(request.length % 8).toBe(0);
      expect(request.subarray(0, 8).toString("hex")).toBe("0000000804d2162f"); // SSLRequest
      expect(request.toString()).not.toContain("someone");
    } finally {
      server.close();
      delete (globalThis as { __rumoDb?: unknown }).__rumoDb;
    }
  });
});
