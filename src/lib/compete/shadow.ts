import { seededRandom, shuffle } from "@/lib/game/engine";

/** Traditional tongue twisters, each worded as on the page linked beside it. */
export const TWISTERS = [
  { text: "O rato roeu a rolha da garrafa do rei da Rússia.", source: "https://ensina.rtp.pt/artigo/o-rato-roeu-a-rolha" },
  { text: "O tempo perguntou ao tempo quanto tempo o tempo tem.", source: "https://ciberduvidas.iscte-iul.pt/artigos/rubricas/lusofonias/trava-lingua/1730" },
  { text: "A aranha arranha a jarra, a jarra arranha a aranha.", source: "https://ciberduvidas.iscte-iul.pt/artigos/rubricas/lusofonias/trava-lingua/1730" },
  { text: "Três pratos de trigo para três tigres tristes.", source: "https://radiocomercial.pt/noticia/5-trava-linguas-para-se-divertir-neste-dia-internacional" },
  { text: "O pai do Pedro prega um prego na parede do prédio.", source: "https://estrelaseouricos.sapo.pt/atividade/21-lengalengas-e-trava-linguas-para-se-apaixonar-pela-lingua-portuguesa" },
  { text: "Traga tinta em trinta taças.", source: "https://estrelaseouricos.sapo.pt/atividade/21-lengalengas-e-trava-linguas-para-se-apaixonar-pela-lingua-portuguesa" },
] as const;

/** Four lines, the same four for everyone in the match. */
export const shadowLines = (seed: number): string[] => shuffle(TWISTERS, seededRandom(seed)).slice(0, 4).map((line) => line.text);

/** One open question a day for the study pod check-in. Same question for the whole pod. */
export const PROMPTS = [
  { pt: "O que comeu hoje?", en: "What did you eat today?" },
  { pt: "De que é que gosta mais na sua cidade?", en: "What do you like most about your city?" },
  { pt: "O que vai fazer amanhã?", en: "What are you going to do tomorrow?" },
  { pt: "Como está o tempo hoje?", en: "What's the weather like today?" },
  { pt: "O que gosta de fazer ao domingo?", en: "What do you like doing on Sundays?" },
  { pt: "Porque está a aprender português?", en: "Why are you learning Portuguese?" },
  { pt: "O que costuma beber de manhã?", en: "What do you usually drink in the morning?" },
] as const;
export const promptFor = (day: string) => PROMPTS[Math.floor(Date.parse(day) / 86_400_000) % PROMPTS.length];
export const CHECK_IN_SECONDS = 15;
