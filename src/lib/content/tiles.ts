import type { CefrLevel, Region } from "@/lib/domain";
import { FALSE_FRIENDS, LOOM_CARDS } from "./loom";
import { itemsForRegion, MISSIONS } from "./missions";
import { PICTURES, type PictureName } from "./pictures";
import { createGameBatch, type WordItemInput } from "./tile-factory";

/**
 * The solo card and tile games. A deck, a domino set or a sentence chain is data: add one here and the games pick it up.
 * Compete has its own versions, scored on the server.
 */
export type TileGame = "memory" | "pairs" | "dominoes";

/* ---- Grammar dominoes ---- */

/** One end of a domino. Two ends join only when `fit` is the same. */
export interface DominoEnd {
  pt: string;
  en: string;
  fit: string;
}

export interface DominoSet {
  id: string;
  title: string;
  level: CefrLevel;
  /** What the learner builds, in one line. */
  goal: string;
  /** The lesson that explains the pattern, if there is one. */
  lesson?: string;
  /** Openings, such as "Estou na". They sit on the right half of a tile. */
  openings: readonly DominoEnd[];
  /** What can follow, such as "praia". They sit on the left half. Every opening must go with every ending of the same fit, and with no other. */
  endings: readonly DominoEnd[];
  /** Shown after a first miss. */
  clues: Readonly<Record<string, string>>;
}

const ends = (fit: string, list: Readonly<Record<string, string>>): DominoEnd[] => Object.entries(list).map(([pt, en]) => ({ pt, en, fit }));

/** Single source for illustrated cards, ceramic word-pair tiles, and the everyday nouns domino set. */
const ILLUSTRATED_ITEMS: readonly WordItemInput[] = [
  { id: "cafe", pt: "Café", en: "Coffee", clue: "In Portugal, um café usually means an espresso.", spoken: "café", fit: "m" },
  { id: "casa", pt: "Casa", en: "House", clue: "Feminine: a casa.", spoken: "casa", fit: "f" },
  { id: "manha", pt: "Manhã", en: "Morning", clue: "Final -nhã is nasal; de manhã means in the morning.", spoken: "manhã", fit: "f" },
  { id: "pao", pt: "Pão", en: "Bread", clue: "Masculine: o pão. Nasal -ão ending.", spoken: "pão", fit: "m" },
  { id: "sol", pt: "Sol", en: "Sun", clue: "Masculine: o sol. Listen for the dark final l.", spoken: "sol", fit: "m" },
  { id: "mar", pt: "Mar", en: "Sea", clue: "Masculine: o mar.", spoken: "mar", fit: "m" },
  { id: "livro", pt: "Livro", en: "Book", clue: "Masculine: o livro. Final o sounds like oo.", spoken: "livro", fit: "m" },
  { id: "chave", pt: "Chave", en: "Key", clue: "Feminine: a chave. Initial ch sounds like sh.", spoken: "chave", fit: "f" },
  { id: "eletrico", pt: "Elétrico", en: "Tram", clue: "European Portuguese for streetcar/tram (o elétrico).", spoken: "elétrico", fit: "m" },
  { id: "jardim", pt: "Jardim", en: "Garden", clue: "Masculine: o jardim. Final -im is nasal.", spoken: "jardim", fit: "m" },
];

const ILLUSTRATED_BATCH = createGameBatch({
  id: "illustrated",
  group: "Illustrated",
  title: "Everyday cards (Coffee, House, Morning)",
  goal: "Match ten watercolor Portuguese cards and ceramic tiles.",
  rightLang: "en",
  idPrefix: "illus",
  items: ILLUSTRATED_ITEMS,
  dominoes: {
    id: "everyday_nouns",
    title: "O or a: house, coffee, morning",
    level: "A1",
    goal: "Pair o or a with ten illustrated everyday words.",
    clues: {
      m: "Use o with one masculine word (o café, o pão, o sol, o elétrico).",
      f: "Use a with one feminine word (a casa, a manhã, a chave).",
    },
  },
}, PICTURES);

