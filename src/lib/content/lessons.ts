import { LOOM } from "./loom";
import { CHECKPOINTS, EXTENSIONS } from "./extensions";
export interface Example {
  pt: string;
  en: string;
}

/**
 * Practice for one pattern. A first miss shows `rule` as a clue; a second shows the answer.
 * In `choose`, the prompt has a gap written ___ and the app shuffles the options.
 */
export type Exercise =
  | { kind: "choose"; prompt: string; en: string; answer: string; wrong: readonly string[]; rule: string }
  | { kind: "build"; en: string; pt: string; extra: readonly string[]; rule: string; accept: readonly string[] }
  | { kind: "type"; en: string; pt: string; rule: string; accept: readonly string[] };

export interface Lesson {
  id: string;
  title: string;
  pattern: string;
  explanation: string;
  examples: readonly Example[];
  sound?: { title: string; tip: string; words: readonly Example[] };
  /** Four each. At the 80% standard, one second try is fine and two aren't, the same as in a mission. */
  practice: readonly Exercise[];
}

const choose = (prompt: string, en: string, answer: string, wrong: readonly string[], rule: string): Exercise => ({ kind: "choose", prompt, en, answer, wrong, rule });
const build = (en: string, pt: string, rule: string, extra: readonly string[] = [], accept: readonly string[] = []): Exercise => ({ kind: "build", en, pt, extra, rule, accept });
const type = (en: string, pt: string, rule: string, accept: readonly string[] = []): Exercise => ({ kind: "type", en, pt, rule, accept });

/** Beginner patterns (A1). */
const FIRST_LESSONS: readonly Lesson[] = [
  {
    id: "ep_sound_bridge",
    title: "How European Portuguese sounds",
    pattern: "o → [u], e → [ɨ], final s → [ʃ], -ção → [sɐ̃w̃]",
    explanation:
      "Written cognates look easy in Portuguese, but Portugal reduces unstressed vowels and turns final s into sh before a pause. Learn the sound filter first so spoken words match what you read.",
    examples: [
      { pt: "O momento é diferente.", en: "The moment is different." },
      { pt: "Gosto das artes.", en: "I like the arts." },
      { pt: "A informação está na pasta.", en: "The information is in the folder." },
    ],
    sound: {
      title: "The Portugal sound filter",
      tip: "Unstressed o sounds like “oo”, unstressed e nearly disappears, final s or z sounds like “sh” before a pause, and -ção ends nasally.",
      words: [
        { pt: "momento", en: "moment" },
        { pt: "diferente", en: "different" },
        { pt: "artes", en: "arts" },
      ],
    },
    practice: [
      choose("O ___ está na pasta.", "The document is in the folder.", "documento", ["momento", "sistema"], "Look for the word that looks like “document”."),
      choose("A ___ está pronta.", "The information is ready.", "informação", ["informaçao", "informações"], "Está shows it's one thing, and the ending has a tilde: -ção."),
      build("The problem is in the system.", "O problema está no sistema.", "Join em with the masculine article.", ["na"]),
      type("It is different.", "É diferente.", "Use é for what something is like. In diferente, stress “ren”. The e after the f and the last e are barely spoken.", ["Isto é diferente.", "Isso é diferente.", "Ele é diferente.", "Ela é diferente."]),
    ],
  },
  {
    id: "cognate_patterns",
    title: "Cognate endings and false friends",
    pattern: "-ção, -dade, -mente, -vel, -oso, -ista, -ismo",
    explanation:
      "English and Portuguese share thousands of Latinate roots. Spot predictable suffix swaps like -tion → -ção, -ty → -dade and -ly → -mente, and watch out for false friends like pasta (folder), puxar (pull) and constipado (having a cold).",
    examples: [
      { pt: "A solução é simples e possível.", en: "The solution is simple and possible." },
      { pt: "A realidade muda rapidamente.", en: "Reality changes quickly." },
      { pt: "O sistema ainda não está a funcionar normalmente.", en: "The system still isn't working normally." },
    ],
    sound: {
      title: "Stress on cognate endings",
      tip: "Stress falls on the final syllable in -ção, before -dade's quiet final e, and on the accent in -vel.",
      words: [
        { pt: "solução", en: "solution" },
        { pt: "realidade", en: "reality" },
        { pt: "possível", en: "possible" },
      ],
    },
    practice: [
      choose("A ___ está na mesa.", "The solution is on the table.", "solução", ["soluçã", "soluções"], "English nouns in -tion usually take -ção."),
      choose("Esta é a ___ em Portugal.", "This is the reality in Portugal.", "realidade", ["realmente", "realista"], "English nouns in -ty usually end in -dade."),
      build("The system is working normally.", "O sistema está a funcionar normalmente.", "Use estar a with the plain verb and end the adverb in -mente.", ["de"]),
      type("The information is in the folder.", "A informação está na pasta.", "Remember the false friend for folder and the contraction for in the.", ["A informação encontra-se na pasta.", "As informações estão na pasta."]),
    ],
  },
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
    practice: [
      choose("___ um chá, se faz favor.", "I'd like a tea, please.", "Queria", ["Quer", "Queremos"], "The polite “I'd like” ends in -ia."),
      choose("Queria ___, se faz favor.", "I'd like to pay, please.", "pagar", ["pago", "paguei"], "After queria, the next verb stays in its dictionary form."),
      build("I'd like a receipt, please.", "Queria um recibo, se faz favor.", "Start with the request and end with the please.", ["uma"], ["Queria, se faz favor, um recibo."]),
      type("I'd like an espresso, please.", "Queria um café, se faz favor.", "Queria, then what you want, then please.", ["Queria um expresso, se faz favor.", "Queria uma bica, se faz favor."]),
    ],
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
        { pt: "escola", en: "school" },
      ],
    },
    practice: [
      choose("Onde ___ a estação?", "Where is the station?", "fica", ["ficam", "fico"], "One place takes the singular. Several places take the plural."),
      choose("Onde ficam ___?", "Where are the elevators?", "os elevadores", ["o elevador", "a escada"], "Ficam is plural, so the place must be plural too."),
      build("Where is the nearest bank?", "Onde fica o banco mais próximo?", "“Nearest” goes after the place in Portuguese.", ["ficam"]),
      type("Where is the pharmacy?", "Onde fica a farmácia?", "Onde, then fica, then the place with its article.", ["Onde é a farmácia?", "Onde é que fica a farmácia?", "Onde está a farmácia?", "Onde é que é a farmácia?", "Onde é que está a farmácia?"]),
    ],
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
    practice: [
      choose("Estou ___ o jantar.", "I'm making dinner.", "a fazer", ["fazer", "de fazer"], "Put a between estar and the plain verb."),
      choose("Eles ___ a trabalhar.", "They're working.", "estão", ["são", "está"], "Something happening now takes estar. Match it to “they”."),
      build("We're watching a movie.", "Estamos a ver um filme.", "Estar, then a, then the plain verb.", ["vemos"]),
      type("I'm learning Portuguese.", "Estou a aprender português.", "Estou, then a, then the plain verb."),
    ],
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
    practice: [
      choose("Desculpe, ___ ajudar-me?", "Excuse me, can you help me? (to a stranger)", "pode", ["podes", "posso"], "With a stranger, use the he/she form of the verb."),
      choose("Ana, ___ um café?", "Ana, do you want a coffee? (to a friend)", "queres", ["quer", "quero"], "With a friend, use the tu form. It ends in -s."),
      build("Do you live here, ma'am?", "A senhora mora aqui?", "Name the person politely, then use the he/she form.", ["moras"]),
      type("Do you speak English? (to a stranger)", "Fala inglês?", "Use the he/she form and leave the pronoun out.", ["O senhor fala inglês?", "A senhora fala inglês?"]),
    ],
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
    practice: [
      choose("___ Denise.", "My name is Denise.", "Chamo-me", ["Chama-se", "Chamas-te"], "The I form ends in -o, and its little word is me."),
      choose("Não ___ Maria.", "My name isn't Maria.", "me chamo", ["chamo-me", "se chama"], "Não pulls the little word in front of the verb."),
      build("What's your name? (to a friend)", "Como te chamas?", "A question word also pulls the little word in front.", ["chamas-te"]),
      type("My name is Marcus.", "Chamo-me Marcus.", "Verb first, then a hyphen and me.", ["O meu nome é Marcus."]),
    ],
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
    practice: [
      choose("Preciso ___ uma caneta.", "I need a pen.", "de", ["a", "para"], "Precisar always brings the same small word with it."),
      choose("Preciso ___ chave.", "I need the key.", "da", ["do", "a"], "Chave is feminine: join de with its article."),
      build("I need to make an appointment.", "Preciso de fazer uma marcação.", "The small word stays, even before a verb.", ["para"]),
      type("I need a receipt.", "Preciso de um recibo.", "Preciso, then de, then what you need.", ["Preciso dum recibo."]),
    ],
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
    practice: [
      choose("___ fome.", "I'm hungry.", "Tenho", ["Estou", "Sou"], "Portuguese says you have hunger."),
      choose("A criança ___ sede.", "The child is thirsty.", "tem", ["está", "é"], "Thirst is something you have. Use the he/she form."),
      build("We're very sleepy.", "Temos muito sono.", "Sleepiness is a thing you have a lot of.", ["Estamos"]),
      type("I'm cold.", "Tenho frio.", "Say that you have cold.", ["Estou com frio."]),
    ],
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
      tip: "At the end of a word, l sounds like the one in “full”. Raise the back of your tongue toward the roof of your mouth.",
      words: [
        { pt: "Portugal", en: "Portugal" },
        { pt: "mil", en: "a thousand" },
        { pt: "azul", en: "blue" },
      ],
    },
    practice: [
      choose("Gosto ___ música.", "I like music.", "de", ["a", "para"], "Gostar always brings the same small word with it."),
      choose("Gosto ___ praia.", "I like the beach.", "da", ["do", "na"], "Praia is feminine: join de with its article."),
      build("I don't like waiting.", "Não gosto de esperar.", "Put não first, and keep the small word before the verb.", ["a"]),
      type("I like cooking.", "Gosto de cozinhar.", "Gosto, then de, then the plain verb."),
    ],
  },
];

