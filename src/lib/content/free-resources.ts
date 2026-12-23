/**
 * Free ways to learn European Portuguese outside the app. Links only: free to use isn't free to copy,
 * so never put another site's lessons, audio or transcripts in the app or in training data.
 *
 * Left out on purpose: the US Foreign Service Institute course, which its own preface says is
 * "drawn principally from Brazilian sources", and any app that teaches Brazilian Portuguese only.
 */

/** Date every link and claim below was last checked. */
export const RESOURCES_CHECKED_ON = "2026-12-22";

export interface FreeResource {
  id: string;
  title: string;
  goodFor: string;
  /** What is free, and what isn't. */
  detail: string;
  link: { label: string; url: string };
  /** Shown first when something stops people using it today. */
  notice?: string;
}

export const FREE_RESOURCES: readonly FreeResource[] = [
  {
    id: "practice-portuguese",
    title: "Practice Portuguese",
    goodFor: "Listening",
    detail: "Short dialogues and a podcast recorded by native speakers from Portugal. The audio and video are free. Most transcripts and the full lessons need a paid membership.",
    link: { label: "What's free on Practice Portuguese", url: "https://www.practiceportuguese.com/blog/learn-european-portuguese-free/" },
  },
  {
    id: "pimsleur-library",
    title: "Pimsleur, through your library",
    goodFor: "Speaking",
    detail: "Thirty audio lessons of about 30 minutes each. Free with a library card if your library carries it. Pick the one marked European.",
    link: { label: "Find a library that has it", url: "https://www.overdrive.com/media/2216193/pimsleur-portuguese-european-level-1" },
  },
  {
    id: "memrise",
    title: "Memrise",
    goodFor: "Words and phrases",
    detail: "Words spoken by native speakers. Free to start, with a paid plan for more. Choose Portuguese (EU), not Portuguese (BR).",
    link: { label: "Memrise: Portuguese (EU)", url: "https://www.memrise.com/en-us/learn-portuguese/portuguese-course" },
  },
  {
    id: "drops",
    title: "Drops",
    goodFor: "Five minutes of vocabulary",
    detail: "Picture-based word games. There's a free tier, with a paid plan for unlimited time. Choose European Portuguese.",
    link: { label: "Drops: European Portuguese", url: "https://languagedrops.com/language/learn-european-portuguese" },
  },
  {
    id: "rtp-ensina",
    title: "RTP Ensina",
    goodFor: "Your first words",
    detail: "About 200 basic words with English translations, from Portugal's public broadcaster. It's a starter list, not a course.",
    link: { label: "RTP Ensina: Portuguese for non-native speakers", url: "https://ensina.rtp.pt/tema/portugues-lingua-nao-materna/" },
  },
  {
    id: "pla",
    title: "State-run classes (PLA)",
    goodFor: "A teacher and a certificate, once you're in Portugal",
    detail: "Free in most cases, in person or online. You need a residence permit, a qualifying visa or one of the other documents gov.pt lists. Certificates go from A1 to B2.",
    link: { label: "gov.pt: learning Portuguese (in Portuguese)", url: "https://www.gov.pt/guias/cidadaos-estrangeiros-em-portugal-aprender-portugues" },
  },
  {
    id: "aima-online",
    title: "Plataforma de Português Online",
    goodFor: "A full self-study course",
    notice: "Down for maintenance when we checked.",
    detail: "The Portuguese immigration agency's free course: 24 everyday topics with text, audio and video, available in English. No certificate.",
    link: { label: "AIMA: about the course (in Portuguese)", url: "https://aima.gov.pt/pt/lingua-portuguesa/plataforma-de-portugues-online" },
  },
];