export const DOMINO_SETS: readonly DominoSet[] = [
  {
    id: "the_words",
    title: "O, a, os, as",
    level: "A1",
    goal: "Join each word for “the” to a noun it matches.",
    openings: [...ends("m", { o: "the" }), ...ends("f", { a: "the" }), ...ends("mp", { os: "the" }), ...ends("fp", { as: "the" })],
    endings: [
      ...ends("m", { mapa: "map", problema: "problem", sistema: "system", bilhete: "ticket" }),
      ...ends("f", { chave: "key", informação: "information", realidade: "reality", estação: "station" }),
      ...ends("mp", { bilhetes: "tickets", sapatos: "shoes", documentos: "documents" }),
      ...ends("fp", { calças: "pants", botas: "boots", maçãs: "apples" }),
    ],
    clues: {
      m: "You need one masculine thing. A few words that end in -a are masculine too.",
      f: "You need one feminine thing. Nearly all words in -ção and -dade are feminine.",
      mp: "You need a masculine plural. Here they end in -es or -os.",
      fp: "You need a feminine plural. Here they end in -as or -ãs.",
    },
  },
  ILLUSTRATED_BATCH.dominoSet!,
  {
    id: "in_to_from",
    title: "In, to and from a place",
    level: "A1",
    goal: "Say where you are, where you're going and where you've been.",
    lesson: "in_on_at",
    openings: [
      ...ends("m", { "Estou no": "I'm at the", "Vou ao": "I'm going to the", "Venho do": "I'm coming from the" }),
      ...ends("f", { "Estou na": "I'm at the", "Vou à": "I'm going to the", "Venho da": "I'm coming from the" }),
    ],
    endings: [
      ...ends("m", { café: "café", mercado: "market", banco: "bank", museu: "museum", parque: "park", hospital: "hospital" }),
      ...ends("f", { farmácia: "pharmacy", praia: "beach", estação: "station", loja: "shop", biblioteca: "library", praça: "square" }),
    ],
    clues: {
      m: "No, ao and do have a masculine o inside. Look for a masculine place.",
      f: "Na, à and da have a feminine a inside. Look for a feminine place.",
    },
  },
  {
    id: "who_does_it",
    title: "Who does it",
    level: "A1",
    goal: "Match each person to a verb with the right ending.",
    lesson: "every_day",
    openings: [...ends("eu", { Eu: "I" }), ...ends("tu", { Tu: "You" }), ...ends("ela", { "A Nia": "Nia" }), ...ends("nos", { Nós: "We" }), ...ends("eles", { Eles: "They" })],
    endings: [
      ...ends("eu", { "trabalho em casa": "work at home", "bebo água": "drink water", "abro a loja": "open the shop" }),
      ...ends("tu", { "trabalhas em casa": "work at home", "bebes água": "drink water", "abres a loja": "open the shop" }),
      ...ends("ela", { "trabalha em casa": "works at home", "bebe água": "drinks water", "abre a loja": "opens the shop" }),
      ...ends("nos", { "trabalhamos em casa": "work at home", "bebemos água": "drink water", "abrimos a loja": "open the shop" }),
      ...ends("eles", { "trabalham em casa": "work at home", "bebem água": "drink water", "abrem a loja": "open the shop" }),
    ],
    clues: {
      eu: "With eu, the verb ends in -o.",
      tu: "With tu, the verb ends in -as or -es.",
      ela: "With one other person, the verb ends in -a or -e.",
      nos: "With nós, the verb ends in -mos.",
      eles: "With eles, the verb ends in -m.",
    },
  },
  {
    id: "my_family",
    title: "My family, your family",
    level: "A1",
    goal: "Use the word for “my” or “your” that matches the person.",
    lesson: "my_your",
    openings: [
      ...ends("m", { "o meu": "my", "o teu": "your" }),
      ...ends("f", { "a minha": "my", "a tua": "your" }),
      ...ends("mp", { "os meus": "my", "os teus": "your" }),
      ...ends("fp", { "as minhas": "my", "as tuas": "your" }),
    ],
    endings: [
      ...ends("m", { pai: "father", irmão: "brother", marido: "husband", filho: "son" }),
      ...ends("f", { mãe: "mother", irmã: "sister", mulher: "wife", tia: "aunt" }),
      ...ends("mp", { pais: "parents", irmãos: "siblings", filhos: "children" }),
      ...ends("fp", { irmãs: "sisters", filhas: "daughters", tias: "aunts" }),
    ],
    clues: {
      m: "Look for one man or boy. The word matches the relative, not the speaker.",
      f: "Look for one woman or girl. The word matches the relative, not the speaker.",
      mp: "Look for several people. A mixed group takes the masculine.",
      fp: "Look for several women or girls.",
    },
  },
  {
    id: "to_be",
    title: "Two ways to say “to be”",
    level: "A1",
    goal: "Use ser for who someone is, and estar for where or how they are now.",
    openings: [
      ...ends("ser", { "Sou": "I'm", "O João é": "João is" }),
      ...ends("estar", { "Estou": "I'm", "O João está": "João is" }),
    ],
    endings: [
      ...ends("ser", { "de Chicago": "from Chicago", "estudante": "a student", "fã de futebol": "a soccer fan", "de uma família grande": "from a big family" }),
      ...ends("estar", { "em casa": "at home", "à espera do autocarro": "waiting for the bus", "com fome": "hungry", "a trabalhar": "working", "de férias": "on vacation" }),
    ],
    clues: {
      ser: "Sou and é say who someone is or where they're from.",
      estar: "Estou and está say where someone is, or how they are at the moment.",
    },
  },
  {
    id: "verbs_that_need_a_word",
    title: "Verbs that need de, em or com",
    level: "A2",
    goal: "Each verb takes its own small word. Find the ending that has it.",
    openings: [
      ...ends("de", { "Gosto": "I like", "Preciso": "I need", "Lembro-me": "I remember" }),
      ...ends("em", { "Penso": "I think about", "Acredito": "I believe in" }),
      ...ends("com", { "Sonho": "I dream about", "Conto": "I'm counting on" }),
    ],
    endings: [
      ...ends("de", { "de ti": "you", "da minha família": "my family", "desta cidade": "this city" }),
      ...ends("em", { "em ti": "you", "na minha família": "my family", "no futuro": "the future" }),
      ...ends("com", { "contigo": "you", "com a minha família": "my family", "com dias melhores": "better days" }),
    ],
    clues: {
      de: "This verb takes de. Look for de, da or desta.",
      em: "This verb takes em. Look for em, na or no.",
      com: "This verb takes com. Look for com or contigo.",
    },
  },
  {
    id: "this_these",
    title: "This one, those ones",
    level: "A1",
    goal: "Point at clothes, near you and far away.",
    lesson: "this_that",
    openings: [
      ...ends("m", { este: "this", aquele: "that" }),
      ...ends("f", { esta: "this", aquela: "that" }),
      ...ends("mp", { estes: "these", aqueles: "those" }),
      ...ends("fp", { estas: "these", aquelas: "those" }),
    ],
    endings: [
      ...ends("m", { casaco: "jacket", vestido: "dress", chapéu: "hat", fato: "suit" }),
      ...ends("f", { saia: "skirt", camisola: "sweater", gravata: "tie" }),
      ...ends("mp", { sapatos: "shoes", óculos: "glasses", casacos: "jackets" }),
      ...ends("fp", { calças: "pants", botas: "boots", camisolas: "sweaters" }),
    ],
    clues: {
      m: "You need one masculine piece of clothing.",
      f: "You need one feminine piece of clothing.",
      mp: "You need a masculine plural. It ends in -os.",
      fp: "You need a feminine plural. It ends in -as.",
    },
  },
  {
    id: "linking_words",
    title: "De, a or nothing",
    level: "A1",
    goal: "Link two verbs with the small word the first one needs.",
    lesson: "need_to",
    openings: [
      ...ends("de", { Preciso: "I need", Gosto: "I like" }),
      ...ends("a", { Estou: "I'm", Comecei: "I started" }),
      ...ends("none", { Quero: "I want", Queria: "I'd like" }),
    ],
    endings: [
      ...ends("de", { "de trabalhar": "to work", "de ler": "to read", "de cozinhar": "to cook", "de viajar": "to travel" }),
      ...ends("a", { "a trabalhar": "working", "a ler": "reading", "a cozinhar": "cooking", "a aprender português": "learning Portuguese" }),
      ...ends("none", { trabalhar: "to work", ler: "to read", cozinhar: "to cook", viajar: "to travel" }),
    ],
    clues: {
      de: "Preciso and gosto always bring de with them.",
      a: "For something in progress or just begun, Portugal puts a before the verb.",
      none: "Quero and queria go straight to the verb, with nothing between.",
    },
  },
  {
    id: "through_and_of",
    title: "Through the park, down the streets",
    level: "A1",
    goal: "Use pelo, pela, dos and das with the right places.",
    lesson: "through_in_a",
    openings: [
      ...ends("m", { "Passo pelo": "I go through the" }),
      ...ends("f", { "Passo pela": "I go through the" }),
      ...ends("mp", { "Passamos pelos": "We go through the", "Gosto dos": "I like the" }),
      ...ends("fp", { "Passamos pelas": "We go through the", "Gosto das": "I like the" }),
    ],
    endings: [
      ...ends("m", { parque: "park", mercado: "market", jardim: "garden", centro: "center" }),
      ...ends("f", { cidade: "city", praça: "square", estação: "station", avenida: "avenue" }),
      ...ends("mp", { jardins: "gardens", mercados: "markets", parques: "parks" }),
      ...ends("fp", { "ruas estreitas": "narrow streets", praças: "squares", avenidas: "avenues" }),
    ],
    clues: {
      m: "Pelo is por + o. Look for one masculine place.",
      f: "Pela is por + a. Look for one feminine place.",
      mp: "Pelos and dos have os inside. Look for masculine places, more than one.",
      fp: "Pelas and das have as inside. Look for feminine places, more than one.",
    },
  },
  {
    id: "yesterday",
    title: "What happened yesterday",
    level: "A2",
    goal: "Match each person to a finished action.",
    lesson: "past_regular",
    openings: [
      ...ends("eu", { "Ontem, eu": "Yesterday I" }),
      ...ends("ela", { "Ontem, a Nia": "Yesterday Nia" }),
      ...ends("nos", { "Ontem, nós": "Yesterday we" }),
      ...ends("eles", { "Ontem, eles": "Yesterday they" }),
    ],
    endings: [
      ...ends("eu", { "trabalhei até às seis": "worked until six", "comi em casa": "ate at home", "abri a janela": "opened the window", "falei com a chefe": "talked to the boss" }),
      ...ends("ela", { "trabalhou até às seis": "worked until six", "comeu em casa": "ate at home", "abriu a janela": "opened the window", "falou com a chefe": "talked to the boss" }),
      ...ends("nos", { "trabalhámos até às seis": "worked until six", "comemos em casa": "ate at home", "abrimos a janela": "opened the window", "falámos com a chefe": "talked to the boss" }),
      ...ends("eles", { "trabalharam até às seis": "worked until six", "comeram em casa": "ate at home", "abriram a janela": "opened the window", "falaram com a chefe": "talked to the boss" }),
    ],
    clues: {
      eu: "For yourself, a finished action ends in -ei or -i.",
      ela: "For one other person, it ends in -ou, -eu or -iu.",
      nos: "With nós it ends in -mos, and -ar verbs have an accent: -ámos.",
      eles: "With eles it ends in -ram.",
    },
  },
  {
    id: "linking_ideas",
    title: "Linking ideas",
    level: "B1",
    goal: "Finish each thought with the verb form its opening asks for.",
    openings: [
      ...ends("purpose", { "Saímos cedo para": "We left early", "Vim a Lisboa para": "I came to Lisbon" }),
      ...ends("wish", { "Espero que": "I hope", "Duvido que": "I doubt" }),
      ...ends("imagined", { "Se tivesse tempo,": "If I had time,", "Se pudesse,": "If I could," }),
      ...ends("reason", { "Fiquei em casa porque": "I stayed home because", "Cheguei tarde porque": "I arrived late because" }),
      ...ends("request", { "Quando chegares,": "When you arrive,", "Se precisares de ajuda,": "If you need help," }),
    ],
    endings: [
      ...ends("purpose", { "apanhar o comboio": "to catch the train", "visitar a família": "to visit the family", "ver o mar": "to see the sea" }),
      ...ends("wish", { "tudo corra bem": "everything goes well", "haja lugar": "there's room", "eles cheguem a horas": "they arrive on time" }),
      ...ends("imagined", { "viajaria mais": "I would travel more", "ficaria mais um dia": "I would stay another day", "aprenderia a cozinhar": "I would learn to cook" }),
      ...ends("reason", { "estava doente": "I was sick", "perdi o comboio": "I missed the train", "estava a chover": "it was raining" }),
      ...ends("request", { "liga-me": "call me", "manda-me uma mensagem": "send me a message", "fala comigo": "talk to me" }),
    ],
    clues: {
      purpose: "Para gives a purpose. The verb after it stays in its dictionary form.",
      wish: "After a hope or a doubt with que, the verb changes to the subjunctive: corra, haja, cheguem.",
      imagined: "It isn't real, only imagined. Look for “would”: the verb ends in -ia.",
      reason: "Porque gives a reason. Here it had already happened or was going on: look for estava or perdi, not a “would” form.",
      request: "Something will happen, then you ask for something. Look for an instruction.",
    },
  },
];

