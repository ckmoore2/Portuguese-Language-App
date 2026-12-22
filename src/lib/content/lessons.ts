export interface Example {
  pt: string;
  en: string;
}

export interface Lesson {
  id: string;
  title: string;
  pattern: string;
  explanation: string;
  examples: readonly Example[];
  sound: { title: string; tip: string; words: readonly Example[] };
}

export const LESSONS: readonly Lesson[] = [
  {
    id: "polite_request",
    title: "Asking for something politely",
    pattern: "Queria …, se faz favor.",
    explanation:
      "Queria literally means “I wanted”. In Portugal it is the everyday polite way to say “I'd like”. Quero (“I want”) is understood but sounds blunt.",
    examples: [
      { pt: "Queria um café, se faz favor.", en: "I'd like an espresso, please." },
      { pt: "Queria marcar uma visita.", en: "I'd like to schedule a viewing." },
      { pt: "Queria pagar, se faz favor.", en: "I'd like to pay, please." },
    ],
    sound: {
      title: "The disappearing e",
      tip: "An unstressed e is barely spoken in Portugal. Keep it short, or drop it.",
      words: [
        { pt: "se faz favor", en: "please" },
        { pt: "pequeno", en: "small" },
        { pt: "telefone", en: "telephone" },
      ],
    },
  },
  {
    id: "where_is",
    title: "Finding a place",
    pattern: "Onde fica …?",
    explanation: "Use fica for things that stay put: buildings, streets, bathrooms. It means “where is it located?”.",
    examples: [
      { pt: "Onde fica a casa de banho?", en: "Where is the bathroom?" },
      { pt: "Onde fica a paragem de autocarro?", en: "Where is the bus stop?" },
      { pt: "Onde fica a farmácia mais próxima?", en: "Where is the nearest pharmacy?" },
    ],
    sound: {
      title: "s that sounds like sh",
      tip: "At the end of a word, or before a hard consonant like t or c, s sounds like English sh.",
      words: [
        { pt: "dois", en: "two" },
        { pt: "está", en: "is" },
        { pt: "lisboetas", en: "people from Lisbon" },
      ],
    },
  },
  {
    id: "right_now",
    title: "What you're doing right now",
    pattern: "Estou a + verb",
    explanation:
      "Portugal says estou a aprender, using the plain verb. Brazil says estou aprendendo. Many apps teach the Brazilian form, so watch for it.",
    examples: [
      { pt: "Estou a aprender português.", en: "I'm learning Portuguese." },
      { pt: "Estamos a procurar casa.", en: "We're looking for a home." },
      { pt: "Está a chover.", en: "It's raining." },
    ],
    sound: {
      title: "Nasal ão",
      tip: "Start with “ow” as in “cow” and let the air go through your nose. Don't close with an n.",
      words: [
        { pt: "pão", en: "bread" },
        { pt: "não", en: "no" },
        { pt: "estação", en: "station" },
      ],
    },
  },
  {
    id: "tu_or_formal",
    title: "Formal or friendly",
    pattern: "Fala inglês? / Falas inglês?",
    explanation:
      "With strangers, staff and officials, use the third-person verb and leave the pronoun out: Fala inglês? With friends, use tu: Falas inglês? Saying você out loud can sound cold in Portugal, so people usually skip it or say o senhor or a senhora.",
    examples: [
      { pt: "Desculpe, fala inglês?", en: "Excuse me, do you speak English? (formal)" },
      { pt: "Olá! Falas inglês?", en: "Hi! Do you speak English? (friendly)" },
      { pt: "A senhora pode ajudar-me?", en: "Could you help me, ma'am?" },
    ],
    sound: {
      title: "The throaty r",
      tip: "At the start of a word, and when doubled, most speakers make r in the throat. A single r between vowels is a quick tap.",
      words: [
        { pt: "rua", en: "street" },
        { pt: "carro", en: "car" },
        { pt: "caro", en: "expensive" },
      ],
    },
  },
  {
    id: "pronoun_after",
    title: "Introducing yourself",
    pattern: "Chamo-me …",
    explanation:
      "In a plain statement the pronoun follows the verb: Chamo-me Maya. After não and some other words it moves in front: Não me chamo Maria.",
    examples: [
      { pt: "Chamo-me Maya.", en: "My name is Maya." },
      { pt: "Mudei-me para Portugal este ano.", en: "I moved to Portugal this year." },
      { pt: "Não me lembro da palavra.", en: "I don't remember the word." },
    ],
    sound: {
      title: "lh and nh",
      tip: "lh is close to the lli in “million”. nh is close to the ny in “canyon”.",
      words: [
        { pt: "bilhete", en: "ticket" },
        { pt: "trabalho", en: "work" },
        { pt: "senhorio", en: "landlord" },
      ],
    },
  },
  {
    id: "need_to",
    title: "Saying what you need",
    pattern: "Preciso de …",
    explanation: "Precisar always brings de with it, before a noun or a verb. De joins with o and a to make do and da.",
    examples: [
      { pt: "Preciso de um recibo.", en: "I need a receipt." },
      { pt: "Preciso de abrir uma conta.", en: "I need to open an account." },
      { pt: "Preciso da sua ajuda.", en: "I need your help." },
    ],
    sound: {
      title: "Nasal ãe and õe",
      tip: "Same idea as ão: the vowel slides while air goes through the nose.",
      words: [
        { pt: "mãe", en: "mother" },
        { pt: "estações", en: "stations" },
        { pt: "opções", en: "options" },
      ],
    },
  },
  {
    id: "have_feeling",
    title: "Saying how you feel",
    pattern: "Tenho …",
    explanation: "Tenho means “I have”. Portuguese uses it where English says “I am”: tenho frio is “I'm cold”, word for word “I have cold”.",
    examples: [
      { pt: "Tenho febre desde ontem.", en: "I've had a fever since yesterday." },
      { pt: "Tenho frio.", en: "I'm cold." },
      { pt: "Tenho uma marcação às dez.", en: "I have an appointment at ten." },
    ],
    sound: {
      title: "Open and closed o",
      tip: "The accent tells you which: ó is open, like the vowel in “saw”. ô is closed, with rounded lips.",
      words: [
        { pt: "avó", en: "grandmother" },
        { pt: "avô", en: "grandfather" },
        { pt: "pôr", en: "to put" },
      ],
    },
  },
  {
    id: "likes",
    title: "Saying what you like",
    pattern: "Gosto de …",
    explanation: "Gostar always brings de with it. Add a verb for something you like doing. De joins with o and a: gosto do bairro, gosto da praia.",
    examples: [
      { pt: "Gosto de cozinhar.", en: "I like cooking." },
      { pt: "Gosto muito do bairro.", en: "I really like the neighborhood." },
      { pt: "Gostas de dançar?", en: "Do you like dancing? (friendly)" },
    ],
    sound: {
      title: "The heavy l",
      tip: "At the end of a word, l sounds like the one in “full”. Keep the back of your tongue low and heavy.",
      words: [
        { pt: "Portugal", en: "Portugal" },
        { pt: "mil", en: "a thousand" },
        { pt: "azul", en: "blue" },
      ],
    },
  },
];
