# Handoff, 22 December 2026

## New on 22 December
- Rumo is now Mercury 3 Nine, by Zodiac Gemini, with its own icon and an installable web app
- Opening screens (app, then company), then login or signup with a password, plus email links and password reset
- Profile, settings, data download and account deletion
- A translator between English and European Portuguese
- Privacy, terms and accessibility pages. What the law asks for and what's still open: `docs/COMPLIANCE.md`

The translator has not been run with a real AI model, and login has not been run against a real Supabase project.

### Lessons from A1 to A2, also 22 December
- **Lessons** (`/learn`): 14 units, each with lessons, a mission, a story and a writing task. 36 lessons, 14 stories, 14 writing tasks and 14 missions in all
- **Listen, then repeat** plays a phrase, then opens the microphone. It covers every example line in a lesson and the "say the item" rounds in missions
- Four lessons on word patterns (*-ção*, *-dade*, *-mente*), look-alikes and *num/pelo*, added 23 December. They are listed as `addedLater` in `curriculum.ts`, so they come up in the session without undoing a finished unit
- **Say it three times** (`/learn/aloud/[unit]`): one message in 60, 45 and 30 seconds. Optional, not scored, recordings never leave the browser. Adapted from Paul Nation's 4/3/2 activity; our shorter version is untested
- Every lesson ends with four exercises: choose, put in order, type. A clue after the first miss, the answer after the second
- The session follows results: next unmet lesson, the unit's mission, then a mission from the learner's goals (`src/lib/session/path.ts`)
- Writing is checked on the device. With an AI key, `/api/writing` gives clues first and a correction after a change. Text is never saved
- The tutor knows the current unit, asks for a try first, and gives a clue before a fix
- One new table, `study_results`, in `drizzle/0005_study_results.sql`. Run `npm run db:migrate` on any hosted database
- People who already used the app keep mission results, but lessons start unmet because the old version didn't score them

Topics and grammar points were compared with public outlines. No course text, audio or word list was copied. An AI wrote the Portuguese and a second AI pass corrected it; **no native speaker has read it**. Writing feedback has not been run with a real AI model. Results comparable to a taught course have not been tested.

### Games and competing, also 22 December
- **Compete** (optional): seven games. Sprint (60 seconds), trivia, a tram board game, pairs, a word puzzle, hangman, and a speaking trial with tongue twisters
- On your own, 1 on 1, random groups of 4, 6 or 8, or friends with a code. Level and language direction for the sprint. Ranked sprints change an Elo rating and earn weekly league points (Bronze, Silver, Gold)
- Leaderboards: all practice on one scale, league, rating, and one per game
- Daily points and streaks, 16 badges, study pods with a shared streak, voice check-ins and a story relay, and coin goals
- The tutor page now also has an app assistant and 20 Questions
- Database: ten new tables in `drizzle/0003_compete.sql`, and `matches.leavers` in `drizzle/0004_match_leavers.sql`

How it stays fair: the server picks questions, keeps time and scores every game. The browser never gets an answer early. Everyone in a match gets the same questions, and people don't need to be online together.

| The brief asked for | Built instead | Reason |
| --- | --- | --- |
| Voice clips posted to the pod | The pod sees "checked in" | The app doesn't store recordings |
| A chat thread for word games | Shared puzzles, six ready-made phrases, and the pod story | Open chat between strangers needs moderation nobody is doing yet |
| Live head-to-head duels | Same questions, played within 24 hours. Scores update when you answer | Works with few players and on serverless hosting |
| Coins won from the pot | Play coins with no value | Keeps it away from gambling law. See `docs/COMPLIANCE.md` |
| Speed for everything | Only the sprint is ranked | Speaking and grammar need time |

Not checked: two real people playing over the internet, live speech scoring, the assistant, 20 Questions and the story check with a real AI model. No native speaker has reviewed the phrases, daily questions or tongue twisters.

Known gaps:
- **All practice** counts results reported by the browser (capped at 300 points a day), so a determined person can inflate it. Matches are scored on the server, and pauses over 15 seconds earn nothing extra.
- Someone who leaves the games and rejoins starts again at a rating of 1000. Their open matches count as losses, so the other player still gets the win.
- Ranked listening questions need a voice from Portugal. The app won't start one on a device without it, but someone can still open a ranked match there after a warning.
- Someone with two accounts could see a match's questions on one and play on the other.
- Results settle when someone opens a page, because there's no scheduled job. Nothing is lost, but a quiet day settles late.
- Pods have no report or remove-member button.

## Built
- Onboarding: region, goals, level, timeline, learning style
- Session rotation: typed recall, lesson, game, fact, **break**, then lesson or story, game or tutor, exit check, fact
- Fourteen missions on one engine (`src/lib/content/missions.ts`)
- Standards for missions, sessions, skills and words (`docs/STANDARDS.md`), and a study plan (`docs/LEARNING-PLAN.md`)
- A Your progress page: skill levels, next steps, what Portugal asks for, the A2 exam beside the app, and free ways to learn elsewhere
- All six activities from the brief, in every mission
- Tutor with memory, a notes page where the learner can delete what it knows, and a sources page
- Database schema, migrations, accounts, API routes