const DAILY_LESSONS: readonly Lesson[] = [
  {
    id: "ser_origin",
    title: "Saying who you are and where you're from",
    pattern: "Sou de …",
    explanation:
      "Use sou for things that define you: where you're from, your nationality, your job. De joins with the article, so “from the United States” is dos Estados Unidos. Don't put um or uma before a job.",
    examples: [
      { pt: "Sou dos Estados Unidos.", en: "I'm from the United States." },
      { pt: "Sou americana, de Atlanta.", en: "I'm American, from Atlanta. (a woman)" },
      { pt: "Sou engenheiro.", en: "I'm an engineer. (a man)" },
    ],
    sound: {
      title: "Final m through the nose",
      tip: "At the end of a word, m isn't pronounced with closed lips. It sends the vowel through your nose.",
      words: [
        { pt: "sim", en: "yes" },
        { pt: "bem", en: "well" },
        { pt: "homem", en: "man" },
      ],
    },
    practice: [
      choose("___ de Chicago.", "I'm from Chicago.", "Sou", ["Estou", "Tenho"], "Where you're from defines you, so it takes ser."),
      choose("Sou ___ Estados Unidos.", "I'm from the United States.", "dos", ["do", "nos"], "Estados Unidos is masculine and plural. Join de with os."),
      build("She's a teacher in Porto.", "Ela é professora no Porto.", "Portuguese leaves out the word for “a” before a job.", ["uma"]),
      type("I'm from Atlanta.", "Sou de Atlanta.", "Sou, then de, then the city."),
    ],
  },
  {
    id: "there_is",
    title: "Asking what there is and what it costs",
    pattern: "Há …? / Quanto custa …?",
    explanation: "Há means both “there is” and “there are”. It never changes. For prices, custa goes with one thing and custam with several.",
    examples: [
      { pt: "Há um multibanco perto daqui?", en: "Is there an ATM near here?" },
      { pt: "Há dois lugares livres.", en: "There are two free seats." },
      { pt: "Quanto custa este bolo?", en: "How much is this cake?" },
    ],
    sound: {
      title: "The silent h",
      tip: "H at the start of a word makes no sound. Há sounds like an open “ah”.",
      words: [
        { pt: "há", en: "there is" },
        { pt: "hoje", en: "today" },
        { pt: "hora", en: "hour" },
      ],
    },
    practice: [
      choose("___ três farmácias nesta rua.", "There are three pharmacies on this street.", "Há", ["São", "Estão"], "“There is” and “there are” are the same word."),
      choose("Quanto ___ os bilhetes?", "How much are the tickets?", "custam", ["custa", "custas"], "Several things take the plural."),
      build("Is there a table for two?", "Há uma mesa para dois?", "Start with “there is”. The question mark does the rest.", ["É"]),
      type("How much is this cake?", "Quanto custa este bolo?", "Quanto, then the verb for one thing, then the thing.", ["Quanto é este bolo?", "Quanto é que custa este bolo?", "Quanto é que é este bolo?", "Qual é o preço deste bolo?", "Este bolo quanto custa?"]),
    ],
  },
  {
    id: "this_that",
    title: "This one, that one",
    pattern: "este, esse, aquele",
    explanation:
      "Este is near you, esse is near the person you're talking to, and aquele is far from both. They match the thing: este bolo, esta maçã. For something you can't name, use isto, isso or aquilo.",
    examples: [
      { pt: "Queria este bolo, se faz favor.", en: "I'd like this cake, please." },
      { pt: "Esse lugar está livre?", en: "Is that seat free? (next to you)" },
      { pt: "Aquela rua é muito bonita.", en: "That street over there is very pretty." },
    ],
    practice: [
      choose("Queria ___ maçãs aqui.", "I'd like these apples here.", "estas", ["essas", "estes"], "They're near you. Maçãs is feminine and plural."),
      choose("___ casa ao fundo da rua é minha.", "That house at the end of the street is mine.", "Aquela", ["Esta", "Aquele"], "It's far from both people. Casa is feminine."),
      build("What is this?", "O que é isto?", "For a thing with no name yet, use the form that never changes.", ["este"], ["Isto o que é?", "Isto é o quê?"]),
      type("I'd like this book.", "Queria este livro.", "Livro is masculine, and it's near you."),
    ],
  },
  {
    id: "in_on_at",
    title: "Small words that join up",
    pattern: "em + o = no, de + a = da, a + o = ao",
    explanation:
      "In, from and to stick to the article after them. Em gives no and na. De gives do and da. A gives ao and à. Pick the ending that matches the place.",
    examples: [
      { pt: "Estou no café.", en: "I'm at the café." },
      { pt: "Venho da praia.", en: "I'm coming from the beach." },
      { pt: "Vou ao mercado.", en: "I'm going to the market." },
    ],
    practice: [
      choose("Estou ___ farmácia.", "I'm at the pharmacy.", "na", ["no", "da"], "“At” is em. Farmácia is feminine."),
      choose("Onde está a chave ___ porta?", "Where is the key to the door?", "da", ["na", "do"], "The key belongs to the door, so start from de. Porta is feminine."),
      build("I'm going to the market.", "Vou ao mercado.", "Going to a place takes a. Mercado is masculine.", ["no"]),
      type("I'm at the café.", "Estou no café.", "Em joins with the o of o café."),
    ],
  },
  {
    id: "what_time",
    title: "Telling the time",
    pattern: "São … horas. / Às …",
    explanation:
      "Use é with one o'clock, noon and midnight, and são with every other hour. “At” is às, but à uma and ao meio-dia. Timetables use the 24-hour clock.",
    examples: [
      { pt: "São três e meia.", en: "It's half past three." },
      { pt: "A loja abre às nove.", en: "The shop opens at nine." },
      { pt: "O comboio parte à uma e dez.", en: "The train leaves at ten past one." },
    ],
    practice: [
      choose("___ uma hora.", "It's one o'clock.", "É", ["São", "Está"], "One hour is singular."),
      choose("A reunião é ___ dez.", "The meeting is at ten.", "às", ["as", "nas"], "“At” joins a with as, and the accent shows it."),
      build("The pharmacy closes at half past seven.", "A farmácia fecha às sete e meia.", "Say the hour, then “and half”.", ["são"]),
      type("It's four o'clock.", "São quatro horas.", "More than one hour is plural.", ["São quatro.", "São 4 horas.", "São 4.", "São quatro da tarde."]),
    ],
  },
  {
    id: "every_day",
    title: "What you do every day",
    pattern: "Trabalho, bebo, abro",
    explanation:
      "For yourself, most verbs end in -o, so you can leave out eu. For he, she or a polite “you”, -ar verbs end in -a, and -er and -ir verbs end in -e: trabalha, bebe, abre.",
    examples: [
      { pt: "Trabalho em casa.", en: "I work at home." },
      { pt: "Bebo café de manhã.", en: "I drink coffee in the morning." },
      { pt: "A Nia abre a loja às dez.", en: "Nia opens the shop at ten." },
    ],
    practice: [
      choose("Eu ___ num hotel.", "I work at a hotel.", "trabalho", ["trabalha", "trabalhas"], "The I form ends in -o."),
      choose("A Nia ___ muita água.", "Nia drinks a lot of water.", "bebe", ["bebo", "bebem"], "Beber is an -er verb. One other person takes -e."),
      build("I open the shop at ten.", "Abro a loja às dez.", "The verb ending already says who does it.", ["Abre"], ["Às dez abro a loja."]),
      type("I speak English and Portuguese.", "Falo inglês e português.", "Take the -ar off falar and add the I ending."),
    ],
  },
  {
    id: "routine_self",
    title: "Your morning routine",
    pattern: "Levanto-me às …",
    explanation:
      "Getting up, getting dressed and going to bed are things you do to yourself, so they carry me. It follows the verb in a plain statement and moves in front after não.",
    examples: [
      { pt: "Levanto-me às sete.", en: "I get up at seven." },
      { pt: "Visto-me depressa.", en: "I get dressed quickly." },
      { pt: "Não me deito tarde.", en: "I don't go to bed late." },
    ],
    practice: [
      choose("___ às oito.", "I get up at eight.", "Levanto-me", ["Levanta-se", "Levantas-te"], "The I form ends in -o and takes me."),
      choose("Não ___ cedo.", "I don't go to bed early.", "me deito", ["deito-me", "se deita"], "Não pulls the little word in front."),
      build("I get dressed after breakfast.", "Visto-me depois do pequeno-almoço.", "Verb first, with its little word attached.", ["antes"], ["Depois do pequeno-almoço, visto-me."]),
      type("I get up at six.", "Levanto-me às seis.", "Verb, hyphen, me, then the time.", ["Levanto-me às 6.", "Levanto-me às seis horas.", "Levanto-me às seis da manhã.", "Às seis levanto-me."]),
    ],
  },
  {
    id: "my_your",
    title: "My, your, his, her",
    pattern: "o meu … / a minha …",
    explanation:
      "In Portugal you normally keep the article: a minha irmã. The word matches the person or thing you're naming, not the owner. O seu can mean your, his or her, so people often say dele (his) and dela (her) after the noun.",
    examples: [
      { pt: "A minha irmã vive em Lisboa.", en: "My sister lives in Lisbon." },
      { pt: "O meu passaporte está em casa.", en: "My passport is at home." },
      { pt: "A casa dela é pequena.", en: "Her house is small." },
    ],
    practice: [
      choose("___ irmã chama-se Ruth.", "My sister's name is Ruth.", "A minha", ["O meu", "As minhas"], "One sister: feminine and singular."),
      choose("Este é o carro ___.", "This is his car.", "dele", ["dela", "deles"], "It means “of him” and goes after the thing."),
      build("My parents live in Detroit.", "Os meus pais vivem em Detroit.", "Pais is plural, so the words before it are too.", ["O", "meu"]),
      type("my house", "a minha casa", "Casa is feminine. Keep the article."),
    ],
  },
  {
    id: "ser_estar",
    title: "Two ways to say “is”",
    pattern: "É … / Está …",
    explanation:
      "É says what something is: size, character, nationality. Está says how it is right now, or where a person or movable thing is. Compare é simpático (he's a nice person) with está cansado (he's tired today).",
    examples: [
      { pt: "A casa é grande.", en: "The house is big." },
      { pt: "A sopa está fria.", en: "The soup is cold." },
      { pt: "O Marcus está no trabalho.", en: "Marcus is at work." },
    ],
    practice: [
      choose("Lisboa ___ uma cidade antiga.", "Lisbon is an old city.", "é", ["está", "tem"], "This says what the city is, not how it is today."),
      choose("O café ___ quente.", "The coffee is hot right now.", "está", ["é", "tem"], "It will cool down, so it's a state."),
      build("The neighbors are nice, but today they're tired.", "Os vizinhos são simpáticos, mas hoje estão cansados.", "One part is character and the other is how they are today.", [], ["Os vizinhos são simpáticos, mas estão cansados hoje."]),
      type("The soup is cold.", "A sopa está fria.", "Temperature can change."),
    ],
  },
  {
    id: "going_to",
    title: "Making plans",
    pattern: "Vou + verb",
    explanation: "Put a form of ir in front of a plain verb to talk about what's coming. Don't add a or para between them.",
    examples: [
      { pt: "Vou visitar o Porto amanhã.", en: "I'm going to visit Porto tomorrow." },
      { pt: "Vamos jantar fora no sábado.", en: "We're going out to dinner on Saturday." },
      { pt: "O que vais fazer hoje?", en: "What are you going to do today? (to a friend)" },
    ],
    practice: [
      choose("Amanhã ___ estudar.", "Tomorrow I'm going to study.", "vou", ["vai", "fui"], "It hasn't happened yet, and it's about you."),
      choose("Nós ___ comprar pão.", "We're going to buy bread.", "vamos", ["vão", "vou"], "The we form ends in -mos."),
      build("I'm going to call the landlord tomorrow.", "Vou telefonar ao senhorio amanhã.", "Ir, then the plain verb, with no para between.", ["para"], ["Amanhã vou telefonar ao senhorio.", "Vou telefonar amanhã ao senhorio.", "Vou amanhã telefonar ao senhorio."]),
      type("I'm going to buy milk.", "Vou comprar leite.", "Vou, then the plain verb."),
    ],
  },
  {
    id: "have_to",
    title: "Saying what you have to do",
    pattern: "Tenho de + verb",
    explanation: "Ter de means “have to”. You'll also hear ter que. Use preciso de for a need and tenho de for a duty.",
    examples: [
      { pt: "Tenho de renovar o passe.", en: "I have to renew my pass." },
      { pt: "Temos de sair cedo.", en: "We have to leave early." },
      { pt: "Tens de provar isto!", en: "You have to try this! (to a friend)" },
    ],
    practice: [
      choose("Tenho ___ trabalhar amanhã.", "I have to work tomorrow.", "de", ["a", "para"], "The same small word as in preciso."),
      choose("Nós ___ de esperar.", "We have to wait.", "temos", ["tenho", "têm"], "The we form ends in -mos."),
      build("I have to buy a ticket.", "Tenho de comprar um bilhete.", "Have, then the small word, then the plain verb.", ["a"]),
      type("I have to study today.", "Tenho de estudar hoje.", "Tenho, then de, then the plain verb.", ["Hoje tenho de estudar.", "Tenho que estudar hoje.", "Hoje tenho que estudar."]),
    ],
  },
];

