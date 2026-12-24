# Mercury 3 Nine

A language app by Zodiac Gemini: learn and translate European Portuguese. For Black Americans moving to or exploring Portugal. Next.js, TypeScript, Drizzle, Supabase, Vercel AI SDK.

## Run it
Needs Node 22 or newer.
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. With no keys you get a built-in learner, a local database in `.data/`, and your device's voice. On a Mac, add a Portuguese (Portugal) voice in the system voice settings for audio. The tutor and speech scoring need keys.

### Use it as a Mac app
```bash
npm run desktop-icon
```
This puts **Mercury 3 Nine** on your desktop. Open it and the app starts in its own window. Close the window to stop it. Links to dictionaries and sources open in your normal browser.

- macOS asks to let it use your Desktop folder if the project is there, and asks for the microphone the first time you record.
- Run the command again if you move the project folder or change the files in `scripts/desktop-app/`. macOS may then ask for both permissions again.
- It needs Apple's command line tools: `xcode-select --install`.
- The app only answers on your own computer, not on your network.

## Add services
| To turn on | Set in `.env.local` |
| --- | --- |
| Tutor, app assistant, translator, 20 Questions and pod stories | `ANTHROPIC_API_KEY`, or change `AI_PROVIDER` |
| Voice and pronunciation scores | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` |
| Memory search by meaning | `OPENAI_API_KEY` |

## Connect Supabase
1. Create a project. Set `DATABASE_URL` (transaction pooler), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL`.
2. Apply the schema. Drizzle doesn't read `.env.local`, so pass the URL: `DATABASE_URL='…' npm run db:migrate`. Use the session pooler address (port 5432) here, or the direct one if your network has IPv6.
3. In Supabase, under authentication URL settings, allow `<your site>/auth/callback` and `<your site>/auth/callback?next=reset`.
4. Under the email provider, keep email confirmation on, set the minimum password length to 12, and turn on leaked password protection and the current-password check for password changes.
5. Set `SUPABASE_SECRET_KEY` so people can delete their accounts. It can do anything in the project, so keep it on the server.
6. Set `OWNER_LEGAL_NAME`, `OWNER_ADDRESS` and `OWNER_EMAIL`. Sign-ups stay closed without them, because the privacy notice has to say who runs the app.

Read `docs/COMPLIANCE.md` before opening sign-ups.

`DATABASE_URL` bypasses row level security. Keep it on the server. The app and migrations always encrypt the connection and refuse a server that can't. To also check the server's identity, see `src/lib/db/url.ts`.

See `docs/HANDOFF.md` for what has and hasn't been tested.

## Local practice and release checks

For a single learner, keep the database local and start with `npm run dev -- --hostname 127.0.0.1`. Open Lessons to find the starting-point quiz, due reviews and B1–C2 workshops. Spoken challenges work without an external scoring service.

Run `npm run readiness` for the full hosted feature set. A nonzero result is expected in local mode. It checks the site origin, Supabase, operator contact, tutor, Azure pronunciation configuration and possible duplicate files without making provider requests. The CI workflow runs the desktop and phone browser suite with Chromium and a disposable database. See `docs/HANDOFF.md` for acceptance checks and the remaining human reviews.
