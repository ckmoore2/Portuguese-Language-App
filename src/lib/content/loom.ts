import type { Lesson } from "./lessons";

export interface LoomCard {
  id: string;
  pt: string;
  en: string;
  tip: string;
  kind: "particle" | "cognate";
}

export const LOOM_CARDS: LoomCard[] = [
  ["na", "na pasta", "in the folder", "em + a → na. For a masculine noun, em + o → no. Pasta here means a folder."],
  ["mas", "mas", "but", "Before a pause, the final s often sounds like sh. Listen again before a vowel in the passage."],
  ["ainda", "ainda não", "not yet / still not", "Put ainda before não to say that something still hasn’t happened."],
  ["se", "se", "if", "The unstressed e can be very short. Se introduces a condition here."],
  ["com", "comigo", "with me", "Com combines with pronouns. Compare comigo and contigo (with you)."],
  ["de", "do Porto", "from Porto", "de + o → do. Compare da estação (de + a)."],
  ["a", "à estação", "to the station", "a + a → à. Compare ao café (a + o)."],
  ["por", "pela cidade", "through the city", "por + a → pela. Compare pelo parque (por + o)."],
  ["e", "tu e eu", "you and I", "The conjunction e usually sounds like a short ee."],
  ["ou", "hoje ou amanhã", "today or tomorrow", "Ou offers a choice. Listen for a single rounded vowel."],
  ["porque", "porque chove", "because it’s raining", "Porque introduces a reason. The first o is unstressed."],
  ["que", "acho que sim", "I think so", "Que links the thought to what follows. Its vowel can nearly disappear."],
  ["tambem", "eu também", "me too", "The stress falls on the nasal final syllable of também."],
  ["ja", "já chegou", "it’s already arrived", "Contrast já with ainda não (not yet)."],
  ["num", "numa loja", "in a shop", "em + uma → numa. Compare num livro (em + um)."],
  ["sem", "sem açúcar", "without sugar", "Sem ends in a nasal sound. Compare com açúcar (with sugar)."],
  ["para", "para ti", "for you", "Use ti after para when speaking informally to one person."],
  ["quando", "quando chegar", "when I arrive", "For a future arrival, use the future subjunctive. Here it looks like the infinitive."],
  ["me", "dá-me", "give me", "In an affirmative command, attach me with a hyphen. Compare não me dês."],
  ["estar", "estou a falar", "I’m speaking", "For an action in progress in Portugal, use estar + a + infinitive."],
].map(([id, pt, en, tip]) => ({ id: "loom:" + id, pt, en, tip, kind: "particle" as const }));

const cognates = [
  ["informação", "information", "Many -tion words end in -ção. Stress the nasal ending. Compare solution → solução."],
  ["normalmente", "normally", "Many adverbs in -ly use -mente. Compare rapidamente (quickly). Listen for the faint final e."],
  ["realidade", "reality", "Look for -ty → -dade. Compare cidade (city). These nouns are usually feminine."],
  ["possível", "possible", "Look for -ble → -vel. Compare visível (visible). The accent marks the stressed vowel."],
  ["curioso", "curious", "Some -ous adjectives end in -oso or -osa. Compare famosa (famous). Listen for the final o pronounced like oo."],
  ["artista", "artist", "Many -ist words end in -ista. The article changes in o artista and a artista."],
  ["realismo", "realism", "Look for -ism → -ismo. Listen to the s before m and the reduced final o."],
  ["criar", "to create", "Some English verbs in -ate have relatives in -ar. The stem can change. Compare decorar (to decorate or memorise)."],
];
for (const [pt, en, tip] of cognates) LOOM_CARDS.push({ id: "loom:" + pt, pt, en, tip, kind: "cognate" });

export const PASSAGE = [
  { pt: "A informação está na pasta, mas o sistema ainda não está a funcionar normalmente.", en: "The information is in the folder, but the system still isn’t working normally." },
  { pt: "Se o problema continuar, fala comigo na segunda-feira.", en: "If the problem continues, speak to me on Monday." },
];

export const LOOM: Lesson = {
  id: "loom",
  title: "The Loom of Language",
  pattern: "na · mas · ainda não · se · comigo",
  explanation: "Combine small connecting words with familiar word families to understand a new sentence.",
  examples: PASSAGE,
  practice: [
    { kind: "choose", prompt: "A solução está ___ pasta.", en: "The solution is in the folder.", answer: "na", wrong: ["no", "em"], rule: "Join em to the feminine definite article." },
    { kind: "choose", prompt: "O programa está ___ funcionar.", en: "The program is working.", answer: "a", wrong: ["de", "por"], rule: "Link estar to the infinitive for an action in progress." },
    { kind: "build", en: "Give me the information. (tu)", pt: "Dá-me a informação.", extra: ["me"], accept: [], rule: "In a positive command, attach the pronoun to the verb." },
    { kind: "type", en: "Speak to me on Monday. (tu, falar comigo)", pt: "Fala comigo na segunda-feira.", accept: ["Na segunda-feira, fala comigo."], rule: "Use the informal command, then com joined to the first-person pronoun." },
  ],
};

export interface LoomReview { itemId: string; dueAt: Date }

/** Oldest due first, then new cards, then the nearest upcoming cards for optional extra practice. */
export function loomDeck(rows: readonly LoomReview[], now: Date) {
  const due = new Map(rows.map(row => [row.itemId, row.dueAt.getTime()]));
  const priority = (card: LoomCard) => due.get(card.id) ?? now.getTime();
  const sorted = [...LOOM_CARDS].sort((a, b) => priority(a) - priority(b));
  return [
    ...sorted.filter(card => card.kind === "particle").slice(0, 5),
    ...sorted.filter(card => card.kind === "cognate").slice(0, 2),
  ];
}

export const ROUNDS = [60, 45, 30] as const;