/** Elementary patterns (A2). */
const NEXT_LESSONS: readonly Lesson[] = [
  {
    id: "commands",
    title: "Giving and following instructions",
    pattern: "Vire, siga, espere",
    explanation:
      "With strangers, the instruction swaps its vowel: virar gives vire, abrir gives abra. With friends it's vira and abre. After não, both use the swapped vowel: não abra, or não abras to a friend.",
    examples: [
      { pt: "Espere um momento, se faz favor.", en: "Wait a moment, please." },
      { pt: "Vire à direita.", en: "Turn right." },
      { pt: "Não entre por essa porta.", en: "Don't go in through that door." },
    ],
    practice: [
      choose("___ em frente.", "Go straight ahead. (to a stranger)", "Siga", ["Segue", "Sigo"], "Seguir is an -ir verb, so the polite form ends in -a."),
      choose("Ana, ___ um momento.", "Ana, wait a moment. (to a friend)", "espera", ["espere", "esperar"], "With a friend, esperar keeps its a."),
      build("Don't open the window, please.", "Não abra a janela, se faz favor.", "After não, the vowel is swapped.", ["abre"]),
      type("Turn left. (to a stranger)", "Vire à esquerda.", "Virar swaps its a for an e.", ["Vire para a esquerda.", "Corte à esquerda."]),
    ],
  },
  {
    id: "with_me",
    title: "With me, for you",
    pattern: "comigo, contigo, connosco",
    explanation: "Com joins with me, you and us to make one word. After other small words, use mim and ti: para mim, para ti.",
    examples: [
      { pt: "Queres vir comigo?", en: "Do you want to come with me? (to a friend)" },
      { pt: "Posso ir contigo?", en: "Can I go with you? (to a friend)" },
      { pt: "Ela janta connosco.", en: "She's having dinner with us." },
    ],
    practice: [
      choose("Queres almoçar ___?", "Do you want to have lunch with me?", "comigo", ["contigo", "connosco"], "The word for “with me” starts like com and ends in -igo."),
      choose("Os vizinhos jantam ___.", "The neighbors are having dinner with us.", "connosco", ["comigo", "contigo"], "“With us” has a double n in Portugal."),
      build("This present is for you. (to a friend)", "Este presente é para ti.", "After para, tu changes its form.", ["tu"]),
      type("Do you want to come with me? (to a friend)", "Queres vir comigo?", "Use the tu form, the plain verb, then one word for “with me”.", ["Queres ir comigo?"]),
    ],
  },
  {
    id: "past_regular",
    title: "Saying what you did",
    pattern: "Falei, comi, abri",
    explanation:
      "For something finished, -ar verbs end in -ei for I and -ou for he or she. The others end in -i, then -eu or -iu. In Portugal, “we spoke” has an accent: falámos.",
    examples: [
      { pt: "Ontem falei com o senhorio.", en: "Yesterday I spoke with the landlord." },
      { pt: "Comi um pastel de nata.", en: "I ate a custard tart." },
      { pt: "Falámos durante uma hora.", en: "We talked for an hour." },
    ],
    practice: [
      choose("Ontem ___ até às seis.", "Yesterday I worked until six.", "trabalhei", ["trabalho", "trabalhou"], "It's finished, and it's about you. Trabalhar is an -ar verb."),
      choose("A Simone ___ a janela.", "Simone opened the window.", "abriu", ["abri", "abre"], "One other person, an -ir verb, and it's finished."),
      build("We bought bread at the market.", "Comprámos pão no mercado.", "With -ar verbs, the finished we form has an accent: -ámos.", ["Compraram"], ["No mercado comprámos pão."]),
      type("I ate at home.", "Comi em casa.", "Comer is an -er verb. The I form ends in -i."),
    ],
  },
  {
    id: "past_irregular",
    title: "Four past verbs you'll use all the time",
    pattern: "Fui, tive, fiz, estive",
    explanation:
      "The most useful past verbs don't follow the pattern. Fui is “I went” and also “I was” (for ser). Tive is “I had”, fiz is “I did” or “I made”, and estive is “I was” somewhere.",
    examples: [
      { pt: "Fui ao médico na segunda-feira.", en: "I went to the doctor on Monday." },
      { pt: "Fiz um bolo.", en: "I made a cake." },
      { pt: "Estive em Coimbra no verão.", en: "I was in Coimbra in the summer." },
    ],
    practice: [
      choose("Ontem ___ à praia.", "Yesterday I went to the beach.", "fui", ["foi", "vou"], "It's finished, and it's about you."),
      choose("Eles ___ uma reunião.", "They had a meeting.", "tiveram", ["tive", "têm"], "It's finished, and the they form ends in -ram."),
      build("What did you do on Sunday? (to a friend)", "O que fizeste no domingo?", "The tu form ends in -ste.", ["fez"], ["No domingo, o que fizeste?"]),
      type("I made dinner.", "Fiz o jantar.", "Use the past of fazer.", ["Fiz jantar.", "Preparei o jantar."]),
    ],
  },
  {
    id: "already_yet",
    title: "Already and not yet",
    pattern: "Já … / Ainda não …",
    explanation:
      "English says “I have eaten”. Portuguese uses the simple past and lets já or ainda não do the work: já comi, ainda não comi. In a question, já can also mean “ever”.",
    examples: [
      { pt: "Já comeste?", en: "Have you eaten yet? (to a friend)" },
      { pt: "Ainda não recebi a carta.", en: "I haven't received the letter yet." },
      { pt: "Já estive no Algarve.", en: "I've been to the Algarve." },
    ],
    practice: [
      choose("___ visitei o Porto duas vezes.", "I've already visited Porto twice.", "Já", ["Ainda", "Nunca"], "It has happened."),
      choose("Ainda ___ comprei o bilhete.", "I haven't bought the ticket yet.", "não", ["já", "nada"], "“Not yet” takes two words."),
      build("Have you already seen this movie? (to a friend)", "Já viste este filme?", "Start with “already”, then the simple past.", ["vês"], ["Este filme já viste?", "Viste já este filme?"]),
      type("I haven't eaten yet.", "Ainda não comi.", "Not yet, then the simple past.", ["Não comi ainda."]),
    ],
  },
  {
    id: "since_ago",
    title: "For, since and ago",
    pattern: "há dois meses / desde março",
    explanation:
      "Há goes with a length of time. With a present verb it means “for”, and with a past verb it means “ago”. Desde goes with the starting point. If it's still true, use the present: vivo cá há um ano.",
    examples: [
      { pt: "Vivo em Setúbal há dois meses.", en: "I've lived in Setúbal for two months." },
      { pt: "Cheguei há dois meses.", en: "I arrived two months ago." },
      { pt: "Estudo português desde março.", en: "I've been studying Portuguese since March." },
    ],
    practice: [
      choose("Trabalho aqui ___ um ano.", "I've worked here for a year.", "há", ["desde", "em"], "A year is a length of time."),
      choose("Vivo cá ___ janeiro.", "I've lived here since January.", "desde", ["há", "para"], "January is a starting point."),
      build("I arrived three days ago.", "Cheguei há três dias.", "Past verb, then the length of time.", ["desde"], ["Há três dias cheguei."]),
      type("I've lived here for two years.", "Vivo aqui há dois anos.", "It's still true, so use the present.", ["Moro aqui há dois anos.", "Vivo cá há dois anos.", "Moro cá há dois anos.", "Há dois anos que vivo aqui.", "Há dois anos que moro aqui.", "Há dois anos que vivo cá.", "Há dois anos que moro cá.", "Estou a viver aqui há dois anos.", "Estou a viver cá há dois anos."]),
    ],
  },
  {
    id: "lately",
    title: "What you've been doing lately",
    pattern: "Tenho + -ado / -ido",
    explanation:
      "Tenho estudado means you've been studying again and again until now. It looks like “I have studied”, but it isn't used for one finished event. For that, say já estudei.",
    examples: [
      { pt: "Tenho estudado muito.", en: "I've been studying a lot." },
      { pt: "Tem chovido todos os dias.", en: "It's been raining every day." },
      { pt: "Temos comido em casa.", en: "We've been eating at home." },
    ],
    practice: [
      choose("Tenho ___ mal.", "I've been sleeping badly.", "dormido", ["dormir", "dormi"], "An -ir verb takes the ending with d."),
      choose("Ultimamente, eles têm ___ muito.", "Lately they've been working a lot.", "trabalhado", ["trabalhar", "trabalharam"], "An -ar verb takes -ado."),
      build("I've been reading in Portuguese.", "Tenho lido em português.", "Ter, then the form with d.", ["leio"]),
      type("I've been studying a lot lately.", "Tenho estudado muito ultimamente.", "Tenho, then the -ado form.", ["Ultimamente tenho estudado muito.", "Ando a estudar muito ultimamente.", "Ultimamente ando a estudar muito.", "Tenho andado a estudar muito ultimamente.", "Ultimamente tenho andado a estudar muito."]),
    ],
  },
  {
    id: "object_pronouns",
    title: "It, him, her, them",
    pattern: "Comprei-o. / Vou comprá-lo.",
    explanation:
      "O and a replace a thing or person and follow the verb: comprei-o. After a plain verb, the r drops and you add -lo or -la: comprar becomes comprá-lo. Lhe means “to him”, “to her” or a polite “to you”. Já, não and similar words pull them in front.",
    examples: [
      { pt: "Comprei-o ontem.", en: "I bought it yesterday." },
      { pt: "Vou comprá-la amanhã.", en: "I'm going to buy it tomorrow. (a feminine thing)" },
      { pt: "Já lhe enviei o documento.", en: "I've already sent you the document. (polite)" },
    ],
    practice: [
      choose("A carta? Recebi-___ ontem.", "The letter? I received it yesterday.", "a", ["o", "lhe"], "Carta is feminine, and it's the thing you received."),
      choose("O livro? Vou ___ hoje.", "The book? I'm going to read it today.", "lê-lo", ["lê-la", "ler-lhe"], "Drop the r and add l. Livro is masculine."),
      build("I didn't see her.", "Não a vi.", "Não pulls the little word in front.", ["lhe"]),
      type("I bought it yesterday. (the ticket)", "Comprei-o ontem.", "Bilhete is masculine. The little word follows the verb.", ["Ontem comprei-o."]),
    ],
  },
  {
    id: "used_to",
    title: "How things used to be",
    pattern: "Vivia, tinha, era",
    explanation:
      "Use this form for habits and background in the past. -Ar verbs end in -ava, and most others in -ia. Learn era (from ser) and tinha (from ter) by heart. Compare vivia em Memphis (I used to live there) with vivi lá dois anos (I lived there for two years, finished).",
    examples: [
      { pt: "Quando era criança, vivia em Memphis.", en: "When I was a child, I lived in Memphis." },
      { pt: "Tínhamos um jardim grande.", en: "We had a big garden." },
      { pt: "Estava a chover quando saí.", en: "It was raining when I left." },
    ],
    practice: [
      choose("Antigamente, ___ de carro para o trabalho.", "I used to go to work by car.", "ia", ["fui", "vou"], "It was a habit, not one trip."),
      choose("Quando cheguei, ela ___ a cozinhar.", "When I arrived, she was cooking.", "estava", ["esteve", "está"], "It's the background to what happened."),
      build("I used to live near the beach.", "Vivia perto da praia.", "It was your normal life, not one event.", ["Vivi"]),
      type("I used to have a dog.", "Tinha um cão.", "Use the background form of ter.", ["Costumava ter um cão.", "Dantes tinha um cão.", "Antigamente tinha um cão."]),
    ],
  },
  {
    id: "comparing",
    title: "Comparing two things",
    pattern: "mais … do que / tão … como",
    explanation: "Use mais … do que for “more than” and tão … como for “as … as”. Good, bad and big have their own words: melhor, pior, maior.",
    examples: [
      { pt: "A praia é mais calma do que a cidade.", en: "The beach is calmer than the city." },
      { pt: "O autocarro é tão rápido como o metro.", en: "The bus is as fast as the metro." },
      { pt: "Este café é melhor do que o outro.", en: "This coffee is better than the other one." },
    ],
    practice: [
      choose("Este quarto é maior ___ aquele.", "This bedroom is bigger than that one.", "do que", ["como", "tão"], "One is more than the other."),
      choose("O autocarro é ___ barato como o metro.", "The bus is as cheap as the metro.", "tão", ["mais", "do que"], "They're equal, and the sentence uses como."),
      build("Fish is cheaper than meat.", "O peixe é mais barato do que a carne.", "More, then the quality, then “than”.", ["tão"], ["O peixe é mais barato que a carne."]),
      type("Lisbon is bigger than Porto.", "Lisboa é maior do que o Porto.", "Big has its own word for “bigger”. Porto takes an article.", ["Lisboa é maior que o Porto."]),
    ],
  },
  {
    id: "opinions",
    title: "Giving an opinion and a reason",
    pattern: "Acho que … porque …",
    explanation: "Acho que means “I think that”. You can't leave out que. Join ideas with porque (because), mas (but) and por isso (so).",
    examples: [
      { pt: "Acho que é uma boa ideia.", en: "I think it's a good idea." },
      { pt: "Não concordo, porque é muito caro.", en: "I don't agree, because it's very expensive." },
      { pt: "Estava a chover, por isso fiquei em casa.", en: "It was raining, so I stayed home." },
    ],
    practice: [
      choose("Acho ___ o bairro é calmo.", "I think the neighborhood is quiet.", "que", ["de", "se"], "English can drop “that”. Portuguese can't."),
      choose("Gosto da casa, ___ é cara.", "I like the house, but it's expensive.", "mas", ["mais", "porque"], "The second idea goes against the first."),
      build("I think the movie is very good.", "Acho que o filme é muito bom.", "Give the opinion verb, then que, then a full sentence.", ["porque"]),
      type("I don't agree.", "Não concordo.", "Put não before the verb. Leave out the word for “I”.", ["Não estou de acordo.", "Discordo."]),
    ],
  },
  {
    id: "nothing_nobody",
    title: "Nothing, nobody, someone",
    pattern: "Não … nada / ninguém",
    explanation:
      "Portuguese uses two negatives together: não vi ninguém, word for word “I didn't see nobody”. When nada or ninguém comes first, drop não: ninguém respondeu. Alguém means someone.",
    examples: [
      { pt: "Não vi ninguém.", en: "I didn't see anyone." },
      { pt: "Não quero nada, obrigada.", en: "I don't want anything, thank you. (a woman)" },
      { pt: "Alguém telefonou?", en: "Did someone call?" },
    ],
    practice: [
      choose("Não comprei ___.", "I didn't buy anything.", "nada", ["tudo", "ninguém"], "It's about things, and não needs a partner."),
      choose("___ me ajudou.", "Someone helped me.", "Alguém", ["Ninguém", "Nada"], "A person did help."),
      build("Nobody answered my message.", "Ninguém respondeu à minha mensagem.", "When “nobody” comes first, leave out não.", ["Não"], ["Não respondeu ninguém à minha mensagem.", "À minha mensagem ninguém respondeu."]),
      type("I didn't see anyone.", "Não vi ninguém.", "Use both negatives."),
    ],
  },
  {
    id: "messages",
    title: "Writing a polite message",
    pattern: "Bom dia, … Com os melhores cumprimentos,",
    explanation:
      "Open with bom dia, boa tarde or boa noite. Say why you're writing, then ask with podia. Close with com os melhores cumprimentos and your name. A man writes obrigado and a woman writes obrigada.",
    examples: [
      { pt: "Bom dia. Escrevo por causa do apartamento.", en: "Good morning. I'm writing about the apartment." },
      { pt: "Podia enviar-me mais informações?", en: "Could you send me more information?" },
      { pt: "Fico à espera da sua resposta.", en: "I look forward to your reply." },
    ],
    practice: [
      choose("___ enviar-me a morada?", "Could you send me the address? (polite)", "Podia", ["Podias", "Posso"], "Use the softer form, for someone you'd call o senhor or a senhora."),
      choose("Fico ___ espera da sua resposta.", "I look forward to your reply.", "à", ["na", "de"], "It's a set phrase: a joined with a."),
      build("I'm writing about the appointment.", "Escrevo por causa da marcação.", "Say “because of”, then join de with the article.", ["do"]),
      type("Thank you for your help. (polite)", "Obrigada pela sua ajuda.", "“For the” is pela here. A man starts with obrigado.", ["Obrigado pela sua ajuda.", "Obrigada pela ajuda.", "Obrigado pela ajuda.", "Muito obrigada pela sua ajuda.", "Muito obrigado pela sua ajuda.", "Muito obrigada pela ajuda.", "Muito obrigado pela ajuda.", "Agradeço a sua ajuda."]),
    ],
  },
];

