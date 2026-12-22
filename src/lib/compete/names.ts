import { shuffle } from "@/lib/game/engine";

/**
 * Public names are built from these lists, never typed, so nobody can put a real name, an insult or a
 * link on a leaderboard. Every noun is masculine, so every pairing agrees.
 */
const NOUNS = ["Galo", "Elétrico", "Azulejo", "Comboio", "Farol", "Golfinho", "Lince", "Barco", "Pinheiro", "Moinho", "Castelo", "Pastel"];
const ADJECTIVES = ["Azul", "Veloz", "Feliz", "Calmo", "Dourado", "Valente", "Verde", "Alegre", "Curioso", "Vermelho"];

export function suggestNames(random: () => number, count = 4): string[] {
  const nouns = shuffle(NOUNS, random);
  const adjectives = shuffle(ADJECTIVES, random);
  return Array.from({ length: count }, (_, i) => `${nouns[i]} ${adjectives[i]} ${100 + Math.floor(random() * 9900)}`);
}
export function isPublicName(name: string): boolean {
  const [noun, adjective, number, ...rest] = name.split(" ");
  return rest.length === 0 && NOUNS.includes(noun) && ADJECTIVES.includes(adjective) && /^[1-9]\d{2,3}$/.test(number ?? "");
}
