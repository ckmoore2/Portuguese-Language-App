# Handoff, 21 December 2026

## Built
- Onboarding: region, goals, level, timeline, learning style
- Session rotation: recall, lesson, game, fact, **break**, then story or role-play, game, fact
- Four missions on one engine: Cascading Café (menu), Next Stop (tickets), Finding Home (apartment), At the Pharmacy
- All six activities from the brief, in every mission
- Tutor with memory, a notes page where the learner can delete what it knows, and a sources page
- Database schema, migrations, sign-in by email link, API routes

## Checked
85 automated tests, typecheck, lint and production build pass.

20 Playwright tests (10 at phone width, 10 at desktop) cover onboarding, full sessions with the break, all four missions, speaking rounds with a fake microphone, a blocked microphone, and a device with no voice from Portugal. They need Google Chrome installed. Quick recall was checked by hand with backdated cards; it has no browser test.

## Not checked yet
- The tutor chat screen has not been used in a browser. It needs an AI key.
- Browser tests ran in Chrome only, not in Safari or on a real phone.
- No live call has been made to Azure, OpenAI, Claude, Gemini or Supabase.
- Most of the Portuguese was written by an AI. 12 word-list entries were confirmed in published sources. Lessons and stories were not reviewed line by line. **A native speaker from Portugal should review everything before anyone relies on it.**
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
6. Before opening sign-ups: move the rate limiter in `src/lib/api/guard.ts` to a shared store, and write a privacy policy. Learners in Portugal are covered by GDPR.
7. Then add content: more lessons and stories, and missions for a government office visit and making friends (both are goals with no mission of their own).

## Known limits
- Reloading mid-session restarts the session. Finished games are saved.
- The 65-point speaking pass mark in `SpeakingPad.tsx` is a guess. Tune it with real recordings.
- Phases advance by finished missions, not sessions. A session has two, so phase 2 starts during the second session.
- Vitest 5 does not list Node 25 as supported. Tests pass on it with a warning; Node 24 is the safe choice.
- `npm audit` reported 4 moderate advisories when the dev tools were installed. Review them; don't run `npm audit fix --force` blindly.
