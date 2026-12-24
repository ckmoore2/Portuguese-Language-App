import { ADVANCED } from "@/lib/content/advanced";
import type { Example } from "./lessons";

/**
 * Short writing. The app checks for each point on the learner's own device, so it works with no AI.
 * The check looks for typical wording. It can miss a good sentence, so it never fails anyone.
 */
export interface WritingPoint {
  /** What the message has to do. */
  ask: string;
  /** Shown when the check doesn't find it. A clue, not the answer. */
  hint: string;
  /** Any one of these, ignoring accents and capitals. */
  anyOf: readonly string[];
}

export interface WritingTask {
  level?: "B1" | "B2" | "C1" | "C2";
  id: string;
  title: string;
  situation: string;
  points: readonly WritingPoint[];
  minWords: number;
  /** One possible answer, shown after the learner has tried. */
  model: readonly Example[];
}

/** Long enough for any task here, short enough to keep AI feedback cheap. */
export const MAX_WRITING_CHARS = 800;

const GREETING = ["bom dia", "boa tarde", "boa noite", "olá", "caro", "cara", "caros"];
const THANKS = ["obrigado", "obrigada", "agradeço"];
/** "Às" alone would match "as", so each time has its number. */
const HOURS = ["duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", ...Array.from({ length: 23 }, (_, i) => String(i + 2)).flatMap((hour) => [hour, `${hour}h`, `${hour}h15`, `${hour}h30`, `${hour}h45`])];
const AT_TIME = [...HOURS.map((hour) => `às ${hour}`), "à uma hora", "à uma da", "à uma e", "ao meio dia", "à meia noite"];
const ARRIVES = ["chega", "chego"].flatMap((verb) => [...AT_TIME, "por volta", "pelas"].map((time) => `${verb} ${time}`));
const FORMAL_GREETING = [...GREETING, "exmo", "exma", "exmos", "exmas", "ex mo", "ex ma", "ex mos", "ex mas", "estimado", "estimada", "estimados", "estimadas"];
const CLOSING = ["cumprimentos", "beijinhos", "abraço", "até logo", "até amanhã", "até já", "até breve", "até domingo", "até sábado", "até segunda", "até terça", "até quarta", "até quinta", "até sexta", "até mais", "até depois", "até à próxima", "beijo", "beijos", "beijinho", "abraços", "adeus", "xau"];
const POLITE = ["queria", "gostava", "gostaria", "podia", "podiam", "pode", "podem", "poderia", "poderiam", "posso", "é possível", "era possível", "seria possível", "será possível", "agradecia"];

