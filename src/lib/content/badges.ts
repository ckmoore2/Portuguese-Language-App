export interface BadgeStats {
  loginDays: number;
  loginStreak: number;
  goalStreak: number;
  finished: number;
  wins: number;
  gamesTried: number;
  wordsKept: number;
  skillsMet: number;
  checkIns: number;
  pledgesKept: number;
}
export interface Badge {
  id: string;
  title: string;
  how: string;
  stat: keyof BadgeStats;
  need: number;
}
/** A badge is a number to reach. New ones need only a line here. */
export const BADGES: readonly Badge[] = [
  { id: "first_day", title: "First day", how: "Open the app", stat: "loginDays", need: 1 },
  { id: "logins_7", title: "Seven days in", how: "Open the app on 7 days in a row", stat: "loginStreak", need: 7 },
  { id: "logins_30", title: "A month of visits", how: "Open the app on 30 days in a row", stat: "loginStreak", need: 30 },
  { id: "streak_3", title: "Three in a row", how: "Meet your daily goal 3 days running", stat: "goalStreak", need: 3 },
  { id: "streak_7", title: "Full week", how: "Meet your daily goal 7 days running", stat: "goalStreak", need: 7 },
  { id: "streak_30", title: "Full month", how: "Meet your daily goal 30 days running", stat: "goalStreak", need: 30 },
  { id: "kept_10", title: "Ten that stuck", how: "Remember 10 words over several weeks", stat: "wordsKept", need: 10 },
  { id: "kept_40", title: "Forty that stuck", how: "Remember 40 words over several weeks", stat: "wordsKept", need: 40 },
  { id: "skill_1", title: "Up to standard", how: "Bring one skill up to the 80% standard", stat: "skillsMet", need: 1 },
  { id: "skill_3", title: "All-rounder", how: "Bring speaking, listening and reading up to standard", stat: "skillsMet", need: 3 },
  { id: "game_1", title: "Game on", how: "Finish a game", stat: "finished", need: 1 },
  { id: "games_6", title: "Tried them all", how: "Finish 6 different games", stat: "gamesTried", need: 6 },
  { id: "win_1", title: "First win", how: "Win a match against someone", stat: "wins", need: 1 },
  { id: "win_10", title: "Ten wins", how: "Win 10 matches", stat: "wins", need: 10 },
  { id: "voice_7", title: "Speaking up", how: "Check in by voice on 7 days", stat: "checkIns", need: 7 },
  { id: "pledge_1", title: "Kept your word", how: "Finish a coin goal without missing a day", stat: "pledgesKept", need: 1 },
];
