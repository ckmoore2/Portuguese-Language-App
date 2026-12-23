/**
 * What Portugal asks for, and how to study for it. General information, never advice about one person's case.
 * The app never asks for or stores anyone's immigration status: the learner reads the list and picks their own row.
 */

/** Date every legal and exam source below was last read. The nationality rules change on 1 January 2027. */
export const RULES_CHECKED_ON = "2026-12-21";

interface Source {
  label: string;
  url: string;
}

export interface ResidenceStep {
  id: string;
  title: string;
  /** Short answer first. */
  needs: string;
  detail: string;
  sources: readonly Source[];
}

const LAW_23_2007 = "https://pgdlisboa.pt/leis/lei_print_articulado.php?nid=920&tabela=leis";

export const RESIDENCE_STEPS: readonly ResidenceStep[] = [
  {
    id: "visa",
    title: "Residency visa",
    needs: "No Portuguese test listed",
    detail: "The official visa portal lists no language proof for its residency visas, including passive income, remote work, study and family visas.",
    sources: [{ label: "Visa portal: required documents", url: "https://vistos.mne.gov.pt/en/national-visas/necessary-documentation/residency" }],
  },
  {
    id: "temporary",
    title: "Temporary residence permit",
    needs: "No Portuguese test in the general rules",
    detail: "The general conditions for getting and renewing a temporary permit don't mention language. Family reunification is different; see the next row.",
    sources: [{ label: "Law 23/2007, articles 77 and 78", url: LAW_23_2007 }],
  },
  {
    id: "family",
    title: "Permit through family reunification",
    needs: "Portuguese training after the permit",
    detail: "Since October 2025, family members must take Portuguese training, and renewal depends on showing it. We found no published level, course length or test.",
    sources: [{ label: "Law 61/2025, article 101", url: "https://diariodarepublica.pt/dr/detalhe/lei/61-2025-941547426" }],
  },
  {
    id: "permanent",
    title: "Permanent or EU long-term residence",
    needs: "Basic Portuguese. Aim for A2",
    detail: "You can apply after five years. The law says “basic Portuguese” without naming a level. A2 is the level written into the rules for state-run courses, so it's the safe target. School certificates and exam certificates are also on the list.",
    sources: [
      { label: "AIMA: permanent residence", url: "https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o" },
      { label: "AIMA: long-term resident status", url: "https://aima.gov.pt/pt/viver/aquisicao-do-estatuto-de-residente-de-longa-duracao-erld-art-125-o" },
      { label: "Ordinance 183/2020, article 11", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/portaria/2020-139547347-139547419" },
    ],
  },
  {
    id: "citizenship",
    title: "Citizenship by residence",
    needs: "A2 Portuguese, plus civic knowledge",
    detail: "Since May 2026, US citizens need ten years of legal residence. Time spent waiting for a first permit no longer counts under the old rule. You also have to show knowledge of Portuguese culture, history, rights and duties. New rules start on 1 January 2027, and the details of the new tests weren't published when we checked.",
    sources: [
      { label: "Organic Law 1/2026", url: "https://diariodarepublica.pt/dr/detalhe/lei-organica/1-2026-1123539996" },
      { label: "Decree-Law 234/2026", url: "https://diariodarepublica.pt/dr/detalhe/decreto-lei/234-2026-1206154012" },
      { label: "Ordinance 176/2014: the A2 level", url: "https://diariodarepublica.pt/dr/detalhe/portaria/176-2014-56727877" },
      { label: "CAPLE: common questions", url: "https://caple.letras.ulisboa.pt/pagina/2/faq" },
    ],
  },
];

export const CIPLE_URL = "https://caple.letras.ulisboa.pt/exame/2/ciple";

/** Each part of the A2 exam beside the practice that prepares for it, gaps included. */
export const EXAM_PARTS = [
  { part: "Reading and writing", weight: 0.45, inApp: "Reading rounds, picture rounds, stories and short messages to write. Lessons and recall practice typing.", gap: "Longer texts, a real form, and a person marking your writing" },
  { part: "Listening", weight: 0.3, inApp: "Listening rounds with the words hidden", gap: "Longer recordings with several speakers" },
  { part: "Speaking", weight: 0.25, inApp: "Speaking rounds, lessons and tutor role-play", gap: "Talking with an examiner and another candidate" },
] as const;

export interface WeeklyHabit {
  title: string;
  what: string;
  why: string;
  source: Source;
}

/** The learner's version of docs/LEARNING-PLAN.md. */
export const WEEKLY_PLAN: readonly WeeklyHabit[] = [
  {
    title: "Most days: one session",
    what: "Start with quick recall, then the lesson and games. Four short days beat one long one.",
    why: "Across 48 experiments, spreading language practice out beat cramming, and the lead grew on later tests.",
    source: { label: "Kim and Webb, 2022", url: "https://onlinelibrary.wiley.com/doi/full/10.1111/lang.12479" },
  },
  {
    title: "Every recall: answer before you look",
    what: "Say it, type it, then check. Getting it wrong first is fine.",
    why: "Pulling a word from memory keeps it far better than reading it again, once a few days have passed.",
    source: { label: "Karpicke and Roediger, 2008", url: "https://science.sciencemag.org/content/319/5865/966.abstract" },
  },
  {
    title: "Twice a week: repeat a mission",
    what: "Replay one from an earlier day with the words hidden. Say your lines faster than last time.",
    why: "Doing the same speaking task again improves how well people speak.",
    source: { label: "Task repetition meta-analysis, 2025", url: "https://www.sciencedirect.com/science/article/pii/S0346251X25002787" },
  },
  {
    title: "Once a week: use it for real",
    what: "Do one “Try it in real life” task, or talk with someone who speaks Portuguese.",
    why: "Conversation practice builds speaking. App studies often leave speaking and writing untested.",
    source: { label: "Dialogue practice meta-analysis, 2022", url: "https://research.dial.uclouvain.be/server/api/core/bitstreams/d2ffb17c-4548-4202-8567-8d3a15aadc22/content" },
  },
  {
    title: "Once a week: watch something from Portugal",
    what: "Watch a short clip with Portuguese captions, then again without them.",
    why: "Captions in the language you're learning help with new words and with following the video.",
    source: { label: "Kurokawa, Hein and Uchihara, 2025", url: "https://onlinelibrary.wiley.com/doi/full/10.1111/lang.12697" },
  },
];
