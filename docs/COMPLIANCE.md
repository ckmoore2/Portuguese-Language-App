# Compliance

Checked 22 December 2026. This is an engineer's checklist, not legal advice. Have a lawyer who knows Portuguese data protection and consumer law read the privacy and terms pages before sign-ups open.

Assumed: a free web app, no ads or analytics, run by a small company, used by adults in the United States and Portugal.

## In the app now

| Rule | What it asks for | Where |
| --- | --- | --- |
| GDPR [Art. 13](https://gdpr-info.eu/art-13-gdpr/) | Say who you are, what you collect, why, who receives it, and people's rights | `/privacy` |
| GDPR [Art. 17](https://gdpr-info.eu/art-17-gdpr/) | Erase data on request | Settings, notes page |
| GDPR [Art. 20](https://gdpr-info.eu/art-20-gdpr/) | A copy in a machine-readable format | Settings, "Download my data" |
| GDPR [Art. 5(1)(c)](https://gdpr-info.eu/art-5-gdpr/) | Keep only what's needed | `study_results` holds which lesson, story or writing task was done, tries and best score. Text from the writing tasks is never saved or logged. It reaches the AI company only when the learner asks for feedback, with a notice beside the button. `users.avatar` stores only a built-in illustration ID, never an uploaded photo |
| GDPR Art. 21 | A way to object | Tutor notes switch |
| AI Act [Art. 50(1)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50), since 2 August 2026 | Tell people they're talking to an AI | Notice in the tutor and on translations |
| Portugal's cookie rule, [Law 41/2004](https://diariodarepublica.pt/dr/detalhe/lei/41-2004-480710) Art. 5 | Consent, except for what's strictly necessary | Login cookies end with the session unless the person ticks "Keep me logged in". The [Commission's guide](https://commission.europa.eu/resources/europa-web-guide/design-content-and-development/privacy-security-and-legal-notices/cookies-and-similar-technologies_en) treats session login cookies as exempt |
| [Decree-Law 7/2004](https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2004-73199154-73197494) Art. 10 | Show the provider's name, address, email, registration and tax number | Privacy and terms pages, once `OWNER_*` is set. Applies directly if the company is established in Portugal |
| App stores: [Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [Google](https://support.google.com/googleplay/android-developer/answer/13327111) | Account deletion inside the app | Settings. Only matters if the app goes into a store |

## Why accounts are 18 and over

A product choice. Portugal lets people consent to online services from [13](https://data.dre.pt/eli/lei/58/2019/08/08/p/dre/pt/html) (Law 58/2019, Art. 16). Other EU countries can set any age up to [16](https://gdpr-info.eu/art-8-gdpr/), and US rules on children under 13 ([COPPA](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)) apply once an operator knows it has a child's data. An app about relocating is for adults, so one adult age avoids all of that. The app asks people to confirm it; it doesn't verify it.

## Games, coins and pods

| Question | Where it stands |
| --- | --- |
| What strangers see | A name built from a fixed list, scores and ready-made phrases. Joining is a choice, and `players.listed` takes someone off leaderboards. Leaving deletes the player's rows. Matches shared with others keep a score, time, place and rating in `matches.leavers`, with no name or id, so a loser can't erase the winner's result. **Ask the lawyer whether that counts as anonymous** |
| Timed speaking | Recordings stay in the browser and are dropped when the page closes. Nothing is sent or stored |
| Voice check-ins | The clip goes to the speech service and is dropped. Only "checked in" is stored. The transcript is shown once to the speaker |
| Text between people | Only a pod's story relay. An AI check blocks insults, contact details and private facts before anyone else sees a line. It will miss some |
| Coins | Earned only by practice. No purchase, sale, transfer, cash-out or prize |
| Gambling law, Portugal | [Decree-Law 422/89](https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1989-67109378) Art. 1 defines games of chance as ones whose result rests only or mainly on luck. [Art. 159](https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1989-67109378-117132998) covers contests, knowledge ones included, that award prizes with economic value. Coin goals depend on practice and coins have no economic value, so neither seems to fit. **This is a reading by an engineer; ask the lawyer.** US state rules were not researched |

Any change that gives coins a price, a prize or a way out reopens the gambling question.

## Does not seem to apply today

| Rule | Why | What would change that |
| --- | --- | --- |
| [European Accessibility Act](https://eur-lex.europa.eu/eli/dir/2019/0882) | Covers a fixed list of services such as online sales, and exempts service companies with under 10 people and up to €2 million in turnover or balance sheet | Selling subscriptions as a larger company |
| [California's CCPA](https://oag.ca.gov/privacy/ccpa) | Applies to large companies, or ones that buy or sell a lot of personal data | Passing its size limits. They change, so check the current ones |
| AI Act Art. 50(2) marking, for translations | The Commission's [guidelines](https://digital-strategy.ec.europa.eu/en/policies/guidelines-ai-transparency-obligations) list AI translations of text as exempt | The translator starting to rewrite or summarize |

## Still open: do these before sign-ups

1. **Fill in `OWNER_*`.** Use the real legal entity. Sign-ups are blocked until then.
2. **Data agreements.** Accept a data processing agreement with Supabase, the AI company, and Microsoft or OpenAI if used. Record how each covers transfers out of the EU, and update the privacy page.
3. **EU representative.** If the company is outside the EU and serves people there, GDPR [Art. 27](https://gdpr-info.eu/art-27-gdpr/) usually requires one, named on the privacy page.
4. **AI marking for the tutor and voices.** Art. 50(2) also asks providers to make AI text and audio detectable by machines. The tutor's replies and the synthetic voices may fall under it. The app has no such marks. Ask the AI and speech companies what theirs cover.
5. **Portuguese versions** of the legal pages, if the app is offered to people in Portugal. Ask the lawyer. A native speaker must review them.
6. **Trademark search** for "Mercury 3 Nine" and "Zodiac Gemini". Mercury and Gemini are both names of existing technology products, and Gemini is Google's AI, which this app can use.
7. **Records and breaches.** Write down what data is processed, and who does what if it leaks.
8. **Reporting and moderation.** Pods let people read each other's lines. When owner details are configured, the pod page can open an email draft with a line ID. No one is assigned to handle complaints yet. Confirm the mailbox, retention rules and response process before inviting players. Ask the lawyer which duties under the EU Digital Services Act apply. Not researched yet.
9. **Coin goals.** Have the lawyer confirm the reading above, for Portugal and the US states you serve.
10. **If the app starts charging:** prices, refunds, the EU 14-day withdrawal right, Portugal's complaints book, and accessibility all need work first. Not researched yet.

## Operating procedure for review before launch

No operator, support mailbox or incident lead has been confirmed. Assign people and backups before the pilot. The following is a proposed workflow.

| Area | What the assigned person does | Evidence to keep |
| --- | --- | --- |
| Service owner | Confirm the public name, address, mailbox, providers, regions and contract terms. Compare actual settings with the privacy notice. | Dated configuration checklist without secret values |
| Support | Test the reporting mailbox using a fictitious pod. A report includes a line ID and the sender's address. Check the identified line, record the decision and notify the sender. If the line is gone, record that finding. | Case ID, dates, action and rationale. Avoid copying story content |
| Incident lead | Document the time first noticed, affected features and data categories. Contain the issue, preserve relevant logs with restricted access and involve the service owner and counsel promptly. | Timeline, actions, impact assessment and decision on notifications |
| Privacy contact | Track requests for access, correction, export and removal. Verify the requester through an approved process. Confirm what was removed from the account and what remains with providers. | Request status and date of response |
| Release lead | Verify restoration in staging with synthetic data, review the cause of any incident and confirm corrective actions before resuming the affected feature. | Test results, sign-off and follow-up dates |

Set retention and deletion schedules for support email, incident records, backups and provider logs. Add confirmed schedules and transfer arrangements to the notices before publication. The in-app report link opens the user's mail client. The app does not transmit a report automatically or maintain a moderation queue.
