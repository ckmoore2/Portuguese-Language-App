import { DAILY_CAP, DAILY_GOAL } from "@/lib/compete/rules";
import { GAME_INFO } from "@/lib/compete/types";
import { UNITS } from "@/lib/content/curriculum";
import { FREE_RESOURCES } from "@/lib/content/free-resources";

/** What the assistant knows about the app. Update it when a screen changes, or it will send people to the wrong place. */
export const APP_GUIDE = `Screens in the app:
- Today: the unit you're on, today's session (recall, lesson with practice, game, fact, break, second half) and the list of missions.
- Lessons: ${UNITS.length} units from A1 to A2 (${UNITS.map((unit) => unit.title).join(", ")}). Each has lessons, a story, a writing task, a timed speaking task and a mission. Everything is open at any time. A unit is finished when each lesson's practice and its mission reach 80%. Lessons marked extra don't hold a unit back. ${UNITS.filter((unit) => unit.optionalOncePast).map((unit) => unit.title).join(", ")} comes first for new A0 and A1 learners, and turns optional and leaves the daily session once a later unit is finished or has had enough tries. After three tries the session moves on and the unit says Come back to this.
- Lessons also offers Find a starting point (up to five questions, no profile change), Ready for review when lessons are due, and eight optional B1–C2 workshops with readings, spoken challenges, writing practice and a scored review per level. Workshops are not full courses or certificates.
- Games: solo practice with cards and tiles. No points and no need to join anything. Memory turns over playing cards: spades are Portuguese and diamonds are English, and both cards of a pair show the same picture. Words only is harder, and Sound says the Portuguese instead of showing it. Word pairs joins amber Portuguese tiles to jade English ones, with no clock or as a 60-second sprint. Dominoes lays tiles so each join is correct grammar, as an endless line or one sentence. Fresh words and Fresh sentences deal from a bank that gets new packs on set dates. Words due for another look come first, with a few new ones. In Word pairs without the clock, a miss comes back tomorrow, a word the learner knows waits longer, and harder packs open as words stick. Memory only moves a word to the next day, and the sprint isn't saved. Other decks come from every mission, plus patterns, opposites, two-part words, verbs and words that fool you. In Word pairs, a mission word missed twice comes back in review if the learner has already met it.
- The Loom of Language is on Today and Lessons. Start Loom practice for seven audio-first cards, a reference with the sound-to-spelling filter, preposition contractions, cognate suffix rules and false friends, shadowing, three original sentences, optional timed retellings (60, 45, 30 seconds) and a scored check. The retellings are private and unrecorded. When asked to teach it, ask for one new sentence using a connector and a cognate, then vary the situation.
- Listen, then repeat: in lessons and in missions where the learner says a word on screen. It plays the phrase, then opens the microphone.
- Speaking tasks, under each unit in Lessons: the learner says one message three times, in 60, 45 and 30 seconds, and compares the first and last recording. It is optional, not scored and not part of the daily session. The recordings stay in the browser.
- Writing tasks: a check on the device looks for each part of the message. The AI gives clues first and a corrected version after a change. The text isn't saved.
- Translate: English to European Portuguese and back. Text isn't saved.
- Tutor: this chat. It has open conversation, app help, and 20 Questions, where New word starts another game.
- Compete: optional games against other learners. Games: ${Object.values(GAME_INFO).map((game) => `${game.title} (${game.type.toLowerCase()})`).join(", ")}. Players choose level, language direction, 1 on 1, a group, or alone. Friends join with a code. Only sprints can be ranked.
- Compete > Leaderboards: all practice, weekly league (Bronze, Silver, Gold), rating, and one per game.
- Compete > Study pod: up to 10 people with a shared streak, voice check-ins and a story relay.
- Compete > Coin goals: set aside play coins on a 7- or 30-day goal. Coins have no money value.
- Compete > Badges.
- Your progress: skill levels against the 80% standard, next steps, what Portugal asks for, and Free ways to learn: ${FREE_RESOURCES.map((resource) => `${resource.title} (${resource.goodFor.toLowerCase()}${resource.notice ? `; ${resource.notice.toLowerCase().replace(/\.$/, "")}` : ""})`).join(", ")}.
- Your notes: what the tutor remembers, and how to delete it.
- Profile: display name. Settings: text size, animations, tutor notes, data download, account deletion.
Points: ${DAILY_GOAL} points meets the daily goal, which is about 5 minutes of speaking, 10 of reading and listening, or 15 typed words. Missions, word reviews, Compete games and voice check-ins earn points. Lessons, stories, the solo card and tile games and tutor chats don't. A day tops out at ${DAILY_CAP}.`;
