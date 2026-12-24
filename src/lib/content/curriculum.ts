import type { MissionType } from "@/lib/domain";

/**
 * The order things are taught in. Units, wording, examples and exercises are our own. The public outlines
 * in OUTLINES were used only as a checklist of topics and grammar points; nothing is copied from them, and
 * none of their owners has reviewed or approved this app.
 */
export type UnitLevel = "A1" | "A2";

export interface Unit {
  id: string;
  level: UnitLevel;
  title: string;
  /** What the learner can do afterwards. */
  canDo: string;
  lessons: readonly string[];
  /** Lessons from the list above that came after people had started. They never undo a finished unit. */
  addedLater?: readonly string[];
  /** The whole unit came after people had started. It is optional for anyone who is through a later unit. */
  optionalOncePast?: boolean;
  mission: MissionType;
  story: string;
  writing: string;
}

export const UNITS: readonly Unit[] = [
  {
    id: "patterns", level: "A1", title: "Spot the patterns",
    canDo: "Decode European Portuguese vowel reduction, core connecting words and familiar cognate endings.",
    lessons: ["ep_sound_bridge", "cognate_patterns"], mission: "sound_and_cognates", story: "nota_na_pasta", writing: "w_pattern_note", optionalOncePast: true,
  },
  {
    id: "order_food", level: "A1", title: "Order in a café",
    canDo: "Order something to eat and drink, and ask what it costs.",
    lessons: ["polite_request", "there_is"], mission: "cascading_cafe", story: "cafe_da_esquina", writing: "w_cafe_order",
  },
  {
    id: "get_around", level: "A1", title: "Get around by train and bus",
    canDo: "Find the station, buy a ticket and understand departure times.",
    lessons: ["where_is", "what_time", "words_tion"], addedLater: ["words_tion"], mission: "transit_ticket", story: "comboio_das_nove", writing: "w_meeting_point",
  },
  {
    id: "introduce", level: "A1", title: "Introduce yourself and fill in a form",
    canDo: "Say who you are and where you come from, and complete a simple form.",
    lessons: ["ser_origin", "pronoun_after", "tu_or_formal"], mission: "personal_details", story: "primeiro_dia", writing: "w_introduce",
  },
  {
    id: "family", level: "A1", title: "Talk about people",
    canDo: "Name family members and describe someone.",
    lessons: ["my_your", "ser_estar"], mission: "family_people", story: "fotografia_familia", writing: "w_describe_person",
  },
  {
    id: "routine", level: "A1", title: "Describe your day",
    canDo: "Say what you do every day and what you are doing now.",
    lessons: ["every_day", "routine_self", "right_now"], mission: "daily_routine", story: "sabado_em_casa", writing: "w_my_day",
  },
  {
    id: "food_shopping", level: "A1", title: "Shop for food",
    canDo: "Ask for amounts and say what you need.",
    lessons: ["need_to", "in_on_at"], mission: "market_day", story: "lista_compras", writing: "w_shopping_note",
  },
  {
    id: "clothes", level: "A1", title: "Shop for clothes",
    canDo: "Point out this one or that one, and ask to try it on.",
    lessons: ["this_that", "false_friends"], addedLater: ["false_friends"], mission: "clothes_shop", story: "sapatos_novos", writing: "w_clothes_exchange",
  },
  {
    id: "pharmacy", level: "A1", title: "Use a pharmacy",
    canDo: "Say how you feel, ask for everyday items and read a notice.",
    lessons: ["have_feeling", "have_to"], mission: "pharmacy_visit", story: "aviso_farmacia", writing: "w_cancel_plans",
  },
  {
    id: "free_time", level: "A1", title: "Make plans with people",
    canDo: "Say what you like, invite someone and agree on a time.",
    lessons: ["likes", "going_to"], mission: "meeting_people", story: "planos_domingo", writing: "w_invite",
  },
  {
    id: "directions", level: "A2", title: "Follow directions",
    canDo: "Understand directions and instructions, and give simple ones.",
    lessons: ["commands", "with_me", "through_in_a"], addedLater: ["through_in_a"], mission: "finding_way", story: "procura_museu", writing: "w_directions",
  },
  {
    id: "home", level: "A2", title: "Choose a home",
    canDo: "Compare two places, and give an opinion with a reason.",
    lessons: ["comparing", "opinions", "words_ty_ly"], addedLater: ["words_ty_ly"], mission: "apartment_viewing", story: "visita_apartamento", writing: "w_compare_homes",
  },
  {
    id: "work", level: "A2", title: "Talk about work",
    canDo: "Tell someone what you did and what you have not done yet.",
    lessons: ["past_regular", "past_irregular", "already_yet"], mission: "work_day", story: "primeira_semana", writing: "w_yesterday",
  },
  {
    id: "health", level: "A2", title: "Explain a health problem",
    canDo: "Say what is wrong and since when, and how things used to be.",
    lessons: ["since_ago", "lately", "used_to"], mission: "health_center", story: "uma_consulta", writing: "w_then_and_now",
  },
  {
    id: "official", level: "A2", title: "Deal with offices in writing",
    canDo: "Ask for documents, and write a polite message or complaint.",
    lessons: ["messages", "object_pronouns", "nothing_nobody"], mission: "service_desk", story: "email_camara", writing: "w_formal_email",
  },
];

export const findUnit = (id: string): Unit | undefined => UNITS.find((unit) => unit.id === id);
/** The unit a lesson, story, writing task or mission belongs to. */
export const unitOf = (id: string): Unit | undefined =>
  UNITS.find((unit) => unit.mission === id || unit.story === id || unit.writing === id || unit.lessons.includes(id));

export const OUTLINES_READ_ON = "2026-12-22";

/** Public outlines whose topics we compared ours with. */
export const OUTLINES = [
  { label: "Portugal's state courses for A1 and A2", by: "ANQEP, National Qualifications Catalogue", url: "https://catalogo.anqep.gov.pt/ufcdDetalhe/7289" },
  { label: "CIPLE, the A2 exam", by: "CAPLE, University of Lisbon", url: "https://caple.letras.ulisboa.pt/exame/2/ciple" },
] as const;
