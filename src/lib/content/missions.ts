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
    realLife: {
      inPortugal: "Order at a café counter in Portuguese. If they answer in English, keep going in Portuguese.",
      anywhere: "Find a Portuguese café's menu online and order a full breakfast out loud.",
    },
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
    realLife: {
      inPortugal: "Buy your next ticket from a person instead of the machine.",
      anywhere: "Look up a train on the CP website and say which ticket you'd ask for.",
    },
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
    realLife: {
      inPortugal: "Read three listings in a window and say what each one has.",
      anywhere: "Open a Portuguese listings site and describe three apartments out loud.",
    },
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
    realLife: {
      inPortugal: "Ask for one everyday item at a pharmacy.",
      anywhere: "Name five things in your bathroom in Portuguese before you use them.",
    },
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
  market_day: {
    type: "market_day",
    title: "Market Day",
    skill: "Shopping for food",
    learningGoal: "Ask for food by weight and number, and catch it when the seller repeats it.",
    board: "Mercado",
    realLife: {
      inPortugal: "Buy fruit at a stall. Ask by weight, and repeat the price back.",
      anywhere: "Write your next grocery list in Portuguese and shop from it.",
    },
    objectives: objectives("Identify the shopping", "Ask at the stall"),
    order: POLITE_REQUEST,
    items: [
      { id: "tomates", label: "tomates", phrase: "meio quilo de tomates", en: "half a kilo of tomatoes", icon: "tomato", headword: "tomate", note: "Half is meio with quilo, but meia with dúzia.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/tomate" },
      { id: "macas", label: "maçãs", phrase: "um quilo de maçãs", en: "a kilo of apples", icon: "apple", headword: "maçã", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/ma%C3%A7%C3%A3" },
      { id: "cenouras", label: "cenouras", phrase: "um quilo de cenouras", en: "a kilo of carrots", icon: "carrot", headword: "cenoura", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/cenoura" },
      { id: "ovos", label: "ovos", phrase: "meia dúzia de ovos", en: "half a dozen eggs", icon: "eggs", headword: "dúzia", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/d%C3%BAzia" },
      { id: "alface", label: "alface", phrase: "uma alface", en: "a head of lettuce", icon: "lettuce", headword: "alface", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/alface" },
      { id: "leite", label: "leite", phrase: "um pacote de leite", en: "a carton of milk", icon: "milk", headword: "pacote", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/pacote" },
      { id: "frango", label: "frango assado", phrase: "um frango assado", en: "a roast chicken", icon: "chicken", headword: "frango", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/frango" },
      { id: "pao", label: "pão", phrase: "um pão", en: "a loaf of bread", icon: "loaf", headword: "pão" },
      { id: "queijo", label: "queijo", phrase: "uma fatia de queijo", en: "a wedge of cheese", icon: "cheese", headword: "fatia", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/fatia" },
      { id: "saco", label: "saco", phrase: "um saco", en: "a bag", icon: "bag", headword: "saco", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/saco" },
    ],
  },
  service_desk: {
    type: "service_desk",
    title: "Take a Number",
    skill: "Handling paperwork in person",
    learningGoal: "Ask for the forms and proofs a Portuguese office may want.",
    board: "Balcão de atendimento",
    realLife: {
      inPortugal: "Next time you're in a public office, read the signs and ticket machine before you ask for help.",
      anywhere: "Open a gov.pt service page in Portuguese and find three words from this mission.",
    },
    objectives: objectives("Identify the paperwork", "Ask at the counter"),
    order: { ptIntro: "Queria pedir", ptClose: ", se faz favor.", enIntro: "I'd like to request", enClose: ", please." },
    items: [
      { id: "senha", label: "senha", phrase: "uma senha", en: "a numbered ticket for the line", icon: "numberTicket", headword: "senha", note: "Many offices serve people by ticket number. Look for the machine when you walk in.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/senha" },
      { id: "marcacao", label: "marcação", phrase: "uma marcação", en: "an appointment", icon: "appointment", headword: "marcação", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/marca%C3%A7%C3%A3o" },
      { id: "impresso", label: "impresso", phrase: "um impresso", en: "a form", icon: "form", headword: "impresso", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/impresso" },
      { id: "atestado_residencia", label: "atestado de residência", phrase: "um atestado de residência", en: "a residence certificate", icon: "stamp", headword: "atestado", note: "Issued by the junta de freguesia, the parish council.", checkedAt: "https://www.ccdr-a.gov.pt/wp-content/uploads/2025/02/Solucao-interpretativa-questao-1.pdf" },
      { id: "comprovativo_morada", label: "comprovativo de morada", phrase: "um comprovativo de morada", en: "a proof of address", icon: "address", headword: "comprovativo", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/comprovativo" },
      { id: "certidao_nascimento", label: "certidão de nascimento", phrase: "uma certidão de nascimento", en: "a birth certificate", icon: "birth", headword: "certidão", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/certid%C3%A3o" },
      { id: "numero_contribuinte", label: "número de contribuinte", phrase: "o número de contribuinte", en: "a tax number", icon: "taxNumber", headword: "contribuinte", note: "Also called the NIF.", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/contribuinte" },
      { id: "numero_utente", label: "número de utente", phrase: "o número de utente", en: "a public health service number", icon: "card", headword: "utente", checkedAt: "https://www.gov.pt/servicos/pedir-o-numero-de-utente-do-sns" },
      { id: "traducao_certificada", label: "tradução certificada", phrase: "uma tradução certificada", en: "a certified translation", icon: "translation", headword: "tradução" },
    ],
  },
  health_center: {
    type: "health_center",
    title: "At the Health Center",
    skill: "Describing symptoms",
    learningGoal: "Say what hurts and understand it when you hear it. The symptoms are made up. This is language practice, not medical advice.",
    board: "Sintomas",
    realLife: {
      inPortugal: "Find your nearest health center's sign and opening hours, and read them aloud.",
      anywhere: "Read a symptom page on the SNS 24 website and find three words from this mission.",
    },
    objectives: objectives("Identify symptoms", "Tell the front desk"),
    order: { ptIntro: "Tenho", ptClose: ".", enIntro: "I have", enClose: "." },
    items: [
      { id: "febre", label: "febre", phrase: "febre", en: "a fever", icon: "thermometer", headword: "febre", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/febre" },
      { id: "tosse", label: "tosse", phrase: "tosse", en: "a cough", icon: "cough", headword: "tosse", checkedAt: "https://www.sns24.gov.pt/tema/doencas-infecciosas/constipacao" },
      { id: "dores_cabeca", label: "dores de cabeça", phrase: "dores de cabeça", en: "a headache", icon: "headache", headword: "dor", checkedAt: "https://www.sns24.gov.pt/tema/doencas-infecciosas/constipacao" },
      { id: "dores_garganta", label: "dores de garganta", phrase: "dores de garganta", en: "a sore throat", icon: "throat", headword: "dor", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/dor" },
      { id: "dores_barriga", label: "dores de barriga", phrase: "dores de barriga", en: "a stomach ache", icon: "stomach", headword: "dor", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/dor" },
      { id: "dores_costas", label: "dores nas costas", phrase: "dores nas costas", en: "back pain", icon: "back", headword: "costas" },
      { id: "dores_dentes", label: "dores de dentes", phrase: "dores de dentes", en: "a toothache", icon: "tooth", headword: "dor", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/dor" },
      { id: "tonturas", label: "tonturas", phrase: "tonturas", en: "dizzy spells", icon: "dizzy", headword: "tontura", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/tontura" },
      { id: "nariz_entupido", label: "nariz entupido", phrase: "o nariz entupido", en: "a stuffy nose", icon: "nose", headword: "entupido", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/entupido" },
      { id: "alergia", label: "alergia", phrase: "uma alergia", en: "an allergy", icon: "allergy", headword: "alergia", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/alergia" },
    ],
  },
  meeting_people: {
    type: "meeting_people",
    title: "Meeting People",
    skill: "Talking about what you like",
    learningGoal: "Say what you enjoy and find out what a new neighbor enjoys. Practice any answer, then use your own in the tutor.",
    board: "Tempos livres",
    realLife: {
      inPortugal: "Tell one person what you like doing, then ask “E o senhor?”, “E a senhora?” or, with friends, “E tu?”",
      anywhere: "Record yourself saying three things you like. Do it again tomorrow without notes.",
    },
    objectives: objectives("Identify pastimes", "Say what you like"),
    order: { ptIntro: "Gosto de", ptClose: ".", enIntro: "I like", enClose: "." },
    items: [
      { id: "cozinhar", label: "cozinhar", phrase: "cozinhar", en: "cooking", icon: "cooking", headword: "cozinhar", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/cozinhar" },
      { id: "ouvir_musica", label: "ouvir música", phrase: "ouvir música", en: "listening to music", icon: "music", headword: "ouvir", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/ouvir" },
      { id: "pintar", label: "pintar", phrase: "pintar", en: "painting", icon: "painting", headword: "pintar", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/pintar" },
      { id: "ler", label: "ler", phrase: "ler", en: "reading", icon: "reading", headword: "ler", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/ler" },
      { id: "viajar", label: "viajar", phrase: "viajar", en: "traveling", icon: "travel", headword: "viajar", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/viajar" },
      { id: "andar_bicicleta", label: "andar de bicicleta", phrase: "andar de bicicleta", en: "cycling", icon: "cycling", headword: "bicicleta", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/bicicleta" },
      { id: "ir_cinema", label: "ir ao cinema", phrase: "ir ao cinema", en: "going to the movies", icon: "movies", headword: "cinema", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/cinema" },
      { id: "jogar_xadrez", label: "jogar xadrez", phrase: "jogar xadrez", en: "playing chess", icon: "chess", headword: "jogar", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/jogar" },
      { id: "fazer_caminhadas", label: "fazer caminhadas", phrase: "fazer caminhadas", en: "hiking", icon: "hiking", headword: "caminhada", checkedAt: "https://www.infopedia.pt/dicionarios/portugues-ingles/caminhada" },
      { id: "tirar_fotografias", label: "tirar fotografias", phrase: "tirar fotografias", en: "taking photos", icon: "photo", headword: "fotografia" },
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

/** Every taught phrase with the same meaning, so um fino and uma imperial are both right for a small draft beer. */
export function acceptedPhrases(item: MissionItem): string[] {
  const twins = Object.values(MISSIONS).flatMap((mission) => mission.items).filter((other) => other.en === item.en);
  return [...new Set([item.phrase, ...twins.map((twin) => twin.phrase)])];
}
