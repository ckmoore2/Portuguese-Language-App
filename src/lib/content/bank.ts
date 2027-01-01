import { expansion } from "./expanded-bank";
import { PICTURES } from "./pictures";
import type { TilePair } from "./tiles";

/**
 * The word and sentence bank for the card and tile games.
 *
 * To add to it, add a pack. `from` is the day it appears, so packs can be written ahead and arrive one by one.
 * Keep an entry's id once it has appeared: learners' review dates are stored under it. docs/BANK.md has the steps.
 */
export const BANK_LEVELS = ["A1", "A2", "B1"] as const;
export type BankLevel = (typeof BANK_LEVELS)[number];
export type BankKind = "words" | "sentences";

/** Review dates for the bank sit beside the mission words' but in their own queue, so they never count as progress there. */
export const BANK_PREFIX = "bank:";

export interface BankEntry extends TilePair {
  kind: BankKind;
  level: BankLevel;
}

export interface BankPack {
  id: string;
  title: string;
  kind: BankKind;
  level: BankLevel;
  /** The day it appears, as YYYY-MM-DD in Lisbon. */
  from: string;
  entries: readonly BankEntry[];
}

type PackInfo = Omit<BankPack, "entries" | "kind">;
/** [id, Portuguese, English, clue, dictionary page if one was read] */
type Word = readonly [string, string, string, string, string?];
/** [id, first half, second half, English] */
type Sentence = readonly [string, string, string, string];

const words = (pack: PackInfo, list: readonly Word[]): BankPack => ({
  ...pack,
  kind: "words",
  entries: list.map(([id, pt, en, clue, checkedAt]) => ({
    id: `${BANK_PREFIX}${id}`, kind: "words", level: pack.level, left: pt, right: en, en, spoken: pt, clue, icon: PICTURES[BANK_PREFIX + id], ...(checkedAt && { checkedAt }),
  })),
});
const sentences = (pack: PackInfo, list: readonly Sentence[]): BankPack => ({
  ...pack,
  kind: "sentences",
  entries: list.map(([id, left, right, en]) => ({
    id: `${BANK_PREFIX}${id}`, kind: "sentences", level: pack.level, left, right, en, spoken: `${left} ${right}`, clue: `The whole sentence means “${en}”`, icon: PICTURES[BANK_PREFIX + id],
  })),
});

