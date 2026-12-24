# Proficiency standards

Set 21 December 2026. The numbers live in `src/lib/standards.ts`; change them there and here together.

## The short version

| Level | What has to be true |
| --- | --- |
| **Round** | First try = 1 point, second = ½, after that 0. Skipped, self-rated or words-shown rounds aren't scored. |
| **Mission** | 80% in speaking, listening and reading/pictures, **each on its own**. Three rounds per skill, so one second try is fine and two aren't. |
| **Lesson** | 80% on its four practice exercises: 1 point for a first try, ½ for a second, 0 after that. The best score counts. |
| **Unit** | Every lesson in it, and its mission once. Lessons added after people had started are marked extra and don't hold a unit back. "Spot the patterns", a unit added after people had started, is optional for anyone through a later unit. Speaking that couldn't be scored doesn't hold a unit back. After 3 tries the path moves on and marks the unit for another visit; nothing is locked. |
| **Session** | The mission bar across its games, plus 80% of words typed from memory: words due from earlier days (when any are due) and up to five from today. |
| **Skill** | The average of the latest 24 graded rounds, once there are at least 12 on 3 different days. |
| **Word** | "Stuck" once it has been said or typed correctly on three later days. In the database that is a review gap of 14 days or more. |

Skill levels: **New** below 72%, **Familiar** 72–79%, **Meets the standard** 80–89%, **Strong** 90% and up.

## How each skill is measured

| Skill | Rounds | What counts as right |
| --- | --- | --- |
| Speaking | Say the item, say the order | Word-level pronunciation score of 60 or more from Azure, or every word recognized when only transcription is available |
| Listening | Hear it and pick, hear an order | Right choice with the words hidden |
| Visual | Read it and pick the picture, read an order | Right choice from the pictures |

Lessons and "say the item" rounds offer **Listen, then repeat**: the phrase plays, then the microphone opens. It still earns full credit, because the words are on screen anyway and the score is for pronunciation. "Say the order" rounds don't offer it, since hearing the phrase would give away the answer.

**Say it three times** isn't scored and doesn't count toward a unit. It is adapted from Paul Nation's 4/3/2 activity. Our turns are much shorter and there is no listener, and nobody has tested whether this version works as well.

If no scoring service is connected, speaking shows as **not measured**. It never counts as a pass.

## Why 80%

Portugal's A2 exam, CIPLE, passes people at 55% overall ([CAPLE](https://caple.letras.ulisboa.pt/exame/2/ciple)). The app's rounds are easier to guess than an exam, so 55% here would mean less.

1. With four choices, full credit for the first try and half for the second, blind guessing averages **37.5%**.
2. To know 55% of the material and guess the rest, a learner scores 0.375 + 0.55 × 0.625 = **72%**. That is the Familiar line.
3. The same sum for CIPLE's "Bom" grade, which starts at 70%, gives **81%**. We round to **80%**.
4. "Muito Bom", from 85%, gives **91%**. We round to 90% for Strong.

This is a product decision with its working shown. It is not an official conversion, and nobody has tested it against real CIPLE results. It also lines up with mastery teaching, where 80–90% is the usual bar ([Block and Burns, 1976](http://edt530fall09.pbworks.com/f/block_burns_1976.pdf)); that is a convention, not a proven best value. Where studies checked both, gains on in-class tests mostly faded on standardized exams, so a high score here is not a prediction for CIPLE.

**Why each skill separately?** CAPLE publishes one overall pass mark and no minimum per part. The app is stricter on purpose: a learner who reads well but can't follow speech will struggle at a counter.

## Why speaking uses 60

- Microsoft marks a word as mispronounced below 60 ([docs](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment)).
- The CEFR asks A2 speakers to be clear enough to understand, and says an accent is normal ([CEFR descriptors](https://rm.coe.int/cefr-descriptors-2020-/16809ed2c7)).
- No study we found checks automatic scores for learners of European Portuguese. **Tune this with real recordings.**
- Five commercial English recognizers made nearly twice as many errors for Black speakers as for white speakers ([Koenecke et al., 2020](https://pnas.org/doi/full/10.1073/pnas.1915768117)). That was native English, so it may not carry over. It's still a reason to offer retries and never lock anyone out over one score. Compare scores with human ratings from this app's own learners before trusting them.

## What Portugal asks for

Read 21 December 2026. General information, not legal advice.

| Step | Portuguese needed | App's target |
| --- | --- | --- |
| Residency visa | None listed ([visa portal](https://vistos.mne.gov.pt/en/national-visas/necessary-documentation/residency)) | Daily errands |
| Temporary permit | None in the general conditions ([Law 23/2007](https://pgdlisboa.pt/leis/lei_print_articulado.php?nid=920&tabela=leis)) | Daily errands |
| Family reunification permit | Portuguese training after the permit, needed for renewal; no level published ([Law 61/2025](https://diariodarepublica.pt/dr/detalhe/lei/61-2025-941547426)) | Start early |
| Permanent or EU long-term residence, after 5 years | "Basic Portuguese"; A2 is the level named for state-run courses ([AIMA](https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o), [Ordinance 183/2020](https://diariodarepublica.pt/dr/legislacao-consolidada/portaria/2020-139547347-139547419)) | A2 |
| Citizenship, after 10 years for US citizens | A2, plus civic knowledge ([Organic Law 1/2026](https://diariodarepublica.pt/dr/detalhe/lei-organica/1-2026-1123539996), [Ordinance 176/2014](https://diariodarepublica.pt/dr/detalhe/portaria/176-2014-56727877), [CAPLE](https://caple.letras.ulisboa.pt/pagina/2/faq)) | A2 or higher |

**Recheck in January 2027.** [Decree-Law 234/2026](https://diariodarepublica.pt/dr/detalhe/decreto-lei/234-2026-1206154012) rewrites the nationality rules from 1 January, and the test format, pass mark and fee weren't published when we checked.

Three details that are easy to get wrong:

- **A2 for permanent residence is partly our reading.** The law says only "basic Portuguese". The rules name A2 for certificates from state-run courses. Asking for the same level from an exam certificate is an inference.
- **The state's own citizenship test (PaN) is not CIPLE.** Its pass mark is 50% and it has no general speaking part. No sitting was expected in 2026.
- **The ten years don't start when you apply for a permit.** The rule that counted waiting time was repealed in May 2026.

## The app beside the A2 exam

| CIPLE part | Share | In the app | Missing |
| --- | --- | --- | --- |
| Reading and writing | 45% | Reading and picture rounds, stories, typed recall, lesson exercises, short messages | Longer texts, real forms, a person marking the writing |
| Listening | 30% | Listening rounds | Longer recordings, several speakers |
| Speaking | 25% | Speaking rounds, lessons, tutor role-play | A live examiner and a second candidate |

**Meeting every app standard does not mean A2.** The app teaches about 160 words and phrases in its missions, and 38 sentence and word patterns. Learners of English at A2 usually recognize 1,500 to 2,500 words, and learners of French about 1,650 ([Milton and Alexiou](https://www.enl.auth.gr/gala/14th/Papers/English%20papers/Milton&Alexiou.pdf)); we found no figures for Portuguese. The progress page says this to learners.
