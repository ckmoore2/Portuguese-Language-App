import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getUserId } from "./auth";
import { getDb } from "./db/client";
import { getLearner } from "./db/repo";

/** For pages: signed in and set up, or sent to the right place. */
export const requireLearner = cache(async () => {
  const userId = await getUserId();
  if (!userId) redirect("/welcome");
  const db = await getDb();
  const learner = await getLearner(db, userId);
  if (!learner) redirect("/onboarding");
  return { db, learner };
});
