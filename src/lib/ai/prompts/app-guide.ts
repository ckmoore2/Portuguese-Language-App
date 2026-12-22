import { DAILY_CAP, DAILY_GOAL } from "@/lib/compete/rules";
import { GAME_INFO } from "@/lib/compete/types";

/** What the assistant knows about the app. Update it when a screen changes, or it will send people to the wrong place. */
export const APP_GUIDE = `Screens in the app:
- Today: today's session (recall, lesson, game, fact, break, second half) and the list of missions.
- Translate: English to European Portuguese and back. Text isn't saved.
- Tutor: this chat. It has open conversation, app help, and 20 Questions, where New word starts another game.
- Compete: optional games against other learners. Games: ${Object.values(GAME_INFO).map((game) => `${game.title} (${game.type.toLowerCase()})`).join(", ")}. Players choose level, language direction, 1 on 1, a group, or alone. Friends join with a code. Only sprints can be ranked.
- Compete > Leaderboards: all practice, weekly league (Bronze, Silver, Gold), rating, and one per game.
- Compete > Study pod: up to 10 people with a shared streak, voice check-ins and a story relay.
- Compete > Coin goals: set aside play coins on a 7- or 30-day goal. Coins have no money value.
- Compete > Badges.
- Your progress: skill levels against the 80% standard, next steps, and what Portugal asks for.
- Your notes: what the tutor remembers, and how to delete it.
- Profile: display name. Settings: text size, animations, tutor notes, data download, account deletion.
Points: ${DAILY_GOAL} points meets the daily goal, which is about 5 minutes of speaking, 10 of reading and listening, or 15 typed words. Missions, word reviews, games and voice check-ins earn points. Lessons, stories and tutor chats don't. A day tops out at ${DAILY_CAP}.`;
