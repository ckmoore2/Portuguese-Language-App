import type { Lesson } from "./lessons";

export interface LoomCard {
  id: string;
  pt: string;
  en: string;
  tip: string;
  kind: "particle" | "cognate";
}

export interface SoundRule {
  written: string;
  sound: string;
  example: string;
  cue: string;
}

export interface ContractionRow {
  base: string;
  meaning: string;
  definite: string;
  indefinite: string;
  note: string;
  speak: string;
}

export interface CognateRule {
  enSuffix: string;
  ptSuffix: string;
  enExample: string;
  ptExample: string;
  cue: string;
}

export interface FalseFriend {
  pt: string;
  means: string;
  trap: string;
  /** The dictionary page that was read to confirm the meaning. */
  checkedAt?: string;
}

export const SOUND_FILTER: readonly SoundRule[] = [
  { written: "Unstressed o", sound: "[u]", example: "momento", cue: "Often sounds like English “oo” (mu-MEN-tu)." },
  { written: "Unstressed e", sound: "[ɨ] or dropped", example: "diferente", cue: "Shortens to a faint vowel or disappears between consonants (dif-RENT)." },
  { written: "Word-final s / z", sound: "[ʃ]", example: "artes, voz", cue: "Sounds like “sh” before a pause or voiceless consonant (AR-tɨʃ)." },
  { written: "Word-final -ção", sound: "[sɐ̃w̃]", example: "informação", cue: "Stressed. Start with “ow” as in “cow” and let the air go through your nose. Don’t close with an n." },
];

export const CONTRACTIONS: readonly ContractionRow[] = [
  { base: "de", meaning: "of / from", definite: "do / da", indefinite: "dum / duma", note: "With o and a it normally joins: do, da. De um and dum are both correct. A few set words drop the vowel, as in d’água.", speak: "do, da, dum, duma, d’água" },
  { base: "em", meaning: "in / on / at", definite: "no / na", indefinite: "num / numa", note: "Standalone em is nasal [ɐ̃j̃]; no/na are [nu]/[nɐ]; num has a nasal u ([nũ]), and numa is [numɐ]. Em um is also correct.", speak: "no, na, num, numa" },
  { base: "a", meaning: "to / at", definite: "ao / à", indefinite: "—", note: "ao sounds close to “ow”; à is an open [a].", speak: "ao, à" },
  { base: "por", meaning: "by / through / for", definite: "pelo / pela", indefinite: "—", note: "pelo often compresses to p’lu in quick speech.", speak: "pelo, pela" },
  { base: "com", meaning: "with", definite: "—", indefinite: "—", note: "Joins pronouns: comigo, contigo, connosco.", speak: "comigo, contigo, connosco" },
];

export const COGNATE_RULES: readonly CognateRule[] = [
  { enSuffix: "-tion", ptSuffix: "-ção (f.)", enExample: "nation / information", ptExample: "nação / informação", cue: "Stress the final nasal -ção." },
  { enSuffix: "-ty", ptSuffix: "-dade (f.)", enExample: "city / reality", ptExample: "cidade / realidade", cue: "Final -de reduces to [dɨ]." },
  { enSuffix: "-ly", ptSuffix: "-mente", enExample: "naturally / simply", ptExample: "naturalmente / simplesmente", cue: "Final -te reduces to [tɨ]." },
  { enSuffix: "-ble", ptSuffix: "-vel", enExample: "possible / visible", ptExample: "possível / visível", cue: "Final -l is a dark, velar [ɫ]." },
  { enSuffix: "-ous", ptSuffix: "-oso / -osa", enExample: "famous / curious", ptExample: "famoso / curiosa", cue: "Stressed o is closed [o] in -oso and open [ɔ] in -osa." },
  { enSuffix: "-ist / -ism", ptSuffix: "-ista / -ismo", enExample: "artist / realism", ptExample: "artista / realismo", cue: "-ismo ends in [iʒmu] (s sounds like zh)." },
  { enSuffix: "-ate (verb)", ptSuffix: "-ar", enExample: "create / activate / separate", ptExample: "criar / ativar / separar", cue: "Stress falls on the final -ar." },
];

