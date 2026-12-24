import { seededRandom, shuffle } from "@/lib/game/engine";

/**
 * Grammar-building domino links for European Portuguese (pt-PT).
 * Every `trigger` and `form` is unique across the bank so any drawn hand has one unambiguous chain.
 */
export interface DominoLink {
  /** Open grammar prompt on the right half of the preceding domino. */
  trigger: string;
  /** Standard European Portuguese form on the left half of the next domino. */
  form: string;
  /** Plain explanation shown when the learner snaps the tile in place. */
  note: string;
  /** Complete natural phrase to play aloud when matched. */
  speak: string;
}

export const DOMINO_LINKS: readonly DominoLink[] = [
  // Mandatory preposition contractions
  { trigger: "de + o", form: "do", note: "of / from the (masculine singular)", speak: "do Porto" },
  { trigger: "de + a", form: "da", note: "of / from the (feminine singular)", speak: "da estação" },
  { trigger: "de + os", form: "dos", note: "of / from the (masculine plural)", speak: "dos amigos" },
  { trigger: "de + as", form: "das", note: "of / from the (feminine plural)", speak: "das ruas" },
  { trigger: "em + o", form: "no", note: "in / on the (masculine singular)", speak: "no comboio" },
  { trigger: "em + a", form: "na", note: "in / on the (feminine singular)", speak: "na pasta" },
  { trigger: "em + um", form: "num", note: "in a (masculine singular)", speak: "num livro" },
  { trigger: "em + uma", form: "numa", note: "in a (feminine singular)", speak: "numa loja" },
  { trigger: "a + o", form: "ao", note: "to the (masculine singular)", speak: "ao café" },
  { trigger: "a + a", form: "à", note: "to the (feminine singular)", speak: "à estação" },
  { trigger: "por + o", form: "pelo", note: "by / through the (masculine)", speak: "pelo parque" },
  { trigger: "por + a", form: "pela", note: "by / through the (feminine)", speak: "pela cidade" },

  // Com + pronoun (EP forms)
  { trigger: "com + mim", form: "comigo", note: "with me", speak: "fala comigo" },
  { trigger: "com + ti", form: "contigo", note: "with you (informal)", speak: "vou contigo" },
  { trigger: "com + nós", form: "connosco", note: "with us (European Portuguese spelling)", speak: "vêm connosco" },

  // European Portuguese progressive (estar a + infinitive)
  { trigger: "estou + falar", form: "a falar", note: "Portugal uses estar a + infinitive, not the gerund", speak: "estou a falar" },
  { trigger: "está + chover", form: "a chover", note: "happening right now: estar a + infinitive", speak: "está a chover" },
  { trigger: "estamos + ver", form: "a ver", note: "ongoing action with estar a + infinitive", speak: "estamos a ver" },

  // Enclitic vs proclitic pronouns
  { trigger: "dá + me (command)", form: "dá-me", note: "positive commands attach the pronoun with a hyphen", speak: "dá-me o livro" },
  { trigger: "vejo + o (neutral)", form: "vejo-o", note: "neutral statements put the pronoun after the verb", speak: "vejo-o amanhã" },
  { trigger: "não + vejo + o", form: "não o vejo", note: "negation pulls the pronoun in front of the verb", speak: "não o vejo" },
  { trigger: "já + enviei + lhe", form: "já lhe enviei", note: "já pulls the pronoun in front of the verb", speak: "já lhe enviei" },
  { trigger: "chamo + me", form: "chamo-me", note: "never open a sentence with me in European Portuguese", speak: "chamo-me Ana" },

  // High-frequency verb + preposition & aspect patterns
  { trigger: "gosto + café", form: "de café", note: "gostar always takes de", speak: "gosto de café" },
  { trigger: "preciso + ajuda", form: "de ajuda", note: "precisar takes de", speak: "preciso de ajuda" },
  { trigger: "tenho + sair", form: "de sair", note: "ter de + infinitive means have to", speak: "tenho de sair" },
  { trigger: "queria + pagar", form: "pagar", note: "after queria, the next verb stays in the infinitive", speak: "queria pagar" },
  { trigger: "ainda + cheguei", form: "não cheguei", note: "ainda não means not yet", speak: "ainda não cheguei" },
  { trigger: "mais caro + ontem", form: "do que ontem", note: "comparisons use mais … do que", speak: "mais caro do que ontem" },
  { trigger: "tão rápido + metro", form: "como o metro", note: "equal comparisons use tão … como", speak: "tão rápido como o metro" },
  { trigger: "vivo cá + um ano", form: "há um ano", note: "há + length of time means for (still ongoing)", speak: "vivo cá há um ano" },

  // Gender and number agreement
  { trigger: "a casa + novo", form: "nova", note: "feminine singular adjective ends in -a", speak: "a casa nova" },
  { trigger: "os dias + longo", form: "longos", note: "masculine plural adjective ends in -os", speak: "os dias longos" },
  { trigger: "as ruas + calmo", form: "calmas", note: "feminine plural adjective ends in -as", speak: "as ruas calmas" },
  { trigger: "o autocarro + cheio", form: "cheio", note: "masculine singular agrees with o autocarro", speak: "o autocarro cheio" },
  { trigger: "uma solução + possível", form: "possível", note: "-vel adjectives stay the same for masculine and feminine", speak: "uma solução possível" },
];

export const DOMINO_HAND = 6;

export interface DominoTile {
  /** Which link in the round's chain this tile satisfies. Stays on the server. */
  step: number;
  /** The Portuguese form shown on the left half of this tile. */
  left: string;
  /** The next grammar prompt shown on the right half of this tile. */
  right: string;
}

export interface DominoRound {
  /** The opening prompt already placed on the table. */
  startPrompt: string;
  /** Ordered links used to validate each step and show feedback explanations. */
  links: readonly DominoLink[];
  /** Shuffled hand shown to the player. */
  hand: readonly DominoTile[];
}

export const DOMINO_END = "Fim ✓";

/** Builds a deterministic, unambiguous domino chain and shuffled hand for `seed`. */
export function dominoRound(seed: number, count = DOMINO_HAND): DominoRound {
  const links = shuffle(DOMINO_LINKS, seededRandom(seed)).slice(0, count);
  const tiles: DominoTile[] = links.map((link, step) => ({
    step,
    left: link.form,
    right: step + 1 < links.length ? links[step + 1].trigger : DOMINO_END,
  }));
  return {
    startPrompt: links[0].trigger,
    links,
    hand: shuffle(tiles, seededRandom(seed + 4099)),
  };
}
