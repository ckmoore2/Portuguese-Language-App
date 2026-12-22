# Rumo

European Portuguese for Black Americans moving to or exploring Portugal. Next.js, TypeScript, Drizzle, Supabase, Vercel AI SDK.

## Run it
Needs Node 22 or newer.
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. With no keys you get a built-in learner, a local database in `.data/`, and your device's voice. On a Mac, add a Portuguese (Portugal) voice in the system voice settings for audio. The tutor and speech scoring need keys.

## Add services
| To turn on | Set in `.env.local` |
| --- | --- |
| Tutor | `ANTHROPIC_API_KEY`, or change `AI_PROVIDER` |
| Voice and pronunciation scores | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` |
| Memory search by meaning | `OPENAI_API_KEY` |

## Connect Supabase
1. Create a project. Set `DATABASE_URL` (transaction pooler), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL`.
2. Apply the schema. Drizzle doesn't read `.env.local`, so pass the URL: `DATABASE_URL='…' npm run db:migrate`
3. In Supabase, under authentication URL settings, allow `<your site>/auth/callback`.

`DATABASE_URL` bypasses row level security. Keep it on the server.

See `docs/HANDOFF.md` for what has and hasn't been tested.
