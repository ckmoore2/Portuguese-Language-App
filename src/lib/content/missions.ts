import type { MissionType, Region } from "@/lib/domain";
import type { Mission, MissionItem, Objective } from "@/lib/game/types";

/** The six activities from the Cascading Café brief. Every mission reuses them. */
function objectives(identify: string, request: string): readonly Objective[] {
  return [
    {
      id: "identify",
      title: identify,
      activities: [
        { kind: "read_select", rounds: 2 },
        { kind: "hear_select", rounds: 2 },
        { kind: "say_item", rounds: 2 },
      ],
    },
    {
      id: "request",
      title: request,
      activities: [
        { kind: "read_order", rounds: 1 },
        { kind: "hear_order", rounds: 1 },
        { kind: "say_order", rounds: 1 },
      ],
    },
  ];
}

const POLITE_REQUEST = { ptIntro: "Queria", ptClose: ", se faz favor.", enIntro: "I'd like", enClose: ", please." };

export const MISSIONS: Record<MissionType, Mission> = {
  cascading_cafe: {
    type: "cascading_cafe",
    title: "Cascading Café",
    skill: "Utilizing a menu",
    learningGoal: "Get comfortable reading, hearing and ordering from a café menu.",
    board: "Ementa",
    objectives: objectives("Identify menu items", "Place an order"),
    order: POLITE_REQUEST,
    items: [
      { id: "cafe", label: "café", phrase: "um café", en: "an espresso", icon: "espresso", headword: "café", note: "Asking for um café gets you an espresso anywhere in Portugal.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/queiras" },
      { id: "galao", label: "galão", phrase: "um galão", en: "a milky coffee in a tall glass", icon: "tallGlass", headword: "galão" },
      { id: "meia_de_leite", label: "meia de leite", phrase: "uma meia de leite", en: "a coffee with milk in a cup", icon: "milkyCup", headword: "meia", checkedAt: "https://www.infopedia.pt/dicionarios/lingua-portuguesa/meia%20de%20leite" },
      { id: "cha", label: "chá", phrase: "um chá", en: "a tea", icon: "tea", headword: "chá" },
      { id: "sumo_laranja", label: "sumo de laranja", phrase: "um sumo de laranja", en: "an orange juice", icon: "juice", headword: "sumo", note: "Sumo in Portugal, suco in Brazil." },
      { id: "agua_sem_gas", label: "água sem gás", phrase: "uma água sem gás", en: "a still water", icon: "water", headword: "água" },
      { id: "torrada", label: "torrada", phrase: "uma torrada", en: "buttered toast", icon: "toast", headword: "torrada" },
      { id: "tosta_mista", label: "tosta-mista", phrase: "uma tosta-mista", en: "a toasted ham and cheese sandwich", icon: "melt", headword: "tosta-mista", checkedAt: "https://www.infopedia.pt/dicionarios/lingua-portuguesa/tosta-mista" },
      { id: "sandes_queijo", label: "sandes de queijo", phrase: "uma sandes de queijo", en: "a cheese sandwich", icon: "sandwich", headword: "sandes", note: "Sandes in Portugal, sanduíche in Brazil." },
      { id: "sopa_dia", label: "sopa do dia", phrase: "a sopa do dia", en: "the soup of the day", icon: "soup", headword: "sopa" },
      { id: "pastel_nata", label: "pastel de nata", phrase: "um pastel de nata", en: "a custard tart", icon: "tart", headword: "nata" },
      { id: "imperial", label: "imperial", phrase: "uma imperial", en: "a small draft beer", icon: "beer", headword: "imperial", regions: ["lisbon", "setubal", "algarve"], note: "In Porto and Coimbra, ask for um fino.", checkedAt: "https://www.superbock.pt/en/world-of-beer/beer-culture/articles/draft-beer-or-tap-beer-6-fun-facts-about-beer-on-tap" },
      { id: "fino", label: "fino", phrase: "um fino", en: "a small draft beer", icon: "beer", headword: "fino", regions: ["porto", "coimbra"], note: "In Lisbon and the south, ask for uma imperial.", checkedAt: "https://www.superbock.pt/en/world-of-beer/beer-culture/articles/draft-beer-or-tap-beer-6-fun-facts-about-beer-on-tap" },
      { id: "pastel_bacalhau", label: "pastel de bacalhau", phrase: "um pastel de bacalhau", en: "a codfish cake", icon: "fish", headword: "bacalhau", regions: ["lisbon"] },
      { id: "francesinha", label: "francesinha", phrase: "uma francesinha", en: "Porto's layered meat sandwich with sauce", icon: "stack", headword: "francesinha", regions: ["porto"] },
      { id: "choco_frito", label: "choco frito", phrase: "um prato de choco frito", en: "a plate of fried cuttlefish", icon: "fish", headword: "choco", regions: ["setubal"], checkedAt: "https://www.visitlisboa.com/pt-pt/locais/choco-frito-de-setubal" },
      { id: "moscatel", label: "moscatel", phrase: "um moscatel", en: "a sweet muscat wine", icon: "wine", headword: "moscatel", regions: ["setubal"] },
      { id: "santa_clara", label: "pastel de Santa Clara", phrase: "um pastel de Santa Clara", en: "a Santa Clara almond pastry", icon: "cake", headword: "pastel", regions: ["coimbra"] },
      { id: "chanfana", label: "chanfana", phrase: "um prato de chanfana", en: "a plate of goat stewed in red wine", icon: "pot", headword: "chanfana", regions: ["coimbra"], checkedAt: "https://www.infopedia.pt/dicionarios/lingua-portuguesa/chanfana" },
      { id: "dom_rodrigo", label: "dom-rodrigo", phrase: "um dom-rodrigo", en: "an Algarve egg and almond sweet", icon: "sweet", headword: "dom-rodrigo", regions: ["algarve"], checkedAt: "https://dicionario.priberam.org/pt-pt/dom-rodrigo" },
      { id: "cataplana", label: "cataplana de marisco", phrase: "uma cataplana de marisco", en: "a seafood cataplana", icon: "pot", headword: "cataplana", regions: ["algarve"], checkedAt: "https://dicionario.priberam.org/cataplana" },
    ],
  },
  transit_ticket: {
    type: "transit_ticket",
    title: "Next Stop",
    skill: "Buying tickets",
    learningGoal: "Ask for the right ticket and understand what the clerk says back.",
    board: "Bilheteira",
    objectives: objectives("Identify tickets and passes", "Ask at the window"),
    order: POLITE_REQUEST,
    items: [
      { id: "so_ida", label: "bilhete só de ida", phrase: "um bilhete só de ida", en: "a one-way ticket", icon: "ticket", headword: "bilhete", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/bilhete" },
      { id: "ida_volta", label: "bilhete de ida e volta", phrase: "um bilhete de ida e volta", en: "a round-trip ticket", icon: "roundTrip", headword: "bilhete", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/bilhete" },
      { id: "passe_mensal", label: "passe mensal", phrase: "um passe mensal", en: "a monthly pass", icon: "calendar", headword: "passe" },
      { id: "horario", label: "horário", phrase: "um horário", en: "a timetable", icon: "clock", headword: "horário" },
      { id: "recibo", label: "recibo", phrase: "um recibo", en: "a receipt", icon: "receipt", headword: "recibo" },
      { id: "mapa", label: "mapa da rede", phrase: "um mapa da rede", en: "a network map", icon: "map", headword: "rede" },
      { id: "bilhete_centro", label: "bilhete para o centro", phrase: "um bilhete para o centro", en: "a ticket to the city center", icon: "city", headword: "centro" },
      { id: "navegante", label: "cartão Navegante", phrase: "um cartão Navegante", en: "a Navegante transit card", icon: "card", headword: "cartão", regions: ["lisbon", "setubal"] },
      { id: "andante", label: "cartão Andante", phrase: "um cartão Andante", en: "an Andante transit card", icon: "card", headword: "cartão", regions: ["porto"] },
      { id: "bilhete_aeroporto", label: "bilhete para o aeroporto", phrase: "um bilhete para o aeroporto", en: "a ticket to the airport", icon: "plane", headword: "aeroporto", regions: ["lisbon", "porto"] },
      { id: "bilhete_lisboa", label: "bilhete para Lisboa", phrase: "um bilhete para Lisboa", en: "a ticket to Lisbon", icon: "train", headword: "bilhete", regions: ["setubal", "coimbra", "algarve"] },
    ],
  },
  apartment_viewing: {
    type: "apartment_viewing",
    title: "Finding Home",
    skill: "Describing a place to rent",
    learningGoal: "Say what you need in an apartment and catch it when a landlord says it.",
    board: "Características",
    objectives: objectives("Identify features", "Say what you're looking for"),
    order: { ptIntro: "Procuro um apartamento com", ptClose: ".", enIntro: "I'm looking for an apartment with", enClose: "." },
    items: [
      { id: "varanda", label: "varanda", phrase: "varanda", en: "a balcony", icon: "balcony", headword: "varanda" },
      { id: "elevador", label: "elevador", phrase: "elevador", en: "an elevator", icon: "elevator", headword: "elevador" },
      { id: "garagem", label: "garagem", phrase: "garagem", en: "a garage", icon: "garage", headword: "garagem" },
      { id: "cozinha", label: "cozinha equipada", phrase: "cozinha equipada", en: "a fitted kitchen", icon: "kitchen", headword: "cozinha" },
      { id: "ar_condicionado", label: "ar condicionado", phrase: "ar condicionado", en: "air conditioning", icon: "ac", headword: "ar" },
      { id: "aquecimento", label: "aquecimento", phrase: "aquecimento", en: "heating", icon: "heating", headword: "aquecimento", note: "Ask. Many homes have no central heating." },
      { id: "dois_quartos", label: "dois quartos", phrase: "dois quartos", en: "two bedrooms", icon: "bed", headword: "quarto", note: "Listings write this as T2." },
      { id: "casa_banho", label: "duas casas de banho", phrase: "duas casas de banho", en: "two bathrooms", icon: "bath", headword: "casa", note: "Casa de banho in Portugal, banheiro in Brazil." },
      { id: "maquina_lavar", label: "máquina de lavar roupa", phrase: "máquina de lavar roupa", en: "a washing machine", icon: "washer", headword: "máquina" },
    ],
  },
  pharmacy_visit: {
    type: "pharmacy_visit",
    title: "At the Pharmacy",
    skill: "Asking for everyday items",
    learningGoal: "Ask for common items at a farmácia. This is language practice, not medical advice.",
    board: "Farmácia",
    objectives: objectives("Identify items", "Ask at the counter"),
    order: POLITE_REQUEST,
    items: [
      { id: "pensos", label: "pensos rápidos", phrase: "pensos rápidos", en: "adhesive bandages", icon: "bandage", headword: "penso", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/pensos" },
      { id: "protetor_solar", label: "protetor solar", phrase: "protetor solar", en: "sunscreen", icon: "sun", headword: "protetor" },
      { id: "termometro", label: "termómetro", phrase: "um termómetro", en: "a thermometer", icon: "thermometer", headword: "termómetro" },
      { id: "escova", label: "escova de dentes", phrase: "uma escova de dentes", en: "a toothbrush", icon: "toothbrush", headword: "escova" },
      { id: "pasta", label: "pasta de dentes", phrase: "pasta de dentes", en: "toothpaste", icon: "toothpaste", headword: "pasta" },
      { id: "xarope", label: "xarope para a tosse", phrase: "um xarope para a tosse", en: "a cough syrup", icon: "syrup", headword: "xarope" },
      { id: "gotas", label: "gotas para os olhos", phrase: "gotas para os olhos", en: "eye drops", icon: "eye", headword: "gota" },
      { id: "creme", label: "creme hidratante", phrase: "um creme hidratante", en: "a moisturizer", icon: "cream", headword: "creme" },
      { id: "repelente", label: "repelente de insetos", phrase: "repelente de insetos", en: "insect repellent", icon: "bug", headword: "repelente" },
    ],
  },
};

export function itemsForRegion(mission: Mission, region: Region): MissionItem[] {
  return mission.items.filter((item) => !item.regions || item.regions.includes(region));
}

export function findItem(id: string): MissionItem | undefined {
  for (const mission of Object.values(MISSIONS)) {
    const item = mission.items.find((candidate) => candidate.id === id);
    if (item) return item;
  }
  return undefined;
}