export interface ChainLink {
  /** The left half of the tile: what kind of piece it is. */
  rule: string;
  /** The right half: the words it adds to the sentence. */
  words: string;
  /** Shown after a first miss, when this is the piece that's needed. */
  clue: string;
  /** Shown once the tile is laid. */
  note: string;
}

/** One sentence, laid tile by tile, with a couple of tiles that don't belong. */
export interface SentenceChain {
  id: string;
  title: string;
  level: CefrLevel;
  starter: string;
  en: string;
  links: readonly ChainLink[];
  /** Tiles that never fit. `note` says why. */
  extras: ReadonlyArray<Omit<ChainLink, "clue">>;
}

export const SENTENCE_CHAINS: readonly SentenceChain[] = [
  {
    id: "to_the_cafe",
    title: "On the way to the café",
    level: "A2",
    starter: "Vou",
    en: "I'm going to the café, but I'm passing through the city park. Are you coming with me?",
    links: [
      { rule: "a + o", words: "ao café,", clue: "You need “to the”, with a masculine place.", note: "a + o makes ao." },
      { rule: "but", words: "mas passo", clue: "You need the word for “but”.", note: "Mas means but." },
      { rule: "por + o", words: "pelo parque", clue: "You need “through the”, with a masculine place.", note: "por + o makes pelo." },
      { rule: "de + a", words: "da cidade.", clue: "You need “of the”, with a feminine place.", note: "de + a makes da." },
      { rule: "com + mim", words: "Vens comigo?", clue: "You need the question with “with me”.", note: "Com and mim join into one word, comigo." },
    ],
    extras: [
      { rule: "em + a", words: "na café,", note: "Café is masculine, and going to a place takes a." },
      { rule: "de + o", words: "do cidade.", note: "Cidade is feminine, so it takes da." },
    ],
  },
  {
    id: "give_me_the_key",
    title: "Give me the key",
    level: "A2",
    starter: "Hoje",
    en: "Today I'm talking with you. Give me the key, don't give me the other one.",
    links: [
      { rule: "right now", words: "estou a falar", clue: "For something happening now, Portugal uses estar, then a, then the verb.", note: "Estar a + verb is for something in progress." },
      { rule: "com + ti", words: "contigo.", clue: "You need “with you”, said to a friend.", note: "Com and ti join into one word, contigo." },
      { rule: "do it", words: "Dá-me a chave,", clue: "You need the instruction. Me comes after the verb, with a hyphen.", note: "When you tell someone to do something, me goes after the verb." },
      { rule: "don't do it", words: "não me dês", clue: "You need “don't give me”. After não, me moves in front of the verb.", note: "Não pulls me in front of the verb." },
      { rule: "which one", words: "a outra.", clue: "Finish with “the other one”. The key is feminine.", note: "A outra is feminine, like a chave." },
    ],
    extras: [
      { rule: "right now", words: "estou de falar", note: "Something in progress takes a after estar, not de." },
      { rule: "don't do it", words: "não dês-me", note: "After não, me goes in front of the verb." },
    ],
  },
  {
    id: "information_in_the_folder",
    title: "The system still isn't working",
    level: "A2",
    starter: "A",
    en: "The information is in the folder, but the system still isn't working normally.",
    links: [
      { rule: "-tion, -ção", words: "informação", clue: "You need the word for “information”. English -tion is often -ção.", note: "Nearly all words in -ção are feminine, so it's a informação." },
      { rule: "em + a", words: "está na pasta,", clue: "You need “is in the folder”. Pasta is feminine.", note: "em + a makes na. Pasta here means folder." },
      { rule: "but, still", words: "mas o sistema ainda não", clue: "You need “but the system still … not”.", note: "Ainda não means not yet, or still not." },
      { rule: "right now", words: "está a funcionar", clue: "For something in progress, Portugal uses estar, then a, then the verb.", note: "Estar a + verb is for something in progress." },
      { rule: "-ly, -mente", words: "normalmente.", clue: "You need the word for “normally”. English -ly is often -mente.", note: "Many words in -ly end in -mente." },
    ],
    extras: [
      { rule: "em + o", words: "está no pasta,", note: "Pasta is feminine, so it takes na." },
      { rule: "-tion, -ção", words: "solução.", note: "Solução means solution, and this sentence doesn't mention one." },
    ],
  },
];

