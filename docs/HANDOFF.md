# Handoff, 22 December 2026

## New on 22 December
- Rumo is now Mercury 3 Nine, by Zodiac Gemini, with its own icon and an installable web app
- Opening screens (app, then company), then login or signup with a password, plus email links and password reset
- Profile, settings, data download and account deletion
- A translator between English and European Portuguese
- Privacy, terms and accessibility pages. What the law asks for and what's still open: `docs/COMPLIANCE.md`

The translator has not been run with a real AI model, and login has not been run against a real Supabase project.

### Lessons from A1 to A2, also 22 December
- **Lessons** (`/learn`): 15 units, each with lessons, a mission, a story and a writing task. 38 lessons, 15 stories, 15 writing tasks and 15 missions in all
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

### Pictures, avatars and a pattern unit, 23 December
- A new first unit, **Spot the patterns**, on sounds and word endings. New A0 and A1 learners start here. It is marked `optionalOncePast` in `curriculum.ts`: once a later unit is finished, or tried enough to move on, this one turns optional and stays out of the daily session
- Drawings for the regions, six missions, eight café items and four badge stamps, in `public/images/`. Paths are in `src/lib/content/assets.ts`
- Four built-in **avatars** on the profile page. Only the picture's name is stored, in `users.avatar`. Run `npm run db:migrate` on any hosted database (`drizzle/0006_user_avatar.sql`)

### Card and tile games, 23 December
- **Games** (`/games`) is solo practice: memory cards, word pairs and grammar dominoes. It merges four drafts that overlapped, so there's one word list, one set of rules and one page
- Decks: every mission's words for the learner's region, two pattern decks, and opposites, two-part words, verbs with their partners, and false friends
- Memory looks like playing cards (blue spades for Portuguese, red diamonds for English), Word pairs like mahjong tiles (amber rim for Portuguese, jade for English) and Dominoes like split dominoes. Every word and sentence has a picture in `src/lib/content/pictures.ts`
- Memory cards show a picture with the word, the word only, or sound. The same picture on both cards makes a pair easy to spot, so “Words only” is the harder setting. Word pairs has no clock unless the learner picks the 60-second sprint
- Dominoes has eleven pattern sets, starts on a different one each day, never runs out of moves, and has three sentences to build tile by tile with two that don't belong
- **Word and sentence bank** (`src/lib/content/bank.ts`): packs with a level and a start date, dealt by `rotation.ts`. Words due for another look come first, with a few new ones each time. Harder packs open once 60% of a level has stuck, and word pairs then add tiles that don't belong. Some packs are dated ahead, up to 25 January 2027, so write more before then: `docs/BANK.md`
- They earn no points. Bank results set when each word comes up again, in the same table as word reviews but never counted as progress on mission words. In the other decks only repeated misses are saved: a mission word already in review comes back tomorrow, and a missed pattern goes on the tutor's list. No new kind of data is stored
- Compete has its own Word Pairs and Dominoes, scored on the server
- No native speaker has reviewed the new sentences

### Desktop app, 23 December
- `npm run desktop-icon` builds a Mac app (`scripts/desktop-app/main.swift`) that starts the local server, shows it in its own window and stops it when the window closes
- It runs `next dev`, because local mode is blocked in production builds. It leaves alone a server you started in a terminal, and it won't show the browser tests' learner
- The window uses Apple's WebKit, the engine in Safari. Learning progress is the same as in a browser; text size and animation settings are kept separately
- WebKit can lose the first 0.8 seconds of a session's first recording, so `openMicrophone` waits for sound before the screen says it's recording
- Its log is `.data/desktop/server.log`. The app isn't notarized by Apple, so make it on each Mac instead of sending it to someone

### Games and competing, also 22 December
- **Compete** (optional): nine games. Sprint (60 seconds), trivia, a tram board game, pairs, word pairs, dominoes, a word puzzle, hangman, and a speaking trial with tongue twisters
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
- Fifteen missions on one engine (`src/lib/content/missions.ts`)
- Standards for missions, sessions, skills and words (`docs/STANDARDS.md`), and a study plan (`docs/LEARNING-PLAN.md`)
- A Your progress page: skill levels, next steps, what Portugal asks for, the A2 exam beside the app, and free ways to learn elsewhere
- All six activities from the brief, in every mission
- Tutor with memory, a notes page where the learner can delete what it knows, and a sources page
- Database schema, migrations, accounts, API routes