## Checked
312 automated tests, typecheck, lint and production build pass.

88 Playwright tests (44 at phone width, 44 at desktop) cover the games, accounts, onboarding, full sessions with the break and exit check, all fourteen missions, the Lessons section, the progress page, speaking rounds with a fake microphone, a blocked microphone, and a device with no voice from Portugal. They need Google Chrome installed. Quick recall uses the same screen as the exit check but has no browser test with backdated cards.

GitHub Actions runs the unit tests, typecheck, lint and build on every pull request and on pushes to `main` (`.github/workflows/ci.yml`). It needs no keys. The Playwright tests still run by hand.

## Not checked yet
- The tutor chat screen has not been used in a browser. It needs an AI key.
- Browser tests ran in Chrome only, not in Safari or on a real phone.
- No live call has been made to Azure, OpenAI, Claude, Gemini or Supabase.
- Most of the Portuguese was written by an AI. 109 of 151 word-list entries have a published source, though some sources confirm only the main word. Lessons, stories and writing tasks had an AI review, not a human one. **A native speaker from Portugal should review everything before anyone relies on it.**
- The four newest missions, two newest lessons and their art need the same review. *Tradução certificada*, *dores nas costas*, *um pão* and *tirar fotografias* have no dictionary page recorded.
- The 80% standard and the 60-point speaking mark are product choices with reasons, not validated cutoffs. No one has compared them with real CIPLE results.
- Accent notes in `regions.ts` have no source yet.

## Where the build differs from the brief, and why
| Brief or Google's notes | Built instead | Reason |
| --- | --- | --- |
| Azure phoneme-level scoring for pt-PT | Overall and word-level scores | Microsoft's how-to page lists phoneme names, syllables and prosody for en-US only. Other locales get phoneme scores without saying which phoneme. |
| Azure pronunciation assessment supports pt-PT | Assumed, not proven | Microsoft's language page appears to list it, but the exact table wouldn't open. One real call settles it. |
| Whisper API | `gpt-transcribe` as backup | OpenAI shuts down `whisper-1` on 26 February 2027. It also takes only `pt`, so it can't be told to expect Portugal. |
| Swap chat models without re-indexing | True for chat models | Changing the *embedding* model does require re-embedding. Rows record their model. |
| Five tables | Six | `review_cards` holds spaced recall. |
| Five event types | Six | `recognition_miss` covers reading and listening mistakes. |
| ElevenLabs as an option | Not built | It fits behind `SpeechSynthesizer` in `tts.ts`. |
| *pastéis de Belém* on Lisbon menus | *pastel de nata* | It's the general name for the tart; Belém refers to one bakery's. |

Dictionary corrections already made: *tosta-mista* takes a hyphen, and a one-way ticket is *bilhete só de ida* (*bilhete simples* means an ordinary ticket).

## Next tasks, in order
1. Done 21 December 2026. ~~Click through onboarding, a full session and all four missions in a browser at phone and desktop widths. Use a fake microphone. Fix what breaks, and add Playwright tests for the main path.~~
2. Add Azure keys. Write `scripts/check-speech.ts`: synthesize a pt-PT sentence as 16 kHz WAV, send it through `assess()`, and print the score. This confirms pt-PT assessment works.
3. Add an AI key. Test the tutor, the journal and note saving. Read 20 replies for Brazilian forms.
4. Send the word list, lessons, stories and accent notes to a native reviewer from Portugal. Update `checkedAt`.
5. Connect Supabase, run migrations, and test sign-in with two accounts to confirm neither can see the other's data.
6. Before opening sign-ups: move the rate limiter in `src/lib/api/guard.ts` to a shared store, and close the open items in `docs/COMPLIANCE.md`.
7. In January 2027, re-read the residence sources in `src/lib/content/residence.ts`. New nationality rules start on 1 January. Re-check `src/lib/content/free-resources.ts` too: AIMA's free course was down for maintenance on 22 December, so remove its `notice` once it opens.
8. Then add longer listening with several speakers, and longer texts. These are the biggest gaps left between the app and the A2 exam.

## Known limits
- Reloading mid-session restarts the session. Finished games are saved.
- The 60-point speaking mark in `standards.ts` comes from Microsoft's default. Tune it with real recordings.
- Session results show at the end and aren't saved. Mission results and word reviews are.
- Phases advance by finished units (1, 4 and 9), not by missions played.
- Vitest 5 does not list Node 25 as supported. Tests pass on it with a warning; Node 24 is the safe choice.
- `npm audit` reported 4 moderate advisories when the dev tools were installed. Review them; don't run `npm audit fix --force` blindly.
