# Learning plan

Built from the standards in `STANDARDS.md` and the research below. Learners see a short version on the Your progress page.

## The route to A2

Plan on **150 to 200 hours** of study. Portugal's state courses run up to 150 hours for A1 and A2 together ([AIMA](https://aima.gov.pt/pt/lingua-portuguesa/cursos-de-portugues-lingua-de-acolhimento-pla)). Cambridge suggests 180–200 guided hours for A2, though that's for learners of English ([Cambridge](https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours)). At five hours a week, that is roughly 7 to 9 months. The app covers part of it.

| Stage | Focus | Move on when |
| --- | --- | --- |
| 1. A1 units | Sounds and word endings, café, getting around, introductions, family, routine, shopping, clothes, pharmacy, free time | Each lesson and mission meets the standard once |
| 2. A2 units | Directions, home, work, health, paperwork | The same, and listening and reading hold 80% over 3 days |
| 3. Holding a conversation | Tutor role-play, a weekly talk with a person | Speaking holds 80%, and 80% of words have stuck |
| 4. A2 and beyond | A course or teacher, longer texts, writing | 70% or more on [CAPLE's model exam](https://caple.letras.ulisboa.pt/exame/2/ciple), to leave room above the 55% pass |

The units live in `src/lib/content/curriculum.ts`. Topics and grammar points were compared with public course and exam outlines. The lessons, stories, exercises and writing tasks are original; nothing was copied.

The stages are our design. No study has tested a complete program for English speakers learning European Portuguese to A2.

## A normal week

| When | Do | Roughly |
| --- | --- | --- |
| 4–5 days | One app session: recall, lesson, game, break, game, exit check | 20–25 min each |
| 2 of those days | Replay an older mission, words hidden, a little faster | 10 min |
| Once | A "Try it in real life" task, or a talk with a Portuguese speaker | 30 min |
| Once | A short clip from Portugal, with Portuguese captions and then without | 20 min |
| The rest | A course, teacher or graded reader | 2 hours or more |

Nobody has found one ideal session length, so the minutes are our choice. What matters is spreading them over the week.

## What the research says, and what the app does

| Finding | In the app |
| --- | --- |
| Spreading practice out beats cramming, more so on later tests ([Kim and Webb, 2022](https://onlinelibrary.wiley.com/doi/full/10.1111/lang.12479)) | Reviews at 1, 3, 7, then 17 days or so |
| Recalling a word keeps it; rereading it doesn't ([Karpicke and Roediger, 2008](https://science.sciencemag.org/content/319/5865/966.abstract)) | Learners type the word before they see it. Before, they rated themselves. |
| Recall on later days matters more than extra repeats today ([Rawson and Dunlosky, 2022](https://journals.sagepub.com/doi/full/10.1177/09637214221100484)) | A second hit on the same day no longer stretches the gap. This was a flaw in the old schedule. |
| Producing a word helps speaking *and* understanding; recognizing it mostly helps understanding ([Nakata, 2020](https://howtoeigo.net/research/wp-content/uploads/2021/03/Nakata-2020-The-Routledge-Handbook-of-Vocabulary-Studies_Part2.pdf)) | Picking from a list can't stretch the gap. Saying or typing can. |
| Prompting people to fix their own error tends to beat giving the answer ([Lyster and Saito, 2010](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/oral-feedback-in-classroom-sla/4999EE1C8379B2BF026B148EAF373CA1)) | First miss gets a hint, the second gets the answer, and the word returns tomorrow |
| Speech-recognition practice works best with clear feedback, over 5 weeks or more ([Ngo et al., 2024](https://www.cambridge.org/core/journals/recall/article/effectiveness-of-automatic-speech-recognition-in-eslefl-pronunciation-a-metaanalysis/A915444CF252B61D14961D2FE733822D)) | Word-by-word marks. The gain was small for people practicing alone and larger with others, so the plan includes a weekly talk with a person. |
| AI help can hurt learning when it hands over answers; hints from it did not ([Bastani et al., 2025](https://www.pnas.org/doi/10.1073/pnas.2422633122), a school maths study) | The tutor and the writing feedback give clues first and a correction after a second try |
| Repeating a speaking task improves it ([2025 meta-analysis](https://www.sciencedirect.com/science/article/pii/S0346251X25002787)) | Replays, plus one real-life task per mission |
| Games help by a small-to-medium amount ([Dixon et al., 2022](https://www.lltjournal.org/item-detail/1010)) | Games practice what a lesson taught; they don't replace it |
| Sleep after learning helps new words stay ([Schimke et al., 2021](https://link.springer.com/article/10.3758/s13423-021-01980-3)) | A word never counts as stuck on the day it's learned |
| Many learners quit apps early ([Hwang et al., 2024](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/acceptance-and-engagement-patterns-of-mobileassisted-language-learning-among-nonconventional-adult-l2-learners-a-survival-analysis/C1186B329F808A11DDF2C748E77FD1EE)) | No penalty for a gap |

**Left out on purpose:** streaks (they bring people back, but we found no proof they teach more), and matching lessons to a "learning style" ([Pashler et al., 2008](https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x) found no good support). Onboarding asks how you like things explained. Treat that as a preference, not a way to learn faster.

**Read effect sizes with care.** Language studies tend to report large ones ([Plonsky and Oswald, 2014](https://onlinelibrary.wiley.com/doi/full/10.1111/lang.12079)). They say what to try first, not how much anyone will gain. Several papers were read as abstracts only, and some of the memory studies were small or used facts rather than foreign words.

## Everyday tasks

| Mission | You practice | Then, for real |
| --- | --- | --- |
| Sound & Cognates | Words that look like English | Find three *-ção*, *-dade* or *-mente* words on a sign |
| Cascading Café | Ordering breakfast | Order at a counter |
| Next Stop | Tickets | Buy one from a person |
| Finding Home | Apartment features | Read three listings |
| At the Pharmacy | Everyday items | Ask for one |
| **Market Day** (new) | Weights and amounts | Buy fruit by the kilo |
| **Take a Number** (new) | Forms and proofs | Read the signs in a public office |
| **At the Health Center** (new) | Made-up symptoms | Find your nearest center and read its hours |
| **Meeting People** (new) | What you like doing | Tell one person, and ask them back |
| The six missions added 22 December | Personal details, family, routine, clothes, directions, a day at work | See each mission's "Try it in real life" |

Every mission also has a version for people who aren't in Portugal yet.