export const chainSentence = (chain: SentenceChain) => [chain.starter, ...chain.links.map((link) => link.words)].join(" ");

/* ---- Decks for memory and word pairs ---- */

export interface TilePair {
  id: string;
  /** Always Portuguese. */
  left: string;
  right: string;
  en: string;
  /** What to read aloud. */
  spoken: string;
  /** Shown after a first miss. */
  clue?: string;
  /** Shown on both memory cards, and on the English tile in word pairs. */
  icon?: PictureName;
  /** Browser-only illustration for personal vocabulary. */
  localImage?: string;
  /** The dictionary page that was read to confirm the meaning or the opposite. Left out when nobody has checked. */
  checkedAt?: string;
}

export const FRESH = "Fresh for you";
export const DECK_GROUPS = [FRESH, "Illustrated", "Mission words", "Patterns", "Word pairs"] as const;

export interface TileDeck {
  id: string;
  group: (typeof DECK_GROUPS)[number];
  title: string;
  goal: string;
  rightLang: "pt-PT" | "en";
  /** Shows the English with the left tile from the start, where the halves alone could join in more than one way. */
  showEnglish?: boolean;
  pairs: readonly TilePair[];
  /** Fresh decks only: what each new game deals, in order. `pairs` is the first of them. */
  deals?: ReadonlyArray<readonly TilePair[]>;
  /** Fresh decks only: tiles that belong nowhere, added to each round of word pairs. */
  extras?: { perRound: number; pool: readonly TilePair[] };
}