## Checked
376 automated tests, typecheck, lint and production build pass.

114 Playwright tests (57 at phone width, 57 at desktop) cover the Compete games, the solo card and tile games, accounts, onboarding, full sessions with the break and exit check, all fifteen missions, the Lessons section, the progress page, speaking rounds with a fake microphone, a blocked microphone, and a device with no voice from Portugal. They need Google Chrome installed. Quick recall uses the same screen as the exit check but has no browser test with backdated cards.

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

## Optional workshops and review

From Lessons, open **Find a starting point**. The first missed or skipped answer suggests practice. Five correct answers suggest a C2 workshop. This brief grammar check does not measure speaking or listening, change profile level or mark any unit complete.

Eight B1–C2 workshops use the same four exercises, listen-and-repeat controls and saved results as regular lessons. The daily path still covers A1–A2. Workshop levels are editorial estimates pending review by a European Portuguese teacher.

**Ready for review** shows up to three overdue lessons, earliest due first. The interval from the latest attempt is one day below the standard, three days for a pass and seven days for a perfect score. This uses the best saved score, so a later miss cannot shorten a previously earned interval. Vocabulary scheduling is independent. No migration is needed.

Run `npm run readiness` from the repository root to check hosted configuration and possible numbered copies. Missing account settings or suspected copies produce a nonzero exit. Local development still works. The command checks presence and basic formats. It expects the hosted configuration, a tutor and Azure scoring for a full release. It cannot verify credentials, provider responses or legal compliance. Compare flagged files before removing anything.

Before launch, verify hosted sign-in and account deletion with a test account, two-player matches on separate accounts, tutor feedback with a sample conversation and speech scoring with a consenting speaker. Run the full browser suite in a Chrome-capable environment. See COMPLIANCE.md for review items.

### Advanced practice and release checks

Each advanced level has two units and a separate scored review. Each unit tracks a passed grammar lesson, a completed reading and a submitted writing exercise. The spoken challenge is independent. Completion records participation in writing and reading, not a proficiency rating. The A1–A2 daily path and assessment profile stay unchanged. No new database schema is needed.

For one learner, run `npm run dev -- --hostname 127.0.0.1`. Use the local database and device voice. Keep the original `.env.local` and `.data` private. The live Google tutor check timed out after 30 seconds on 22 December 2026. No retry was sent. The offline tests exercise speech request formats and response handling only.

Before a hosted pilot, follow README's Supabase setup in a separate staging project. Build with the actual public settings, including the site origin without a trailing slash. The production build returns 503 for unavailable account-backed screens when the database or Supabase URL or publishable key is missing. It never enables the local learner. Public information pages remain accessible.

1. Run `npm run readiness`, check the production build and run the browser CI job. Verify email confirmation, sign-in and password reset using dedicated staging accounts.
2. In two independent browser profiles, opt in, create a private sprint and join it by code. Complete it in different orders. Check both results after refreshing, including rating changes only in ranked matches. Check a third account cannot view a private match. Verify leaderboard opt-out and account deletion with disposable test accounts.
3. With the operator's approval, test a short synthetic tutor turn and an Azure recording from a consenting adult. Check the voice is pt-PT and distinguish a pronunciation score from transcription. Record outcomes without recording participant content or secrets.
4. Have a teacher from Portugal review the examples, alternate answers, listening pace, readings and proposed levels in `src/lib/content/extensions.ts` and `src/lib/content/advanced.ts`. Review the advanced tasks with learners before advertising course coverage.
5. Assign the operational roles in COMPLIANCE.md. Confirm the public operator details and have the final notices and terms reviewed before opening registration.

### The Loom of Language

Today and Lessons link to `/learn/lesson/loom`. The starter session draws five connecting-word cards and two cognate cards from a bank of 28, then uses one passage for shadowing, three sentence prompts, optional 60/45/30-second retellings and a four-question check. The 20 minutes are a suggested pace. No microphone or AI key is required. Playback needs a Portugal voice on the device or the configured speech provider.

Self-ratings are saved after the seventh card. The existing review scheduler stores these under the `loom:` prefix, separate from mission recall and mastery counts. The final check uses the normal lesson score and review schedule. The learner's spoken responses are never captured. No schema change is needed for this module.