export const FALSE_FRIENDS: readonly FalseFriend[] = [
  { pt: "puxar", means: "to pull", trap: "Not “push”.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/puxar" },
  { pt: "pasta", means: "folder / briefcase (or paste)", trap: "For pasta food, say massa." },
  { pt: "constipado", means: "having a cold", trap: "Not “constipated”.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/constipado" },
];

export const LOOM_CARDS: LoomCard[] = [
  ["na", "na pasta", "in the folder", "em + a → na ([nɐ]). For a masculine noun, em + o → no ([nu]). Standalone em is nasal [ɐ̃j̃]. Pasta here means folder."],
  ["mas", "mas", "but", "Before a pause, the final s often sounds like sh ([mɐʃ]). Listen again before a vowel in the passage."],
  ["ainda", "ainda não", "not yet / still not", "Put ainda before não to say that something still hasn’t happened."],
  ["se", "se", "if", "The unstressed e can be very short ([sɨ]). Se introduces a condition here."],
  ["com", "comigo", "with me", "Com combines with pronouns. Compare comigo, contigo (with you) and connosco (with us, EP spelling)."],
  ["de", "do Porto", "from Porto", "de + o → do. Compare da estação (de + a), and dum / duma (de + um / uma), where de um is also correct."],
  ["a", "à estação", "to the station", "a + a → à (open [a]). Compare ao café (a + o, close to “ow”)."],
  ["por", "pela cidade", "through the city", "por + a → pela. Compare pelo parque (por + o), which often reduces to p’lu."],
  ["e", "tu e eu", "you and I", "The conjunction e usually sounds like a short ee ([i])."],
  ["ou", "hoje ou amanhã", "today or tomorrow", "Ou offers a choice. Listen for a single rounded vowel ([o])."],
  ["porque", "porque chove", "because it’s raining", "Porque introduces a reason. The final -que reduces to a short [kɨ]."],
  ["que", "acho que sim", "I think so", "Que links the thought to what follows. Its vowel can nearly disappear ([kɨ])."],
  ["tambem", "eu também", "me too", "The stress falls on the nasal final syllable of também."],
  ["ja", "já chegou", "it’s already arrived", "Contrast já with ainda não (not yet)."],
  ["num", "numa loja", "in a shop", "em + uma → numa ([numɐ]). Compare num livro (em + um, nasal u [nũ])."],
  ["sem", "sem açúcar", "without sugar", "Sem ends in a nasal sound. Compare com açúcar (with sugar)."],
  ["para", "para ti", "for you", "Use ti after para when speaking informally to one person."],
  ["quando", "quando chegar", "when I arrive", "For a future arrival, use the future subjunctive. Here it looks like the infinitive."],
  ["me", "dá-me", "give me", "In neutral statements and positive commands, Portugal puts the pronoun after the verb with a hyphen (dá-me, vejo-o). Negation pulls it forward (não me dês, não o vejo)."],
  ["estar", "estou a falar", "I’m speaking", "For an action in progress in Portugal, use estar + a + infinitive."],
].map(([id, pt, en, tip]) => ({ id: "loom:" + id, pt, en, tip, kind: "particle" as const }));

const cognates = [
  ["informação", "information", "Many -tion words end in -ção (feminine). Stress the nasal ending [sɐ̃w̃]. Compare nação (nation) and solução (solution)."],
  ["normalmente", "normally", "Many adverbs in -ly use -mente. Compare rapidamente (quickly) and simplesmente (simply). Listen for the faint final [tɨ]."],
  ["realidade", "reality", "Look for -ty → -dade (feminine). Compare cidade (city). Final -de reduces to [dɨ]."],
  ["possível", "possible", "Look for -ble → -vel. Compare visível (visible). The accent marks the stressed vowel, and final -l is dark [ɫ]."],
  ["curioso", "curious", "Some -ous adjectives end in -oso or -osa. Compare famosa (famous). Stressed o is closed [o] in -oso and open [ɔ] in -osa."],
  ["artista", "artist", "Many -ist words end in -ista. The article changes in o artista and a artista."],
  ["realismo", "realism", "Look for -ism → -ismo, ending in [iʒmu] (voiced s like zh, reduced final o)."],
  ["criar", "to create", "Some English verbs in -ate have relatives in -ar. Compare ativar (to activate) and separar (to separate). Stress the final -ar."],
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