const INFOPEDIA = "https://www.infopedia.pt/dicionarios/portugues-ingles/";
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const opposite = (left: string, right: string, en: string, checked?: string): TilePair => ({
  id: `opposite:${left}`, left, right, en, spoken: `${left}, ${right}`, clue: `${capital(left)} means “${en.split(", ")[0]}”.`, ...(checked && { checkedAt: INFOPEDIA + checked }),
});
const halves = (left: string, right: string, en: string): TilePair => ({ id: `halves:${left}`, left, right, en, spoken: `${left} ${right}`, clue: `Together they mean “${en}”.` });
const friend = (left: string, right: string, clue: string, checked?: string): TilePair => ({
  id: `friend:${left}`, left, right, en: right, spoken: left, clue, ...(checked && { checkedAt: INFOPEDIA + checked }),
});
const loom = (kind: "particle" | "cognate"): TilePair[] =>
  LOOM_CARDS.filter((card) => card.kind === kind).map(({ id, pt, en, tip }) => ({ id, left: pt, right: en, en, spoken: pt, clue: tip }));

export const WORD_DECKS: readonly TileDeck[] = [
  ILLUSTRATED_BATCH.deck,
  { id: "small_words", group: "Patterns", title: "Small words that hold a sentence together", goal: "Match each short phrase to its meaning.", rightLang: "en", pairs: loom("particle") },
  { id: "familiar_endings", group: "Patterns", title: "Endings you already know", goal: "Match words that look like their English relatives.", rightLang: "en", pairs: loom("cognate") },
  {
    id: "opposites",
    group: "Word pairs",
    title: "Opposites",
    goal: "Pair each word with its opposite.",
    rightLang: "pt-PT",
    pairs: [
      opposite("aberto", "fechado", "open, closed", "fechado"),
      opposite("caro", "barato", "expensive, cheap", "caro"),
      opposite("cheio", "vazio", "full, empty", "vazio"),
      opposite("quente", "frio", "hot, cold", "frio"),
      opposite("perto", "longe", "near, far"),
      opposite("cedo", "tarde", "early, late"),
      opposite("fácil", "difícil", "easy, difficult"),
      opposite("grande", "pequeno", "big, small"),
      opposite("entrada", "saída", "entrance, exit"),
      opposite("puxar", "empurrar", "to pull, to push", "empurrar"),
    ],
  },
  {
    id: "two_part_words",
    group: "Word pairs",
    title: "Two-part words",
    goal: "Put the two halves of an everyday name back together.",
    rightLang: "pt-PT",
    showEnglish: true,
    pairs: [
      halves("casa", "de banho", "bathroom"),
      halves("código", "postal", "postal code"),
      halves("ar", "condicionado", "air conditioning"),
      halves("escova", "de dentes", "toothbrush"),
      halves("data", "de nascimento", "date of birth"),
      halves("pastel", "de nata", "custard tart"),
      halves("máquina", "de lavar roupa", "washing machine"),
      halves("número", "de telemóvel", "cell phone number"),
      halves("passe", "mensal", "monthly pass"),
      halves("protetor", "solar", "sunscreen"),
    ],
  },
  {
    id: "verbs_and_partners",
    group: "Word pairs",
    title: "Verbs and their partners",
    goal: "Finish each action with the words that go with it.",
    rightLang: "pt-PT",
    showEnglish: true,
    pairs: [
      halves("apanho", "o autocarro", "I catch the bus"),
      halves("faço", "compras", "I go shopping"),
      halves("passeio", "o cão", "I walk the dog"),
      halves("vejo", "televisão", "I watch television"),
      halves("tomo", "um duche", "I take a shower"),
      halves("atendo", "o telefone", "I answer the phone"),
      halves("assino", "o contrato", "I sign the contract"),
      halves("envio", "uma mensagem", "I send a message"),
      halves("atravesso", "a rua", "I cross the street"),
      halves("preencho", "o impresso", "I fill in the form"),
    ],
  },
  {
    id: "false_friends",
    group: "Word pairs",
    title: "Words that fool you",
    goal: "These look English and mean something else. Find what they really mean.",
    rightLang: "en",
    pairs: [
      // The three from the pattern lesson, so there's one place to correct them
      ...FALSE_FRIENDS.map(({ pt, means, trap, checkedAt }) => ({ ...friend(pt, means, trap), ...(checkedAt && { checkedAt }) })),
      friend("livraria", "bookshop", "This place sells books. It doesn't lend them.", "livraria"),
      friend("biblioteca", "library", "This place lends books.", "biblioteca"),
      friend("esquisito", "strange", "It isn't a compliment."),
      friend("atualmente", "nowadays", "It's about time, not about being sure."),
      friend("pretender", "to intend", "It's about a plan. Nobody is acting.", "pretender"),
      friend("parentes", "relatives", "It's the whole family. Your mother and father are os pais."),
      friend("educado", "polite", "It's about manners, not school."),
    ],
  },
];

/** Every deck for a region: the words of all the missions first, then the pattern and word-pair decks. */
export function decksFor(region: Region): TileDeck[] {
  const missions = Object.values(MISSIONS).map((mission): TileDeck => ({
    id: mission.type,
    group: "Mission words",
    title: mission.title,
    goal: "Match the Portuguese from this mission to its meaning.",
    rightLang: "en",
    pairs: itemsForRegion(mission, region).map(({ id, phrase, en, spoken, note, icon }) => ({ id, left: phrase, right: en, en, spoken: spoken ?? phrase, clue: note, icon })),
  }));
  return [...missions, ...WORD_DECKS.map((deck) => ({ ...deck, pairs: deck.pairs.map((pair) => ({ ...pair, icon: PICTURES[pair.id] })) }))];
}

export const findDominoSet = (id: string): DominoSet | undefined => DOMINO_SETS.find((set) => set.id === id);
