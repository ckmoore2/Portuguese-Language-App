import type { Lesson } from "./lessons";

type Gap = [prompt: string, en: string, answer: string, wrong: string[], rule: string];
type Line = [pt: string, en: string, rule: string, ...accept: string[]];

function workshop(level: "B1" | "B2" | "C1" | "C2", id: string, title: string,
  pattern: string, explanation: string, gaps: [Gap, Gap], order: Line, recall: Line) {
  const lesson: Lesson = {
    id, title, pattern, explanation,
    examples: [order, recall].map(([pt, en]) => ({ pt, en })),
    practice: [
      ...gaps.map(([prompt, en, answer, wrong, rule]) => ({
        kind: "choose" as const, prompt, en, answer, wrong, rule,
      })),
      { kind: "build", pt: order[0], en: order[1], rule: order[2], extra: [], accept: order.slice(3) },
      { kind: "type", pt: recall[0], en: recall[1], rule: recall[2], accept: recall.slice(3) },
    ],
  };
  return { ...lesson, level };
}

export const EXTENSIONS = [
  workshop("B1", "future_when", "Make plans around a train arrival", "Quando chegar…",
    "For an event still to come, use the future subjunctive after quando. Start with the third-person plural past form and remove -am. Chegaram gives chegar and tiveram gives tiver.",
    [
      ["Quando eu ___ tempo, ligo-te.", "When I have time, I’ll call you.", "tiver", ["tenho", "tinha"], "Start from tiveram."],
      ["Quando eles ___, avisa-me.", "When they arrive, let me know.", "chegarem", ["chegar", "chegam"], "Match the future event to a plural subject."],
    ],
    ["Quando o comboio chegar, aviso-te.", "When the train arrives, I’ll let you know.", "Start with quando and end with the promise."],
    ["Quando chegar, ligo-te.", "When I arrive, I’ll call you. (ligar, informal)", "Attach the pronoun to the main verb.", "Ligo-te quando chegar."]),
  workshop("B1", "polite_advice", "Give advice without giving orders", "Se fosse a ti…",
    "Pair se and the imperfect subjunctive with a conditional. In conversation in Portugal the imperfect indicative often replaces the conditional in the second half.",
    [
      ["Se eu ___ a ti, esperava.", "If I were you, I’d wait.", "fosse", ["sou", "for"], "Imagine being someone else now."],
      ["Se ___ mais tempo, ia contigo.", "If I had more time, I’d go with you.", "tivesse", ["tenho", "tiver"], "Use a hypothetical form of ter."],
    ],
    ["Se fosse a ti, falava com ela.", "If I were you, I’d talk to her.", "Put the imagined situation first."],
    ["Se fosse a ti, esperava.", "If I were you, I’d wait.", "Use the informal form after a.", "Se fosse a ti, esperaria.", "Se eu fosse a ti, esperava."]),
  workshop("B2", "concession", "Acknowledge an objection", "Embora seja…",
    "Embora introduces a concession and takes the subjunctive, even for a known fact. Use mas with the indicative to make a similar contrast in two independent clauses.",
    [
      ["Embora ___ caro, vale a pena.", "Although it’s expensive, it’s worth it.", "seja", ["é", "ser"], "Check the mood after embora."],
      ["É tarde, mas ainda ___ tempo.", "It’s late, but we still have time.", "temos", ["tenhamos", "ter"], "Mas introduces a statement of fact."],
    ],
    ["Embora esteja cansada, vou à reunião.", "Although I’m tired, I’m going to the meeting. (female speaker)", "Begin with the concession."],
    ["Embora seja tarde, fico.", "Although it’s late, I’m staying. (embora, ficar)", "Use ser for the time.", "Fico embora seja tarde."]),
  workshop("B2", "personal_infinitive", "Clarify who needs to act", "Antes de sairmos…",
    "A personal infinitive after antes de can name a different subject. Add -mos for nós and -em for eles. Keep de separate from the subject article.",
    [
      ["Antes de nós ___, liga.", "Before we leave, call.", "sairmos", ["saímos", "saírem"], "Use the infinitive ending for nós."],
      ["É melhor eles ___ já.", "They’d better come now.", "virem", ["vêm", "vieram"], "Inflect the infinitive vir for eles."],
    ],
    ["Antes de os clientes chegarem, prepara a sala.", "Before the clients arrive, prepare the room.", "Keep de and os separate."],
    ["É melhor sairmos.", "We’d better leave. (é melhor)", "Show who leaves with the verb ending.", "É melhor nós sairmos."]),
  workshop("C1", "reported_claim", "Distance yourself from an unverified report", "Terá sido…",
    "In news reporting, the future perfect can signal uncertainty about a past event. Compare saiu, a direct assertion, with terá saído, an inference or report.",
    [
      ["A equipa ___ chegado ontem.", "The team reportedly arrived yesterday. (future perfect)", "terá", ["tem", "terão"], "Equipa is singular."],
      ["Os dados terão sido ___.", "The data were reportedly revised.", "revistos", ["revisto", "revistas"], "In a passive, agree with dados."],
    ],
    ["A proposta terá sido aceite.", "The proposal was reportedly accepted.", "Put the auxiliary before the passive construction."],
    ["Terá havido um erro.", "There may have been an error. (future perfect of haver)", "Use impersonal haver."]),
  workshop("C1", "past_regret", "Reconstruct a missed opportunity", "Se tivesse sabido…",
    "Use se with tivesse plus a participle for an unreal past condition. The conditional perfect describes the result that never happened.",
    [
      ["Se eu ___ sabido, teria ido.", "Had I known, I would have gone.", "tivesse", ["teria", "tiver"], "The condition follows se."],
      ["Sem o atraso, ___ chegado a horas.", "Without the delay, we would have arrived on time. (conditional perfect)", "teríamos", ["tivermos", "teremos"], "Inflect ter for nós in the conditional."],
    ],
    ["Se tivéssemos saído cedo, teríamos chegado a horas.", "Had we left early, we would have arrived on time.", "Start with the unreal condition."],
    ["Se tivesse sabido, teria ido.", "Had I known, I would have gone. (conditional perfect)", "Use saber in the condition and ir in the result.", "Se eu tivesse sabido, teria ido."]),
  workshop("C2", "formal_clitics", "Read formal notices with mesoclisis", "Dar-se-á…",
    "In formal prose a pronoun can sit inside a future verb. A preceding negative moves it before the verb. In conversation, a construction with ir is often more natural.",
    [
      ["___ início à sessão às dez.", "The session will begin at ten. (formal future)", "Dar-se-á", ["Dará-se", "Se dará"], "Place the pronoun inside the future form."],
      ["Não ___ o prazo.", "The deadline will not be extended.", "se prolongará", ["prolongar-se-á", "prolongará-se"], "Negation attracts the pronoun."],
    ],
    ["Publicar-se-á o relatório amanhã.", "The report will be published tomorrow.", "Lead with the formal future verb."],
    ["Dar-se-á início à sessão.", "The session will begin. (formal dar início, mesoclisis)", "Join the pronoun with two hyphens."]),
  workshop("C2", "qualified_agreement", "Concede a point without endorsing it", "Não que…",
    "Não que rejects a possible interpretation and takes the subjunctive. Follow it with mas to identify the narrower point you actually want to make.",
    [
      ["Não que eu ___, mas tenho dúvidas.", "It’s not that I disagree, but I have doubts.", "discorde", ["discordo", "discordar"], "The speaker rejects an interpretation."],
      ["Não que ___ impossível, mas é improvável.", "It’s not that it’s impossible, but it’s unlikely.", "seja", ["é", "será"], "The first clause is hypothetical."],
    ],
    ["Não que faltem ideias, mas falta tempo.", "It’s not that ideas are lacking, but time is short.", "Ideias is plural and tempo is singular."],
    ["Não que eu discorde.", "Not that I disagree. (include eu)", "Use discordar in the subjunctive."]),
];

