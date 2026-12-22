import { guard } from "@/lib/api/guard";
import { getAccount } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { exportLearner } from "@/lib/db/repo";

export async function GET() {
  const access = await guard("export", 5);
  if ("response" in access) return access.response;
  const [account, data] = await Promise.all([getAccount(), getDb().then((db) => exportLearner(db, access.userId))]);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), email: account?.email ?? null, ...data }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mercury-3-nine-data.json"',
      "Cache-Control": "no-store",
    },
  });
}
