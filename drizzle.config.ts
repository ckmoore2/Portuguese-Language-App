import { defineConfig } from "drizzle-kit";
import { encryptedUrl } from "./src/lib/db/url";

const address = process.env.DATABASE_URL; // only needed for db:migrate

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: address ? encryptedUrl(address) : "" },
});
