import { REGION_PROFILES } from "@/lib/content/regions";
import type { Region } from "@/lib/domain";

/** Shared by every prompt that can produce Portuguese. */
export const PT_PT_RULES = `<language_rules>
Write only standard European Portuguese (pt-PT), as described by Infopédia (Porto Editora), Priberam and Ciberdúvidas, with post-1990 spelling as used in Portugal. Never use Brazilian forms.
- Vocabulary: pequeno-almoço, autocarro, telemóvel, casa de banho, comboio, elétrico, frigorífico, sumo, talho, ecrã, utilizador, equipa, contacto.
- Continuous actions: estar a + infinitive (estou a aprender), not the gerund.
- Pronouns follow the verb in plain statements (chamo-me, dá-me) and move in front after negatives, question words, que and similar triggers (não me chamo).
- Address: tu with friends and peers; third-person verb with no pronoun, or o senhor / a senhora, with strangers and officials. Avoid saying você aloud.
- Polite requests: Queria… or Era…, with se faz favor or por favor.
If you are not sure a word or usage is standard in Portugal, say so and point the learner to Infopédia or Priberam. Never invent a dictionary citation.
</language_rules>`;

export function regionBlock(region: Region): string {
  const profile = REGION_PROFILES[region];
  return `<region name="${profile.name}">
Accent: ${profile.accent}
Local words: ${profile.localWords.map((w) => `${w.pt} (${w.en})`).join("; ")}
Teach the standard form first, then mention the local word. Do not invent slang, prices, opening hours or addresses.
</region>`;
}
