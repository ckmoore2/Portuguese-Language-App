@AGENTS.md

# Mercury 3 Nine

By Zodiac Gemini. Called Rumo until 22 December 2026; `RUMO_DATA_DIR` keeps the old name.

European Portuguese (pt-PT) learning app for Black Americans moving to or exploring Portugal.
Full requirements: `docs/BRIEF.md`. State of the build and next tasks: `docs/HANDOFF.md`. Read both before planning work.

## Working with Curtis
- Software engineer and CS grad student (AI/NLP). Keep beginner explanations in; don't skip them.
- Apple Silicon Mac, zsh. Lead with the working solution, then explain briefly.
- Typed, production-quality code with error handling. Name assumptions and security implications.
- Say so directly when a plan has a flaw, and suggest the fix. Verify versions, APIs and regulations; never guess.
- Ask at most one question, and only when the answer changes the result.

## Commands
```bash
npm run dev         # local mode when .env.local is empty: built-in learner, file database in .data/
npm test            # Vitest, including a real Postgres (PGlite + pgvector)
npm run test:e2e    # Playwright at phone and desktop widths; stop `npm run dev` first. Uses .data/e2e
npm run typecheck
npm run lint
npm run build
npm run db:generate # after editing src/lib/db/schema.ts
npm run db:migrate  # needs DATABASE_URL
```
Before calling work done: test, typecheck, lint and build all pass. After UI changes, test:e2e too.

## Rules that must hold
1. **pt-PT only.** Never add pt-BR text, voices or a bare `pt` locale where a country can be given. New Portuguese must pass `findBrazilianForms` (`tests/content.test.ts`). That check catches common slips only; it does not prove a sentence is right.
2. **Translation sources.** Check new words in Infopédia (Porto Editora) and Priberam; check usage in Ciberdúvidas. Set `checkedAt` to the page you read. If you didn't check it, leave `checkedAt` out. Never invent a citation. Link to the dictionaries; don't scrape them.
3. **AI goes through `src/lib/ai/provider.ts`.** Never import `@anthropic-ai/sdk` or a provider package elsewhere, except `embeddings.ts`.
4. **Speech goes through `src/lib/audio/tts.ts` and `stt.ts`.** Never send the expected answer to a transcription service as a hint; it inflates scores.
5. **Every query lives in `src/lib/db/repo.ts` and filters by `userId`.** The server connection bypasses row level security. The user id comes only from `getUserId()`, never from a request.
6. **A new game is data.** Add an entry to `src/lib/content/missions.ts` and its type to `MISSION_TYPES`; don't fork `MissionGame`.
7. **Facts need sources** in `src/lib/content/facts.ts`. Rules and prices go stale: re-read the source and update `FACTS_CHECKED_ON`.
8. **Don't store** race, health, immigration status, finances or voice recordings. Don't assume a learner's tastes or experiences from their background.
9. **Don't save or log translator text.** People paste letters and contracts.
10. **New data, cookie or outside company?** Update `src/app/privacy/page.tsx`, `exportLearner` and `docs/COMPLIANCE.md` in the same change.
11. **Ranked scores are worked out on the server** (`src/lib/compete/engine.ts`). A match's saved state holds the answers: send it to a browser only through `viewOf`/`presentMatch`. Other learners see player names and scores only, never ids, emails or real names.
12. **Coins are never bought, sold, transferred, cashed out or swapped for prizes.** Players talk through `PHRASES` only.
13. Local mode must stay impossible in production builds (`src/lib/config.ts`).

## Map
| Path | Purpose |
| --- | --- |
| `src/lib/content/` | Missions, lessons, stories, facts, regions, goals |
| `src/lib/game/engine.ts` | Turns a mission into rounds; grading |
| `src/lib/session/` | Rotation engine, phases, the path through units (`path.ts`), spaced recall |
| `src/lib/content/curriculum.ts` | The 15 units. Each lesson, mission, story and writing task belongs to one |
| `src/lib/study/`, `src/components/study/` | Lesson practice, writing checks and AI writing feedback |
| `src/lib/memory/` | Tutor briefing (retriever) and post-session notes (synthesizer) |
| `src/lib/standards.ts` | Pass marks and skill levels; keep in step with `docs/STANDARDS.md` |
| `src/lib/content/residence.ts` | Portugal's language rules and the weekly plan, with sources |
| `src/lib/language/ptpt.ts` | Brazilian-form check, spoken and typed answer matching |
| `src/components/games/MissionGame.tsx` | The game UI all missions share |
| `src/lib/content/tiles.ts`, `src/lib/game/tiles.ts` | Solo memory, word pairs and dominoes at `/games`. A new deck, domino set or sentence chain is data |
| `src/lib/content/bank.ts`, `src/lib/game/rotation.ts` | Word and sentence bank for the games, and what comes up next. How to add a pack: `docs/BANK.md` |
| `src/lib/content/pictures.ts` | The picture for each word in those games |
| `src/components/games/tiles/` | Their screens |
| `src/components/session/` | Session runner and its steps |
| `src/lib/compete/` | Games, ratings, leagues, streaks, points and pledges: plain functions, no database |
| `src/app/compete/`, `src/components/compete/` | Games, leaderboards, pods, coin goals and badges |
| `src/lib/content/badges.ts`, `trivia.ts` | Badge list; trivia, each question tied to a fact in `facts.ts` |
| `src/lib/ai/prompts/app-guide.ts` | What the app assistant knows. Update it when a screen changes |
| `src/app/actions.ts` | Validated server actions |
| `src/app/auth-actions.ts` | Login, signup, password and account deletion |
| `src/lib/translate.ts` | Translator, with a second try when Brazilian forms turn up |
| `src/components/brand/marks.tsx` | Both logos. After a change, run `node scripts/make-icons.mjs` |

## Design
Kiosk green, tram yellow, tile blue. Barlow Condensed for boards and headings, Atkinson Hyperlegible for text. Sentence case, plain verbs. The menu board that flips in row by row is the one flourish; keep the rest quiet.