/**
 * Word families, look-alikes and more joined-up words. The key words were read in Infopédia and Priberam on
 * 23 December 2026, and num, dum and pelo in Ciberdúvidas too. The full sentences are ours.
 */
const WORD_LESSONS: readonly Lesson[] = [
  {
    id: "words_tion",
    title: "Words you almost know",
    pattern: "-tion → -ção",
    explanation:
      "Many English words in -tion have a Portuguese twin in -ção, and the twins are feminine: a estação, a informação. The stress falls on that ending. It's a good guess, not a rule. A reservation is uma reserva, so check a dictionary when you're unsure.",
    examples: [
      { pt: "Onde fica a estação?", en: "Where is the station?" },
      { pt: "Queria uma informação, se faz favor.", en: "I'd like some information, please." },
      { pt: "É nesta direção?", en: "Is it in this direction?" },
    ],
    sound: {
      title: "The o that sounds like oo",
      tip: "In the middle or at the end of a word, an o without stress usually sounds like a short “oo”.",
      words: [
        { pt: "momento", en: "moment" },
        { pt: "bonito", en: "pretty" },
        { pt: "sapato", en: "shoe" },
      ],
    },
    practice: [
      choose("Onde fica a ___?", "Where is the station?", "estação", ["estado", "estações"], "You want one place, with the ending that matches -tion."),
      choose("Preciso de ___ informação.", "I need some information.", "uma", ["um", "umas"], "Words in -ção are feminine. Here you ask for one piece of it."),
      build("I'd like to make a reservation.", "Queria fazer uma reserva.", "This one breaks the pattern. The word is shorter, and still feminine.", ["um"]),
      type("I'd like some information, please.", "Queria uma informação, se faz favor.", "Queria, then the -ção word, then please.", ["Queria algumas informações, se faz favor.", "Queria alguma informação, se faz favor.", "Queria informações, se faz favor.", "Queria umas informações, se faz favor.", "Queria informação, se faz favor."]),
    ],
  },
  {
    id: "false_friends",
    title: "Words that fool you",
    pattern: "puxar = pull",
    explanation:
      "Some words look English and mean something else. Puxar is to pull, and empurrar is to push. Uma livraria sells books, and uma biblioteca lends them. Esquisito means strange. Atualmente means nowadays, not “actually”.",
    examples: [
      { pt: "Puxe a porta, se faz favor.", en: "Pull the door, please." },
      { pt: "Há uma livraria nesta rua?", en: "Is there a bookshop on this street?" },
      { pt: "Este casaco é esquisito.", en: "This coat is strange." },
    ],
    practice: [
      choose("Para abrir, ___ a porta.", "To open it, pull the door.", "puxe", ["empurre", "feche"], "It sounds like “push” and means the opposite."),
      choose("Vou à ___ estudar.", "I'm going to the library to study.", "biblioteca", ["livraria", "papelaria"], "This place lends books. It doesn't sell them."),
      build("These shoes are strange.", "Estes sapatos são esquisitos.", "Start with “these”. The describing word is plural too.", ["esquisito"], ["São esquisitos estes sapatos."]),
      type("Is there a bookshop near here?", "Há uma livraria aqui perto?", "Há, then the place that sells books, then “near here”.", ["Há alguma livraria aqui perto?", "Há uma livraria perto daqui?", "Há alguma livraria perto daqui?", "Há aqui perto uma livraria?", "Há aqui perto alguma livraria?", "Há uma livraria aqui ao pé?", "Há alguma livraria aqui ao pé?", "Há uma livraria por perto?", "Há alguma livraria por perto?"]),
    ],
  },
  {
    id: "through_in_a",
    title: "More small words that join up",
    pattern: "por + o = pelo, em + um = num",
    explanation:
      "Por means “through”, “along” or “by”. Before a noun it joins the word for “the”: pelo, pela. In Portugal em usually joins um and uma as well: num café, numa rua. De um and dum are both correct, and dum is more common in speech.",
    examples: [
      { pt: "Siga pela rua principal.", en: "Go along the main street." },
      { pt: "Passe pelo jardim.", en: "Go through the garden." },
      { pt: "Moro numa rua calma.", en: "I live on a quiet street." },
    ],
    practice: [
      choose("Siga ___ rua principal.", "Go along the main street.", "pela", ["pelo", "por"], "Join “along” with “the”. Rua is feminine."),
      choose("O café fica ___ praça pequena.", "The café is in a small square.", "numa", ["num", "na"], "You need “in a”, not “in the”. Praça is feminine."),
      build("Go through the garden and turn left.", "Passe pelo jardim e vire à esquerda.", "Join “through” with the o of o jardim.", ["pela"]),
      type("I live in a small apartment.", "Moro num apartamento pequeno.", "Em joins with um.", ["Vivo num apartamento pequeno.", "Moro num pequeno apartamento.", "Vivo num pequeno apartamento."]),
    ],
  },
  {
    id: "words_ty_ly",
    title: "More words you almost know",
    pattern: "-ty → -dade, -ly → -mente",
    explanation:
      "Many words in -ty end in -dade, and they're feminine: a cidade, a eletricidade. Many words in -ly end in -mente: normalmente. The last e is barely spoken. The guess doesn't always work: a party is uma festa, and early is cedo.",
    examples: [
      { pt: "A eletricidade está incluída?", en: "Is electricity included?" },
      { pt: "A cidade fica a dez minutos.", en: "The city is ten minutes away." },
      { pt: "Normalmente, a rua é calma.", en: "The street is normally quiet." },
    ],
    practice: [
      choose("A ___ está incluída na renda?", "Is the electricity included in the rent?", "eletricidade", ["elétrico", "eletricidades"], "Swap -ty for -dade, and keep it singular."),
      choose("___, o prédio é calmo.", "The building is normally quiet.", "Normalmente", ["Normal", "Normalidade"], "Swap -ly for -mente."),
      build("The city is ten minutes away.", "A cidade fica a dez minutos.", "Use fica, then a before the time.", ["em"]),
      type("I normally work at home.", "Normalmente trabalho em casa.", "Swap -ly for -mente. Work ends in -o for “I”.", ["Normalmente eu trabalho em casa.", "Costumo trabalhar em casa.", "Trabalho normalmente em casa.", "Trabalho em casa normalmente."]),
    ],
  },
];

export const LESSONS: readonly Lesson[] = [...FIRST_LESSONS, ...DAILY_LESSONS, ...NEXT_LESSONS, ...WORD_LESSONS];

export const findLesson = (id: string): Lesson | undefined => id === LOOM.id ? LOOM : LESSONS.find((lesson) => lesson.id === id) ?? EXTENSIONS.find((lesson) => lesson.id === id) ?? CHECKPOINTS.find(lesson => lesson.id === id);
