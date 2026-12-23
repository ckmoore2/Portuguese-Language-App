import type { Story } from "./stories";
import type { WritingTask } from "./writing";
import { EXTENSIONS } from "./extensions";

type Pair = [pt: string, en: string];
type Point = [ask: string, hint: string, ...matches: string[]];

function unit(id: string, title: string, titleEn: string, lines: Pair[], glosses: Story["glosses"],
  question: Story["question"], speak: string, task: string, situation: string, points: Point[], model: Pair[]) {
  const lesson = EXTENSIONS.find(item => item.id === id);
  if (!lesson) throw new Error("Missing workshop " + id);
  const examples = (pairs: Pair[]) => pairs.map(([pt, en]) => ({ pt, en }));
  const story: Story = { id: "read_" + id, title, titleEn, lines: examples(lines), glosses, question };
  const writing: WritingTask = {
    id: "write_" + id, title: task, situation, level: lesson.level,
    minWords: { B1: 16, B2: 20, C1: 25, C2: 30 }[lesson.level],
    points: points.map(([ask, hint, ...anyOf]) => ({ ask, hint, anyOf })), model: examples(model),
  };
  return { lesson, story, writing, speak };
}

export const ADVANCED = [
  unit("future_when", "Uma mudança de planos", "A change of plans", [
    ["O Rui ia buscar a irmã à estação de Campanhã.", "Rui was going to pick up his sister at Campanhã station."],
    ["Já estava a sair de casa quando recebeu uma mensagem.", "He was just leaving home when he got a message."],
    ["«O comboio está parado em Aveiro. Não saias já.»", "“The train is stuck in Aveiro. Don’t leave yet.”"],
    ["«Quando passarmos por Espinho, ligo-te. Assim não ficas à espera.»", "“When we pass through Espinho, I’ll call. That way you won’t be left waiting.”"],
  ], { parado: "stopped", saias: "leave (in a negative command)" },
  { prompt: "What will trigger the call?", options: ["Leaving home", "Passing through Espinho", "Arriving at Campanhã"], answer: 1 },
  "Leave a voice message explaining the delay and when you will call.",
  "Rearrange a pickup", "Your train is late. Tell a friend when to leave and suggest a meeting place.",
  [["Explain the delay", "Mention the train or delay.", "comboio", "atraso", "atrasado"], ["Give a time cue", "Start a future clause.", "quando", "assim que"], ["Name a landmark", "Try a café or station exit.", "café", "saída", "entrada", "estação"]],
  [["O comboio está atrasado. Quando passar por Espinho, aviso-te. Sai nessa altura e espera por mim à saída da estação.", "The train is late. I’ll let you know when I pass Espinho. Leave then and wait for me at the station exit."]]),

  unit("polite_advice", "Um quarto livre", "A room to rent", [
    ["A Marta encontrou um quarto barato perto da faculdade.", "Marta found a cheap room near campus."],
    ["O anúncio dizia que as despesas estavam incluídas.", "The ad said bills were included."],
    ["Na visita, o senhorio pediu mais cinquenta euros por mês para a luz.", "During the viewing, the landlord asked for another fifty euros a month for electricity."],
    ["«Se fosse a ti, pedia tudo por escrito antes de decidir», disse a amiga.", "“If I were you, I’d get everything in writing before deciding,” her friend said."],
  ], { despesas: "expenses", senhorio: "landlord", luz: "electricity" },
  { prompt: "Why does the friend suggest getting the costs in writing?", options: ["The price terms conflict", "The room is too far away", "The ad expired"], answer: 0 },
  "Play both friends. Give advice, then respond with a concern about the cost.",
  "Advise a friend", "Suggest how Marta could clarify the costs without accusing anyone.",
  [["Soften the advice", "Imagine yourself in her place.", "se fosse", "se eu fosse", "podias"], ["Name a cost", "Which bill is unclear?", "luz", "despesas", "renda"], ["Suggest a check", "Ask for written details.", "escrito", "mensagem", "email", "confirmar"]],
  [["Se fosse a ti, pedia ao senhorio que confirmasse por escrito se a luz está incluída na renda.", "If I were you, I’d ask the landlord to confirm in writing whether electricity is included in the rent."]]),

  unit("concession", "A praça sem carros", "A car-free square", [
    ["Há um mês que a praça fecha ao trânsito aos sábados.", "The square has been closed to traffic on Saturdays for a month."],
    ["Embora as esplanadas estejam cheias, a livraria vende menos.", "Although the outdoor tables are full, the bookshop is selling less."],
    ["A dona explica que os clientes deixaram de passar de carro para levantar encomendas.", "The owner explains that customers have stopped driving by to collect orders."],
    ["Em vez de reabrir a praça, propõe reservar dois lugares na rua ao lado.", "Instead of reopening the square, she proposes reserving two spaces on the next street."],
  ], { esplanadas: "outdoor seating areas", encomendas: "orders" },
  { prompt: "What does the owner want to preserve while improving access?", options: ["Saturday deliveries only", "Free parking everywhere", "The traffic restriction"], answer: 2 },
  "Defend the proposal at a public meeting. Respond to a shopkeeper who disagrees.",
  "Propose a compromise", "Write to the council. Recognise one benefit, explain a drawback and propose a change.",
  [["Acknowledge a benefit", "Use a concessive connector.", "embora", "apesar", "ainda que"], ["Identify who loses out", "Name a shop or its customers.", "livraria", "clientes", "comerciantes"], ["Recommend a change", "Make a concrete proposal.", "proponho", "sugiro", "podiam"]],
  [["Embora a praça esteja mais agradável, os clientes da livraria têm dificuldade em levantar encomendas. Sugiro que reservem dois lugares na rua ao lado.", "Although the square is more pleasant, bookshop customers struggle to collect orders. I suggest reserving two spaces on the next street."]]),

  unit("personal_infinitive", "Antes de abrir as portas", "Before opening the doors", [
    ["O ensaio terminou tarde e ficaram cabos no chão.", "Rehearsal finished late and cables were left on the floor."],
    ["A produtora pediu aos técnicos para os arrumarem antes de o público entrar.", "The producer asked the technicians to put them away before the audience came in."],
    ["Para não atrasarmos o espetáculo, podemos distribuir os programas cá fora.", "To avoid delaying the show, we can hand out programmes outside."],
    ["Mesmo assim, só abrimos as portas depois de a equipa confirmar que a sala está pronta.", "Even so, we open the doors only after the team confirms the hall is ready."],
  ], { ensaio: "rehearsal", cabos: "cables", arrumarem: "put away" },
  { prompt: "What can happen while the room is being prepared?", options: ["Audience admission", "Programme distribution", "The performance"], answer: 1 },
  "Brief the team. Make it clear which actions belong to the technicians and which belong to you.",
  "Coordinate an event", "Give the volunteers two instructions and state when the public can enter.",
  [["Set a prerequisite", "Use antes de or depois de.", "antes de", "depois de"], ["Name the responsible group", "Identify who does what.", "técnicos", "equipa", "voluntários"], ["Mention admission", "Refer to doors or the audience.", "portas", "público", "entrada"]],
  [["Antes de os técnicos acabarem, distribuam os programas lá fora. Abram as portas só depois de a equipa confirmar que está tudo pronto.", "Before the technicians finish, hand out the programmes outside. Open the doors only after the team confirms everything is ready."]]),

  unit("reported_claim", "Duas versões da mesma obra", "Two accounts of a renovation", [
    ["Segundo o jornal local, a empreitada terá sido suspensa por falta de verbas.", "According to the local paper, work was reportedly suspended for lack of funds."],
    ["A autarquia confirma que as máquinas pararam, mas atribui a paragem a uma vistoria.", "The municipality confirms that machinery stopped but attributes the pause to an inspection."],
    ["O empreiteiro, contactado ontem, escusou-se a comentar.", "The contractor, contacted yesterday, declined to comment."],
    ["Até à publicação da ata, não será possível apurar se houve uma decisão formal de suspensão.", "Until the minutes are published, it will be impossible to establish whether a formal suspension was ordered."],
  ], { empreitada: "contracted works", verbas: "funds", vistoria: "inspection", ata: "minutes" },
  { prompt: "Which claim can be stated without qualification?", options: ["The machinery stopped", "Funding ran out", "A suspension was ordered"], answer: 0 },
  "Give a twenty-second news bulletin separating confirmed information from speculation.",
  "Write a cautious news brief", "Attribute the report, state what is confirmed and explain what remains unknown.",
  [["Attribute a claim", "Identify the source.", "segundo", "de acordo com"], ["Signal uncertainty", "Try the future perfect.", "terá", "terão", "alegadamente"], ["State the evidence gap", "What remains unclear?", "por esclarecer", "não se sabe", "por apurar", "não foi confirmado"]],
  [["Segundo o jornal, a obra terá parado por falta de verbas. A autarquia confirma a paragem, mas continua por esclarecer se foi ordenada a suspensão formal dos trabalhos.", "According to the paper, work may have stopped for lack of funds. The municipality confirms the halt, but it remains unclear whether a formal suspension was ordered."]]),

  unit("past_regret", "Uma consulta sem respostas", "A consultation without replies", [
    ["A associação abriu uma consulta pública sobre o novo horário da biblioteca.", "The association opened a public consultation on the new library hours."],
    ["O aviso ficou afixado no átrio durante quinze dias, precisamente quando o edifício esteve encerrado para obras.", "The notice hung in the lobby for two weeks, precisely when the building was closed for renovations."],
    ["Se o tivéssemos divulgado nas escolas, teríamos ouvido mais famílias, reconheceu a direção.", "Had we circulated it in schools, we would have heard from more families, the board acknowledged."],
    ["A direção voltou a abrir o prazo, desta vez com sessões em três escolas.", "The board reopened the consultation, this time with sessions in three schools."],
  ], { átrio: "lobby", afixado: "posted", prazo: "time window" },
  { prompt: "What undermined the first consultation?", options: ["Schools refused to help", "The library already had longer hours", "Readers could not see the notice"], answer: 2 },
  "Present a retrospective. Distinguish the likely effect of wider publicity from a guaranteed result.",
  "Explain a missed opportunity", "Write a short retrospective with a past condition, a possible consequence and a change for next time.",
  [["Imagine a different past", "Use se with a past perfect form.", "tivesse", "tivéssemos", "tivessem"], ["Describe a possible outcome", "Use a conditional auxiliary.", "teria", "teríamos", "poderia", "poderiam"], ["Look ahead", "State what changes next time.", "da próxima vez", "no futuro", "doravante"]],
  [["Se tivéssemos divulgado o aviso nas escolas, teríamos talvez recebido mais respostas. Da próxima vez, vamos contactar as famílias diretamente e manter a consulta aberta durante as aulas.", "Had we circulated the notice in schools, we might have received more replies. Next time, we’ll contact families directly and keep the consultation open during term."]]),

  unit("formal_clitics", "O que fica por dizer", "Reading between the lines of a notice", [
    ["«Proceder-se-á à redistribuição dos lugares que ficarem vagos», lê-se no aviso.", "“Places left vacant will be reallocated,” reads the notice."],
    ["«Aos suplentes comunicar-se-á a decisão por escrito, até ao fim do mês.»", "“Those on the waiting list will be notified of the decision in writing by the end of the month.”"],
    ["Uma candidata interpretou o prazo como garantia de colocação.", "One applicant took the deadline as a guarantee of a place."],
    ["O balcão esclareceu que o compromisso dizia respeito à comunicação, fosse qual fosse o teor da decisão.", "Staff clarified that the undertaking concerned notification, whatever the decision might be."],
  ], { suplentes: "reserve candidates", teor: "substance", vagos: "vacant" },
  { prompt: "What does the deadline bind the organisation to do?", options: ["Admit all applicants", "Communicate the outcome", "Create more places"], answer: 1 },
  "Read the formal notice aloud, then explain the same commitment to a friend without promising admission.",
  "Translate bureaucracy into plain language", "Draft a formal notice, then restate its meaning for a friend. Preserve the deadline and the uncertainty.",
  [["Use a formal future", "Place se within the future verb.", "comunicar-se-á", "proceder-se-á", "publicar-se-á"], ["Keep the deadline", "Specify the end of the month.", "fim do mês", "final do mês"], ["Limit the promise", "Distinguish notification from acceptance.", "não garante", "não significa", "sem garantia"]],
  [["Comunicar-se-á a decisão aos suplentes até ao fim do mês. Por outras palavras, vais receber uma resposta por escrito até essa data, mas isso não significa que tenhas conseguido uma vaga.", "The decision will be communicated to those on the waiting list by month’s end. In other words, you’ll get a written reply by then, but that doesn’t mean you’ve secured a place."]]),

  unit("qualified_agreement", "Uma unanimidade aparente", "Apparent unanimity", [
    ["A ata regista que ninguém votou contra a proposta de encerrar o arquivo aos sábados.", "The minutes record that nobody voted against closing the archive on Saturdays."],
    ["O editorial do bairro saudou a «unanimidade» da decisão.", "The neighbourhood editorial welcomed the decision’s “unanimity”."],
    ["«Não que me oponha à redução de despesas», escreveu uma das três pessoas que se abstiveram.", "“Not that I object to cutting costs,” wrote one of the three people who abstained."],
    ["«Mas entre aceitar a necessidade de poupar e aceitar esta poupança vai uma distância que a ata não mede.»", "“But there’s a distance between accepting the need to save and accepting this particular saving that the minutes don’t measure.”"],
  ], { ata: "minutes", abstiveram: "abstained", poupança: "saving" },
  { prompt: "Which distinction does the writer insist on?", options: ["Supporting a goal differs from endorsing a measure", "Abstaining means voting against", "Minutes are never reliable"], answer: 0 },
  "Rebut the editorial tactfully. First quote its strongest evidence, then challenge the inference.",
  "Draft a nuanced reply", "Respond to the editor. Disarm a likely misreading, cite the abstentions and propose more precise wording.",
  [["Reject an interpretation", "Open with a negative qualification.", "não que", "não pretendo", "não se trata"], ["Use the voting evidence", "Mention abstentions.", "abstenções", "abstiveram"], ["Suggest a revision", "Name a more accurate phrase.", "sugiro", "seria mais rigoroso", "proponho"]],
  [["Não que eu ponha em causa a necessidade de poupar, mas as três abstenções impedem que se presuma o apoio de todos. Sugiro que se substitua «por unanimidade» por «sem votos contra».", "Not that I question the need to save, but the three abstentions preclude assuming everyone’s support. I suggest replacing “unanimously” with “without opposing votes”." ]]),
];
