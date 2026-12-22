import type { Example } from "./lessons";

/** Short graded input. Tap a glossed word for its meaning; each lookup feeds the learner's friction log. */
export interface Story {
  id: string;
  title: string;
  titleEn: string;
  lines: readonly Example[];
  glosses: Readonly<Record<string, string>>;
  question: { prompt: string; options: readonly string[]; answer: number };
}

export const STORIES: readonly Story[] = [
  {
    id: "cafe_da_esquina",
    title: "O café da esquina",
    titleEn: "The corner café",
    lines: [
      { pt: "A Nia mora em Portugal há duas semanas.", en: "Nia has been living in Portugal for two weeks." },
      { pt: "Todas as manhãs, vai ao café da esquina.", en: "Every morning she goes to the corner café." },
      { pt: "Pede uma meia de leite e uma torrada.", en: "She orders a coffee with milk and toast." },
      { pt: "O empregado já sabe o nome dela.", en: "The waiter already knows her name." },
      { pt: "Hoje, ela pergunta: «Posso pagar com cartão?»", en: "Today she asks, “Can I pay by card?”" },
      { pt: "Ele sorri e responde: «Claro que sim!»", en: "He smiles and answers, “Of course!”" },
    ],
    glosses: { mora: "lives", há: "for (time so far)", esquina: "corner", pede: "orders, asks for", empregado: "waiter", sabe: "knows", posso: "can I", cartão: "card", sorri: "smiles" },
    question: { prompt: "What does Nia want to know?", options: ["Whether she can pay by card", "The waiter's name", "What time the café closes"], answer: 0 },
  },
  {
    id: "comboio_das_nove",
    title: "O comboio das nove",
    titleEn: "The nine o'clock train",
    lines: [
      { pt: "O Marcus está na estação de comboios.", en: "Marcus is at the train station." },
      { pt: "O comboio parte às nove e dez.", en: "The train leaves at ten past nine." },
      { pt: "Ele compra um bilhete de ida e volta.", en: "He buys a round-trip ticket." },
      { pt: "Antes de entrar, valida o bilhete.", en: "Before boarding, he validates the ticket." },
      { pt: "A viagem é curta e ele senta-se à janela.", en: "The trip is short and he sits by the window." },
      { pt: "Quando chega, telefona a uma amiga: «Já cheguei!»", en: "When he arrives, he calls a friend: “I'm here!”" },
    ],
    glosses: { estação: "station", comboios: "trains", parte: "leaves", compra: "buys", antes: "before", valida: "validates", viagem: "trip", curta: "short", janela: "window", chega: "arrives" },
    question: { prompt: "What does Marcus do before he boards?", options: ["Calls a friend", "Validates his ticket", "Buys a monthly pass"], answer: 1 },
  },
  {
    id: "visita_apartamento",
    title: "A visita ao apartamento",
    titleEn: "The apartment viewing",
    lines: [
      { pt: "A Denise procura um apartamento com varanda.", en: "Denise is looking for an apartment with a balcony." },
      { pt: "O senhorio mostra-lhe a cozinha e os dois quartos.", en: "The landlord shows her the kitchen and the two bedrooms." },
      { pt: "«O aquecimento está incluído?», pergunta ela.", en: "“Is heating included?” she asks." },
      { pt: "«Não, mas o apartamento tem muita luz», diz ele.", en: "“No, but the apartment gets a lot of light,” he says." },
      { pt: "A Denise gosta da casa, mas quer ler o contrato primeiro.", en: "Denise likes the place, but she wants to read the contract first." },
      { pt: "«Posso responder amanhã?»", en: "“Can I answer tomorrow?”" },
    ],
    glosses: { procura: "is looking for", senhorio: "landlord", mostra: "shows", cozinha: "kitchen", quartos: "bedrooms", aquecimento: "heating", luz: "light", contrato: "contract", primeiro: "first", amanhã: "tomorrow" },
    question: { prompt: "Why doesn't Denise say yes right away?", options: ["There is no balcony", "The kitchen is too small", "She wants to read the contract"], answer: 2 },
  },
];