export const BANK: readonly BankPack[] = [
  ...BANK_LEVELS.flatMap(expansion),
  words({ id: "kitchen", title: "In the kitchen", level: "A1", from: "2026-12-23" }, [
    ["prato", "o prato", "the plate", "You eat from it."],
    ["copo", "o copo", "the glass", "It holds water. It looks like “cup”, but a cup for tea is a chávena."],
    ["faca", "a faca", "the knife", "It cuts."],
    ["garfo", "o garfo", "the fork", "It goes on the left of the plate."],
    ["colher", "a colher", "the spoon", "You need it for soup."],
    ["panela", "a panela", "the pot", "Soup cooks in it."],
    ["frigorifico", "o frigorífico", "the fridge", "Think of “refrigerate”. It keeps food cold."],
    ["fogao", "o fogão", "the stove", "Fogo means fire. This is where you cook."],
    ["chavena", "a chávena", "the cup", "Tea or coffee goes in it."],
    ["guardanapo", "o guardanapo", "the napkin", "You wipe your mouth with it."],
  ]),
  words({ id: "weather", title: "What the weather is doing", level: "A1", from: "2026-12-23" }, [
    ["sol", "está sol", "it's sunny", "Think of “solar”."],
    ["chover", "está a chover", "it's raining", "Chuva is rain."],
    ["vento", "está vento", "it's windy", "Think of “ventilate”."],
    ["frio", "está frio", "it's cold", "Think of “frigid”."],
    ["calor", "está calor", "it's hot", "Think of “calorie”, which measures heat."],
    ["guarda_chuva", "o guarda-chuva", "the umbrella", "It guards you from the chuva."],
    ["nuvem", "a nuvem", "the cloud", "It's up in the sky and often gray."],
    ["trovoada", "a trovoada", "the thunderstorm", "You hear it before the rain."],
    ["nevoeiro", "o nevoeiro", "the fog", "You can't see far in it."],
    ["neve", "a neve", "the snow", "Serra da Estrela gets some in winter."],
  ]),
  words({ id: "how_often", title: "When and how often", level: "A1", from: "2026-12-23" }, [
    ["ontem", "ontem", "yesterday", "The day before today."],
    ["amanha", "amanhã", "tomorrow", "The day after today."],
    ["agora", "agora", "now", "At this moment."],
    ["sempre", "sempre", "always", "Every single time."],
    ["nunca", "nunca", "never", "Not once."],
    ["as_vezes", "às vezes", "sometimes", "Uma vez is once."],
    ["todos_os_dias", "todos os dias", "every day", "Dias are days."],
    ["de_manha", "de manhã", "in the morning", "Before lunch."],
    ["a_tarde", "à tarde", "in the afternoon", "After lunch."],
    ["a_noite", "à noite", "at night", "Think of “nocturnal”."],
  ]),
  words({ id: "repairs", title: "When something breaks at home", level: "A2", from: "2026-12-23" }, [
    ["torneira", "a torneira", "the faucet", "Turn it and water comes out."],
    ["cano", "o cano", "the pipe", "Water runs through it, inside the wall."],
    ["fuga_de_agua", "a fuga de água", "the water leak", "Fuga is an escape. Here the water is escaping."],
    ["esquentador", "o esquentador", "the water heater", "Quente means hot."],
    ["lampada", "a lâmpada", "the light bulb", "Think of “lamp”, but it's the part you replace."],
    ["tomada", "a tomada", "the outlet", "You plug things into it."],
    ["quadro_eletrico", "o quadro elétrico", "the electrical panel", "Go there when the power trips."],
    ["fechadura", "a fechadura", "the lock", "Fechar means to close. The key goes in it."],
    ["canalizador", "o canalizador", "the plumber", "Call this person about the cano."],
    ["eletricista", "o eletricista", "the electrician", "It looks like its English relative."],
  ]),
  words({ id: "feelings", title: "How you feel", level: "A2", from: "2026-12-23" }, [
    ["contente", "contente", "happy", "Think of “content”."],
    ["cansado", "cansado", "tired", "After a long day at work. A woman says cansada."],
    ["preocupado", "preocupado", "worried", "Think of “preoccupied”. A woman says preocupada."],
    ["zangado", "zangado", "angry", "You might raise your voice. A woman says zangada."],
    ["orgulhoso", "orgulhoso", "proud", "How a parent feels at a graduation. A woman says orgulhosa."],
    ["com_fome", "com fome", "hungry", "Think of “famished”."],
    ["com_sede", "com sede", "thirsty", "You need a glass of water."],
    ["com_sono", "com sono", "sleepy", "Think of “insomnia”, which is no sleep."],
    ["com_pressa", "com pressa", "in a hurry", "You feel pressed for time."],
    ["com_medo", "com medo", "scared", "How a horror film can leave you."],
  ]),
  words({ id: "linkers", title: "Words that move a story along", level: "B1", from: "2026-12-23" }, [
    ["no_entanto", "no entanto", "however", "It introduces a contrast."],
    ["por_isso", "por isso", "that's why", "It introduces a result."],
    ["apesar_de", "apesar de", "in spite of", "Something was in the way, and it happened anyway."],
    ["alem_disso", "além disso", "besides that", "It adds one more point."],
    ["ou_seja", "ou seja", "in other words", "You're about to say it another way."],
    ["pelo_menos", "pelo menos", "at least", "Menos means less."],
    ["de_repente", "de repente", "suddenly", "Nobody saw it coming."],
    ["por_enquanto", "por enquanto", "for now", "It may change later."],
    ["assim_que", "assim que", "as soon as", "The moment one thing happens, so does the next."],
    ["em_vez_de", "em vez de", "instead of", "One thing takes the place of another."],
  ]),
  sentences({ id: "first_sentences", title: "First sentences", level: "A1", from: "2026-12-23" }, [
    ["s_queria_cafe", "Queria um café,", "se faz favor.", "I'd like a coffee, please."],
    ["s_perto_da_praia", "Moro numa casa", "perto da praia.", "I live in a house near the beach."],
    ["s_nao_falo_bem", "Ainda não falo", "muito bem português.", "I don't speak Portuguese very well yet."],
    ["s_abre_o_banco", "A que horas", "abre o banco?", "What time does the bank open?"],
    ["s_onde_fica", "Onde fica", "a farmácia mais próxima?", "Where is the nearest pharmacy?"],
    ["s_dois_filhos", "Tenho dois filhos", "e uma filha.", "I have two sons and a daughter."],
    ["s_ao_domingo", "Ao domingo,", "almoço com a família.", "On Sundays, I have lunch with the family."],
    ["s_quanto_custa", "Quanto custa", "este livro?", "How much does this book cost?"],
  ]),
  sentences({ id: "getting_around", title: "Getting through the day", level: "A2", from: "2026-12-23" }, [
    ["s_perdi_o_comboio", "Perdi o comboio,", "por isso vou chegar tarde.", "I missed the train, so I'm going to be late."],
    ["s_quando_era_crianca", "Quando era criança,", "vivia com a minha avó.", "When I was a child, I lived with my grandmother."],
    ["s_ja_fui_ao_porto", "Já fui ao Porto,", "mas ainda não fui a Braga.", "I've been to Porto, but I haven't been to Braga yet."],
    ["s_a_espera", "Estou à espera", "do autocarro há vinte minutos.", "I've been waiting for the bus for twenty minutes."],
    ["s_tenho_de_ir", "Tenho de ir", "ao banco antes das três.", "I have to go to the bank before three."],
    ["s_se_chover", "Se chover amanhã,", "ficamos em casa.", "If it rains tomorrow, we'll stay home."],
    ["s_vizinha", "A minha vizinha", "ajudou-me com as malas.", "My neighbor helped me with the suitcases."],
    ["s_esqueci_me", "Esqueci-me", "das chaves no trabalho.", "I left my keys at work."],
  ]),
  sentences({ id: "saying_more", title: "Saying more", level: "B1", from: "2026-12-23" }, [
    ["s_embora", "Embora seja tarde,", "ainda há muita gente na rua.", "Although it's late, there are still a lot of people on the street."],
    ["s_assim_que", "Assim que souber alguma coisa,", "digo-te.", "As soon as I know something, I'll tell you."],
    ["s_se_tivesse", "Se tivesse mais tempo,", "aprenderia a tocar guitarra.", "If I had more time, I would learn to play the guitar."],
    ["s_e_importante", "É importante que", "leves os documentos todos.", "It's important that you take all the documents with you."],
    ["s_apesar_do_frio", "Apesar do frio,", "fomos passear junto ao rio.", "In spite of the cold, we went for a walk by the river."],
    ["s_nao_me_lembro", "Não me lembro", "do nome daquela rua.", "I don't remember the name of that street."],
    ["s_quanto_mais", "Quanto mais oiço,", "mais percebo.", "The more I listen, the more I understand."],
    ["s_fui_eu", "Fui eu", "que fiz o bolo.", "I'm the one who made the cake."],
  ]),

  // Written ahead: one pack or two arrive each Monday.
  words({ id: "furniture", title: "Around the room", level: "A1", from: "2026-12-28" }, [
    ["mesa", "a mesa", "the table", "You eat or work at it."],
    ["cadeira", "a cadeira", "the chair", "You sit on it."],
    ["cama", "a cama", "the bed", "You sleep in it."],
    ["janela", "a janela", "the window", "It lets in light and air."],
    ["porta", "a porta", "the door", "Think of “portal”."],
    ["parede", "a parede", "the wall", "Pictures hang on it."],
    ["chao", "o chão", "the floor", "You walk on it."],
    ["espelho", "o espelho", "the mirror", "You see yourself in it."],
    ["gaveta", "a gaveta", "the drawer", "It slides out, and socks go in it."],
    ["tapete", "o tapete", "the rug", "Think of “tapestry”, but this one is on the floor."],
  ]),
  sentences({ id: "at_home", title: "At home", level: "A1", from: "2026-12-28" }, [
    ["s_mesa", "O almoço está", "na mesa.", "Lunch is on the table."],
    ["s_cadeira", "Posso usar", "esta cadeira?", "May I use this chair?"],
    ["s_cama", "Faço a cama", "todas as manhãs.", "I make the bed every morning."],
    ["s_janela", "Podes abrir", "a janela?", "Can you open the window?"],
    ["s_porta", "Fecha a porta", "ao sair.", "Close the door when you leave."],
    ["s_parede", "O quadro está", "na parede.", "The painting is on the wall."],
    ["s_espelho", "Vejo-me", "ao espelho.", "I see myself in the mirror."],
    ["s_gaveta", "Guardo as meias", "na gaveta.", "I keep my socks in the drawer."],
  ]),
  words({ id: "phone", title: "Phone and internet", level: "A2", from: "2027-01-04" }, [
    ["carregador", "o carregador", "the charger", "You need it when the battery is low."],
    ["palavra_passe", "a palavra-passe", "the password", "Palavra means word."],
    ["ecra", "o ecrã", "the screen", "You look at it and tap it."],
    ["rede", "a rede", "the network", "No signal means none of this."],
    ["aplicacao", "a aplicação", "the app", "Think of “application”."],
    ["bateria", "a bateria", "the battery", "It runs down during the day."],
    ["fatura", "a fatura", "the bill", "It comes every month and asks for money."],
    ["tarifario", "o tarifário", "the phone plan", "It sets what you pay for calls and data."],
    ["mensagem", "a mensagem", "the message", "It looks like its English relative."],
    ["chamada", "a chamada", "the call", "Chamar means to call."],
  ]),
  sentences({ id: "at_the_shops", title: "Out and about", level: "A1", from: "2027-01-04" }, [
    ["s_pagar_com_cartao", "Posso pagar", "com cartão?", "Can I pay by card?"],
    ["s_a_conta", "Pode trazer", "a conta, se faz favor?", "Can you bring the check, please?"],
    ["s_estou_so_a_ver", "Obrigada,", "estou só a ver.", "Thank you, I'm just looking. (a woman)"],
    ["s_pode_repetir", "Não percebi,", "pode repetir mais devagar?", "I didn't understand. Can you repeat that more slowly?"],
    ["s_tem_mesa", "Tem uma mesa", "para quatro pessoas?", "Do you have a table for four?"],
    ["s_a_que_horas_chega", "O próximo comboio", "chega às dez e meia.", "The next train arrives at ten thirty."],
    ["s_sou_de", "Sou dos Estados Unidos,", "mas vivo em Portugal.", "I'm from the United States, but I live in Portugal."],
    ["s_esta_ocupado", "Desculpe,", "este lugar está ocupado?", "Excuse me, is this seat taken?"],
  ]),
  words({ id: "street", title: "On the street", level: "A2", from: "2027-01-11" }, [
    ["passadeira", "a passadeira", "the crosswalk", "Cars should stop there for people on foot."],
    ["passeio", "o passeio", "the sidewalk", "You walk on it, beside the road."],
    ["rotunda", "a rotunda", "the traffic circle", "Think of “rotate”. Portugal has a lot of them."],
    ["peao", "o peão", "the pedestrian", "Someone on foot."],
    ["esquina", "a esquina", "the corner", "Where two streets meet."],
    ["paragem", "a paragem", "the bus stop", "Parar means to stop."],
    ["miradouro", "o miradouro", "the viewpoint", "Go up there and admire the city."],
    ["estacionamento", "o estacionamento", "the parking lot", "You leave the car there."],
    ["obras", "as obras", "the construction work", "Noise, dust and a closed street."],
    ["subida", "a subida", "the climb", "Subir means to go up. Lisbon has plenty of them."],
  ]),
  words({ id: "paperwork", title: "Work and paperwork", level: "B1", from: "2027-01-18" }, [
    ["prazo", "o prazo", "the deadline", "The last day to hand something in."],
    ["assinatura", "a assinatura", "the signature", "Assinar means to sign."],
    ["requerimento", "o requerimento", "the formal request", "Think of “requirement”, but it's a request you make in writing."],
    ["multa", "a multa", "the fine", "You pay it after breaking a rule."],
    ["imposto", "o imposto", "the tax", "Think of “impose”. The state collects it."],
    ["renovacao", "a renovação", "the renewal", "Your permit needs one before it runs out."],
    ["salario", "o salário", "the salary", "It looks like its English relative."],
    ["caucao", "a caução", "the security deposit", "A landlord holds it until you leave."],
    ["senhorio", "o senhorio", "the landlord", "You pay the rent to this person."],
    ["renda", "a renda", "the rent", "You pay it every month for the apartment."],
  ]),
  sentences({ id: "settling_in", title: "Settling in", level: "A2", from: "2027-01-18" }, [
    ["s_marcar_consulta", "Queria marcar", "uma consulta para segunda-feira.", "I'd like to make a doctor's appointment for Monday."],
    ["s_ha_quanto_tempo", "Há quanto tempo", "vives em Portugal?", "How long have you lived in Portugal?"],
    ["s_mudei_me", "Mudei-me para cá", "há três meses.", "I moved here three months ago."],
    ["s_a_internet", "A internet deixou", "de funcionar ontem à noite.", "The internet stopped working last night."],
    ["s_costumo", "Costumo ir a pé", "para o trabalho.", "I usually walk to work."],
    ["s_preciso_de_ajuda", "Preciso de ajuda", "para preencher este impresso.", "I need help filling in this form."],
    ["s_a_renda", "A renda inclui", "a água e a luz?", "Does the rent include water and electricity?"],
    ["s_gostava_de", "Gostava de saber", "como funciona o aquecimento.", "I'd like to know how the heating works."],
  ]),
  words({ id: "expressions", title: "Everyday expressions", level: "B1", from: "2027-01-25" }, [
    ["dar_jeito", "dar jeito", "to come in handy", "An extra charger can do this."],
    ["fazer_falta", "fazer falta", "to be missed", "Falta is a lack. You feel the gap."],
    ["dar_uma_volta", "dar uma volta", "to go for a stroll", "Out of the door, around and back again."],
    ["estar_farto", "estar farto de", "to be fed up with", "You've had more than enough. A woman says farta."],
    ["ficar_com", "ficar com", "to keep", "You don't give it back."],
    ["meter_conversa", "meter conversa", "to strike up a conversation", "With someone at the next table, say."],
    ["desenrascar_se", "desenrascar-se", "to get yourself out of a jam", "You find a way with whatever you have."],
    ["ter_saudades", "ter saudades de", "to miss someone", "Saudade is the famous word in it."],
    ["por_a_mesa", "pôr a mesa", "to set the table", "Plates, forks and glasses, before dinner."],
    ["levar_a_mal", "levar a mal", "to take offense", "Mal means badly. You take it badly."],
  ]),
];

const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" });
/** Today in Lisbon, as YYYY-MM-DD. */
export const lisbonDay = (now: Date) => isoDay.format(now);

/** The packs that have arrived by `now`, newest first. */
export const openPacks = (now: Date): BankPack[] =>
  BANK.filter((pack) => pack.from <= lisbonDay(now)).sort((a, b) => b.from.localeCompare(a.from));

const BY_ID = new Map(BANK.flatMap((pack) => pack.entries.map((entry) => [entry.id, entry] as const)));
export const findBankEntry = (id: string): BankEntry | undefined => BY_ID.get(id);
