import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseEnv } from "node:util";

// Check settings locally. Do not print values or call a provider.
const env = { ...process.env };
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (!existsSync(file)) continue;
  for (const [name, value] of Object.entries(parseEnv(readFileSync(file, "utf8")))) env[name] ??= value;
}
const present = key => Boolean(env[key]?.trim());
const provider = env.AI_PROVIDER ?? "anthropic";
const keys = new Map([["anthropic", "ANTHROPIC_API_KEY"], ["openai", "OPENAI_API_KEY"], ["google", "GOOGLE_GENERATIVE_AI_API_KEY"]]);
const groups = [
  ["Hosted accounts", ["NEXT_PUBLIC_SITE_URL", "DATABASE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"]],
  ["Signup details", ["OWNER_LEGAL_NAME", "OWNER_ADDRESS", "OWNER_EMAIL"]],
];
for (const [label, fields] of groups) {
  const missing = fields.filter(key => !present(key));
  console.log(label, missing.length ? "missing " + missing.join(", ") : "settings present");
  if (missing.length) process.exitCode = 1;
}
function validate(name, valid) {
  if (present(name) && !valid(env[name])) {
    console.error("Invalid setting", name);
    process.exitCode = 1;
  }
}
for (const name of ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL"]) {
  validate(name, value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" && value === url.origin && !url.hostname.endsWith(".example") && url.hostname !== "localhost";
  });
}
validate("DATABASE_URL", value => URL.canParse(value) && /^postgres(ql)?:$/.test(new URL(value).protocol) && Boolean(new URL(value).hostname));
validate("OWNER_EMAIL", value => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value));
validate("AZURE_SPEECH_REGION", value => /^[a-z0-9]+$/.test(value));
validate("AZURE_SPEECH_VOICE", value => /^pt-PT-[A-Za-z:]+$/.test(value));
if (!keys.has(provider) || !present(keys.get(provider)) || !present("AZURE_SPEECH_KEY") || !present("AZURE_SPEECH_REGION")) {
  console.error("Full release needs a tutor key and Azure pronunciation scoring.");
  process.exitCode = 1;
}
console.log("Tutor", !keys.has(provider) ? "unknown provider" : present(keys.get(provider)) ? "key present" : "unconfigured");
console.log("Speech", present("AZURE_SPEECH_KEY") && present("AZURE_SPEECH_REGION")
  ? "Azure settings present" : present("OPENAI_API_KEY") ? "transcription only" : "self-assessment only");
const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { encoding: "utf8" }).split("\0");
const paths = new Set(files);
const copies = files.filter(file => / (?:[2-9]|[1-9]\d+)\.[^/]+$/.test(file) && paths.has(file.replace(/ (?:[2-9]|[1-9]\d+)(?=\.[^/]+$)/, "")));
console.log("Possible duplicate project files", copies.length);
for (const copy of copies) console.log(JSON.stringify(copy));
if (copies.length) process.exitCode = 1;