export const WRITING_TASKS: readonly WritingTask[] = [
  {
    id: "w_pattern_note",
    title: "A quick status note",
    situation: "Leave a short note for a colleague about a folder and a system issue. Use connecting words and familiar cognates.",
    minWords: 12,
    points: [
      { ask: "Say where something is using na or no", hint: "Join em with o or a.", anyOf: ["na", "no", "num", "numa"] },
      { ask: "Add a connector", hint: "Try mas, ainda não, se or porque.", anyOf: ["mas", "ainda não", "se", "porque"] },
      { ask: "Use a cognate ending in -ção, -dade or -mente", hint: "Examples: informação, solução, realidade, normalmente.", anyOf: ["informação", "solução", "realidade", "possibilidade", "normalmente", "rapidamente", "simplesmente", "naturalmente", "apresentação", "marcação", "situação", "informações", "soluções", "atualização", "aplicação", "cidade", "nação", "eletricidade", "atualmente"] },
    ],
    model: [
      { pt: "A informação está na pasta, mas o sistema ainda não está a funcionar normalmente. Se o problema continuar, fale comigo na segunda-feira.", en: "The information is in the folder, but the system still isn't working normally. If the problem continues, speak with me on Monday." },
    ],
  },
  {
    id: "w_cafe_order",
    title: "Order for a friend",
    situation: "You're at work and a friend is at the café. Send a message with your order.",
    minWords: 8,
    points: [
      { ask: "Say hello", hint: "Start with olá or a time-of-day greeting.", anyOf: GREETING },
      { ask: "Ask for a drink and something to eat", hint: "Use the polite “I'd like” from the lesson.", anyOf: ["queria", "quero", "gostava", "pode ser", "podes trazer", "podias trazer", "podes pedir", "podias pedir", "podes comprar", "podias comprar", "traz", "trazes me", "pede", "pedes me", "para mim", "apetece me", "apetecia me"] },
      { ask: "Say thank you", hint: "A man writes one ending and a woman writes the other.", anyOf: THANKS },
    ],
    model: [
      { pt: "Olá! Queria uma meia de leite e uma torrada, se faz favor. Obrigada!", en: "Hi! I'd like a coffee with milk and toast, please. Thanks!" },
    ],
  },
  {
    id: "w_meeting_point",
    title: "Where and when",
    situation: "You're meeting a friend at the station. Write to say where you'll be and when your train arrives.",
    minWords: 10,
    points: [
      { ask: "Say where you are, or where to meet", hint: "Use fica, estou or encontramo-nos with a place.", anyOf: ["fica", "estou", "encontramo nos", "vou estar", "espera", "estação"] },
      { ask: "Say when the train arrives", hint: "Use chega and the word for “at” with a time.", anyOf: ARRIVES },
      { ask: "Close the message", hint: "End with a short goodbye.", anyOf: CLOSING },
    ],
    model: [
      { pt: "O meu comboio chega às dez e um quarto. Encontramo-nos à porta da estação? Até já!", en: "My train arrives at a quarter past ten. Shall we meet at the station door? See you soon!" },
    ],
  },
  {
    id: "w_introduce",
    title: "Introduce yourself",
    situation: "Write a short introduction for a Portuguese class. Use a made-up person if you like.",
    minWords: 12,
    points: [
      { ask: "Give a name", hint: "Verb first, then a hyphen and me.", anyOf: ["chamo me", "o meu nome é", "sou o", "sou a"] },
      { ask: "Say where the person is from", hint: "Use sou, and join de with the article.", anyOf: ["sou de", "sou do", "sou da", "sou dos", "sou das", "sou americano", "sou americana", "sou natural", "venho de", "venho do", "venho da", "venho dos", "nasci"] },
      { ask: "Say what the person does or studies", hint: "Leave out the word for “a” before a job.", anyOf: ["sou professor", "sou professora", "sou enfermeiro", "sou enfermeira", "sou engenheiro", "sou engenheira", "sou estudante", "sou reformado", "sou reformada", "estou reformado", "estou reformada", "estou desempregado", "estou desempregada", "sou aluno", "sou aluna", "sou médico", "sou médica", "sou advogado", "sou advogada", "sou programador", "sou programadora", "sou cozinheiro", "sou cozinheira", "sou motorista", "sou artista", "sou jornalista", "sou escritor", "sou escritora", "trabalho", "estudo", "a minha profissão"] },
    ],
    model: [
      { pt: "Bom dia! Chamo-me Ruth. Sou dos Estados Unidos, de Detroit. Sou enfermeira e trabalho num hospital.", en: "Good morning! My name is Ruth. I'm from the United States, from Detroit. I'm a nurse and I work at a hospital." },
    ],
  },
  {
    id: "w_describe_person",
    title: "Describe someone",
    situation: "A friend is picking up a guest you invited. Describe the person so your friend can find them. Anyone will do, real or made up.",
    minWords: 10,
    points: [
      { ask: "Say who it is", hint: "Use é with a name or a family word.", anyOf: ["é o", "é a", "é um", "é uma", "chama se", "o meu", "a minha"] },
      { ask: "Say what they look like", hint: "Think of height, hair or clothes: é alto, tem cabelo curto…", anyOf: ["alto", "alta", "baixo", "baixa", "cabelo", "óculos", "olhos", "barba", "magro", "magra", "forte", "casaco", "vestido", "camisola", "chapéu", "moreno", "morena", "loiro", "loira", "ruivo", "ruiva", "careca", "bigode", "jovem", "camisa", "calças", "saia", "mochila"] },
      { ask: "Say what kind of person they are", hint: "Character takes é, not está.", anyOf: ["simpático", "simpática", "divertido", "divertida", "calmo", "calma", "tímido", "tímida", "alegre", "inteligente", "sério", "séria", "engraçado", "engraçada", "querido", "querida", "bem disposto", "bem disposta", "amável", "boa pessoa", "generoso", "generosa", "paciente"] },
    ],
    model: [
      { pt: "É a minha irmã, a Simone. É alta, tem cabelo curto e óculos. É muito simpática!", en: "It's my sister, Simone. She's tall, and she has short hair and glasses. She's very nice!" },
    ],
  },
  {
    id: "w_my_day",
    title: "A normal day",
    situation: "Someone at a language exchange asks what your days are like. Tell them, with at least two times.",
    minWords: 15,
    points: [
      { ask: "Say when the day starts", hint: "Getting up carries me after the verb.", anyOf: ["levanto me", "acordo", "me levanto", "dia começa", "começo o dia"] },
      { ask: "Say what you do next", hint: "Use verbs that end in -o: trabalho, almoço, estudo…", anyOf: ["trabalho", "almoço", "estudo", "tomo", "apanho", "saio", "vou", "passeio", "faço", "leio", "cozinho"] },
      { ask: "Say when it ends", hint: "Going to bed carries me too.", anyOf: ["deito me", "me deito", "durmo", "vou dormir", "vou para a cama", "deitar me", "me deitar", "adormeço", "janto"] },
    ],
    model: [
      { pt: "Levanto-me às sete e tomo o pequeno-almoço em casa. Trabalho das nove às cinco. À noite, leio um pouco e deito-me às onze.", en: "I get up at seven and have breakfast at home. I work from nine to five. In the evening, I read a little and go to bed at eleven." },
    ],
  },
  {
    id: "w_shopping_note",
    title: "A shopping note",
    situation: "Leave a note for the person you live with. You need three things from the market.",
    minWords: 10,
    points: [
      { ask: "Say you need something", hint: "Remember the small word that always follows this verb.", anyOf: ["preciso de", "precisamos de", "preciso do", "preciso da", "preciso dos", "preciso das", "precisamos do", "precisamos da", "precisamos dos", "precisamos das", "podes comprar", "podes trazer", "compra", "traz", "falta", "faltam"] },
      { ask: "Give an amount", hint: "Use um quilo, meia dúzia or um pacote.", anyOf: ["quilo", "quilos", "dúzia", "pacote", "pacotes", "fatia", "fatias", "litro", "litros", "garrafa", "garrafas", "grama", "gramas", "caixa", "caixas", "lata", "latas", "frasco", "frascos", "saco", "sacos"] },
      { ask: "Say thank you", hint: "A man writes one ending and a woman writes the other.", anyOf: THANKS },
    ],
    model: [
      { pt: "Olá! Vais ao mercado? Preciso de um quilo de maçãs, de meia dúzia de ovos e de um pão. Obrigado!", en: "Hi! Are you going to the market? I need a kilo of apples, half a dozen eggs and a loaf of bread. Thanks!" },
    ],
  },
  {
    id: "w_clothes_exchange",
    title: "The wrong size",
    situation: "You bought something online and it doesn't fit. Write to the shop.",
    minWords: 12,
    points: [
      { ask: "Greet them", hint: "Use a time-of-day greeting.", anyOf: GREETING },
      { ask: "Say what you bought", hint: "Use comprei and name the thing.", anyOf: ["comprei", "encomendei", "encomenda", "recebi"] },
      { ask: "Say what's wrong with it", hint: "Think of grande (big), pequeno (small) or the word for size.", anyOf: ["grande", "grandes", "pequeno", "pequena", "pequenos", "pequenas", "curto", "curta", "apertado", "apertada", "apertados", "apertadas", "curtos", "curtas", "comprido", "comprida", "compridos", "compridas", "largo", "larga", "largos", "largas", "serve", "servem", "tamanho", "número"] },
      { ask: "Ask politely for another one", hint: "Use queria or podia.", anyOf: POLITE },
    ],
    model: [
      { pt: "Boa tarde. Comprei uns sapatos no vosso site, mas são demasiado pequenos. Queria trocá-los por um número maior. Obrigada.", en: "Good afternoon. I bought some shoes on your website, but they're too small. I'd like to exchange them for a bigger size. Thank you." },
    ],
  },
  {
    id: "w_cancel_plans",
    title: "A change of plans",
    situation: "You were going to have dinner with a friend, but you have a cold. Write to them. The cold is made up.",
    minWords: 10,
    points: [
      { ask: "Say sorry", hint: "Use desculpa with a friend.", anyOf: ["desculpa", "desculpe", "lamento", "tenho pena"] },
      { ask: "Say how you feel", hint: "Use tenho for a fever or a headache. For a cold, use estou.", anyOf: ["tenho febre", "tenho dores", "tenho uma", "constipado", "constipada", "doente", "estou com", "estou mal", "sinto me", "me sinto", "dói me", "doem me"] },
      { ask: "Say what you have to do", hint: "Use tenho de and a plain verb.", anyOf: ["tenho de", "tenho que", "preciso de", "não posso"] },
    ],
    model: [
      { pt: "Olá, Paulo. Desculpa, mas não posso ir jantar. Tenho febre e tenho de ficar em casa. Pode ser no sábado?", en: "Hi, Paulo. Sorry, but I can't come to dinner. I have a fever and I have to stay home. How about Saturday?" },
    ],
  },
  {
    id: "w_invite",
    title: "An invitation",
    situation: "Invite a friend to do something with you this weekend.",
    minWords: 10,
    points: [
      { ask: "Say what you're planning", hint: "Use vou and a plain verb.", anyOf: ["vou", "vamos", "estou a pensar", "gostava de", "queria"] },
      { ask: "Invite them", hint: "With a friend, the verb ends in -s.", anyOf: ["queres", "querias", "podes", "gostavas", "que tal", "vens", "apetece te", "vamos"] },
      { ask: "Say when", hint: "Name a day or a time.", anyOf: ["sábado", "domingo", ...AT_TIME, "amanhã", "de manhã", "à tarde", "à noite", "fim de semana", "sexta", "hoje"] },
    ],
    model: [
      { pt: "Olá, Nia! No sábado vou ao cinema com a minha irmã. Queres vir connosco? O filme é às seis.", en: "Hi, Nia! On Saturday I'm going to the movies with my sister. Do you want to come with us? The movie is at six." },
    ],
  },
  {
    id: "w_directions",
    title: "How to get here",
    situation: "A friend is coming to a café you know. Write directions from the nearest station.",
    minWords: 14,
    points: [
      { ask: "Give a direction", hint: "With a friend, use vai, vira and segue. With a stranger, use vá, vire and siga.", anyOf: ["vira", "viras", "vire", "segue", "segues", "siga", "vai", "vais", "vá", "sai", "sais", "saia", "anda", "andas", "ande"] },
      { ask: "Add a second step", hint: "Think of crossing, going up or passing something.", anyOf: ["atravessa", "atravessas", "atravesse", "sobe", "sobes", "suba", "desce", "desces", "desça", "passa", "passas", "passe", "depois", "a seguir"] },
      { ask: "Say what it's next to", hint: "Use fica with ao lado, em frente a or perto.", anyOf: ["ao lado", "ao pé", "em frente ao", "em frente à", "em frente do", "em frente da", "perto", "junto", "entre", "fica à direita", "fica à esquerda"] },
    ],
    model: [
      { pt: "Sai da estação, vira à direita e segue em frente. Depois atravessa a rua. O café fica ao lado da farmácia.", en: "Leave the station, turn right and go straight ahead. Then cross the street. The café is next to the pharmacy." },
    ],
  },
  {
    id: "w_compare_homes",
    title: "Which apartment?",
    situation: "You saw two apartments. Tell a friend which one you prefer and why.",
    minWords: 14,
    points: [
      { ask: "Compare them", hint: "Use mais … do que, or melhor and maior.", anyOf: ["mais", "menos", "maior", "melhor", "pior", "tão"] },
      { ask: "Give your opinion", hint: "Use prefiro, or acho que with a full sentence.", anyOf: ["acho", "prefiro", "preferia", "na minha opinião", "gosto mais", "gostei mais", "penso que", "creio que", "parece me"] },
      { ask: "Give a reason", hint: "One word joins the reason.", anyOf: ["porque", "por isso", "como", "pois", "já que", "por causa"] },
    ],
    model: [
      { pt: "O primeiro apartamento é maior do que o segundo, mas é mais caro. Prefiro o segundo, porque tem varanda e fica perto do metro.", en: "The first apartment is bigger than the second, but it's more expensive. I prefer the second because it has a balcony and it's near the metro." },
    ],
  },
  {
    id: "w_yesterday",
    title: "What I did yesterday",
    situation: "Write to a friend about yesterday. Mention at least three things you did.",
    minWords: 15,
    points: [
      { ask: "Say when", hint: "One word means yesterday.", anyOf: ["ontem", "anteontem", "no sábado", "no domingo", "na segunda", "na terça", "na quarta", "na quinta", "na sexta", "na semana passada"] },
      { ask: "Use a regular past verb", hint: "For yourself, -ar verbs end in -ei.", anyOf: ["falei", "trabalhei", "comprei", "comi", "bebi", "almocei", "jantei", "visitei", "telefonei", "encontrei", "cozinhei", "estudei", "conheci", "escrevi", "li", "abri", "saí", "acordei", "levantei me", "tomei", "fiquei", "passei", "cheguei", "andei", "passeei", "limpei", "joguei", "apanhei", "gostei", "ouvi", "dormi", "corri", "deitei me"] },
      { ask: "Use fui, tive, fiz or estive", hint: "These four don't follow the pattern.", anyOf: ["fui", "tive", "fiz", "estive", "fomos", "fizemos", "tivemos", "estivemos"] },
    ],
    model: [
      { pt: "Ontem trabalhei até às cinco. Depois fui ao mercado e comprei peixe. À noite, fiz o jantar e vi um filme.", en: "Yesterday I worked until five. Then I went to the market and bought fish. In the evening, I made dinner and watched a movie." },
    ],
  },
  {
    id: "w_then_and_now",
    title: "Then and now",
    situation: "Compare your life, or a made-up person's, ten years ago with today.",
    minWords: 15,
    points: [
      { ask: "Say how things used to be", hint: "Use the background form: vivia, tinha, trabalhava.", anyOf: ["vivia", "morava", "tinha", "trabalhava", "era", "ia", "gostava", "estudava", "jogava", "costumava", "havia", "fazia", "estava", "andava", "comia", "falava", "podia", "saía", "viajava", "passava"] },
      { ask: "Say how things are now", hint: "Use the present with agora or hoje.", anyOf: ["agora", "hoje", "atualmente", "já não"] },
      { ask: "Say how long something has been true", hint: "Use há with a length of time, or desde with a starting point.", anyOf: ["há", "desde"] },
    ],
    model: [
      { pt: "Há dez anos vivia em Chicago e trabalhava num banco. Agora vivo em Coimbra e estudo português desde janeiro.", en: "Ten years ago I lived in Chicago and worked at a bank. Now I live in Coimbra, and I've been studying Portuguese since January." },
    ],
  },
  {
    id: "w_formal_email",
    title: "A formal email",
    situation: "You booked an appointment at a public office and can't go. Write to change it. Don't put real ID numbers here.",
    minWords: 20,
    points: [
      { ask: "Greet them", hint: "Use a time-of-day greeting.", anyOf: FORMAL_GREETING },
      { ask: "Say why you're writing", hint: "Try the phrase that means “because of”.", anyOf: ["escrevo", "por causa", "marcação", "marcado", "marcada", "marquei", "agendamento", "não posso", "não vou poder", "não vou conseguir", "não consigo", "não poderei"] },
      { ask: "Ask for a new date politely", hint: "Use queria or podia.", anyOf: POLITE },
      { ask: "Close formally", hint: "Three words after com: “the best regards”.", anyOf: ["cumprimentos", "atenciosamente", "atentamente"] },
    ],
    model: [
      { pt: "Bom dia. Escrevo por causa da minha marcação de quinta-feira.", en: "Good morning. I'm writing about my appointment on Thursday." },
      { pt: "Infelizmente, não posso ir nesse dia. Podia marcar outra data?", en: "Unfortunately, I can't go that day. Could I arrange another date?" },
      { pt: "Fico à espera da sua resposta.", en: "I look forward to your reply." },
      { pt: "Com os melhores cumprimentos, Marcus Allen", en: "Kind regards, Marcus Allen" },
    ],
  },
];

export const findWriting = (id: string): WritingTask | undefined => WRITING_TASKS.find((task) => task.id === id) ?? ADVANCED.find(unit => unit.writing.id === id)?.writing;