/** Fresh contexts for retrieval after both units. Examples deliberately differ from the test items. */
export const CHECKPOINTS = [
  workshop("B1", "check_b1", "B1 review · A missed connection", "Quando… / Se fosse…",
    "Separate a real plan from advice about an imagined situation.",
    [
      ["Quando o autocarro ___, mando-te uma mensagem.", "When the bus leaves, I’ll message you.", "partir", ["parte", "partiu"], "The departure is still to come."],
      ["Se eu ___ a ti, apanhava um táxi.", "If I were you, I’d take a taxi.", "fosse", ["era", "for"], "Use an imagined condition."],
    ],
    ["Quando chegares, telefona-me.", "When you arrive, call me. (tu, telefonar)", "Start with the time clause."],
    ["Se fosse a ti, ficava.", "If I were you, I’d stay. (ficar)", "Use informal advice.", "Se fosse a ti, ficaria.", "Se eu fosse a ti, ficava."]),
  workshop("B2", "check_b2", "B2 review · A difficult deadline", "Embora… / Antes de…",
    "Choose the mood for an objection and make clear who must act.",
    [
      ["Embora ___ pouco tempo, vamos tentar.", "Although we have little time, we’ll try.", "tenhamos", ["temos", "termos"], "Look at the conjunction."],
      ["Antes de eles ___, imprime o plano.", "Before they leave, print the plan.", "saírem", ["saem", "saiam"], "Inflect the infinitive for eles."],
    ],
    ["Embora seja difícil, vamos tentar.", "Though it’s difficult, we’ll try.", "Put the concession first."],
    ["É melhor começarmos.", "We’d better start. (é melhor, começar)", "Make the subject clear in the verb.", "É melhor nós começarmos."]),
  workshop("C1", "check_c1", "C1 review · A cancelled vote", "Terá… / Se tivesse…",
    "Distinguish a reported event from a counterfactual explanation.",
    [
      ["As atas ___ desaparecido.", "The minutes have reportedly disappeared. (future perfect)", "terão", ["terá", "tinham"], "Agree the auxiliary with the plural noun."],
      ["Se eles tivessem chegado, ___ votado.", "Had they arrived, they would have voted. (conditional perfect)", "teriam", ["terão", "tivessem"], "The consequence needs the conditional."],
    ],
    ["A votação terá sido adiada.", "The vote was reportedly postponed.", "Use the passive with feminine agreement."],
    ["Se tivesse podido, teria votado.", "Had I been able to, I would have voted. (poder, conditional perfect)", "Use two different forms of ter.", "Se eu tivesse podido, teria votado."]),
  workshop("C2", "check_c2", "C2 review · A disputed announcement", "Comunicar-se-á… / Não que…",
    "Move between an institutional statement and a carefully qualified personal response.",
    [
      ["Não ___ a decisão hoje.", "The decision will not be published today.", "se publicará", ["publicar-se-á", "publicará-se"], "The negative governs pronoun placement."],
      ["Não que eu ___ do resultado.", "Not that I doubt the outcome.", "duvide", ["duvido", "duvidar"], "Reject an implied interpretation."],
    ],
    ["Anunciar-se-á o resultado amanhã.", "The result will be announced tomorrow.", "Lead with the verb in the formal future."],
    ["Não que eu me oponha.", "Not that I object. (include eu, opor-se)", "Place the reflexive pronoun before the subjunctive."]),
].map(lesson => ({ ...lesson, examples: EXTENSIONS.filter(item => item.level === lesson.level).map(item => item.examples[0]) }));
