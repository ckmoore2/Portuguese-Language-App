# The word and sentence bank

The card and tile games at `/games` deal from `src/lib/content/bank.ts`. Compete's Word Pairs uses its words too, and keeps the chosen ones with the match, so new packs never change a match that's open.

## How a learner sees it
1. **Due first.** A miss brings a word back tomorrow. A word that's right waits 1 day, then 3, then about a week, and longer after that. This happens in Word pairs without the clock. Memory is partly luck, so it only moves a word to the next day, and the sprint saves nothing.
2. **A few new ones.** Each deal of eight keeps three places for new entries, and gives them more when few words are due. Words that aren't due yet only fill the gaps once everything has been met.
3. **Harder as it sticks.** A learner starts at their own level. When 60% of that level has been right on at least two days, the next level opens, and it stays open once something from it has been saved. Word pairs also adds one tile that doesn't belong at 30%, and two at 60%.
4. **New packs on a date.** A pack stays hidden until its `from` day in Lisbon.

These results never count toward "kept" words or the progress page, because picking a tile can be a lucky guess.

## Add a pack
1. Add `words(...)` or `sentences(...)` to `BANK`, with an id, title, level, `from` date and at least eight entries.
2. Look up each word in [Infopédia](https://www.infopedia.pt/) and [Priberam](https://dicionario.priberam.org/), by hand. Put the page you read last in the entry. Leave it out if you didn't check, and never guess one.
3. Give each entry a picture in `src/lib/content/pictures.ts`. No two words can share one, and no two sentences. `npm test` tells you what's missing.
4. For sentences, make sure each first half and its English lead to one second half only.
5. Run `npm test`. It checks for Brazilian forms, repeated words, unclear pairs, sizes and dates.
6. Ask a native speaker from Portugal to read it.

## Generate card, tile, and domino items together

Use `src/lib/content/tile-factory.ts` when adding a new deck or pattern so Memory cards, Word Pairs tiles, Domino ends/sets, and Sentence Chain links stay in sync from one list:

- `createGameItem(input, { idPrefix, pictureMap })` — builds one `TilePair`, optional `DominoEnd` (auto-stripping leading `o`/`a`/`os`/`as` to infer `m`/`f`/`mp`/`fp`), and optional `BankEntry`.
- `createPhraseItem(input, { idPrefix, pictureMap })` — builds one two-part `TilePair` and optional `ChainLink` for sentence-building dominoes.
- `createGameBatch(input, pictureMap)` — builds a full `TileDeck`, optional `DominoSet`, picture map, and validation `issues` (Brazilian forms, duplicates, missing icons/clues, bad dictionary URLs, and short domino fits).

See `ILLUSTRATED_BATCH` in `src/lib/content/tiles.ts` for a live example.

## Rules
- Don't change or reuse an entry's id once its pack is out. Review dates are stored under it.
- To retire an entry, delete it. Old review dates for it are ignored.
- Nothing joins the bank automatically. AI can draft a pack, but a person reads it before it ships.
- Write packs ahead, so there's always one with a future date.

## Weekly release and artwork review

Prepare both kinds of pack on Friday for the following Monday in Lisbon. Keep existing schedules and stable IDs. Open the Games page again to load a newly released pack. Fresh words and Fresh sentences also appear in the Dominoes pattern menu, using the complete spoken Portuguese and English gloss. Grammar patterns keep their own rules. Missions shuffle their own region-specific items at the start of each play, with weak items first.

For each changed meaning, check the illustration in both languages. Use a distinct picture per item within each kind. Register new watercolor sheets in `src/lib/content/watercolors.ts` in row order. Use nine equal cells on a square white sheet, at least 300 pixels per cell, with a clear gap around every object. For abstract phrases choose a meaningful symbol.

Run `npm test` and inspect the artwork and label snapshot diff. Compare new examples with the supplied card, ceramic and domino references. Check meaning, colors, clarity, crop, accents and legibility at phone and desktop sizes. After reviewing intentional changes only, run `npm test -- tests/game-art.test.ts -u` and review the diff again. Run `npm run test:e2e -- e2e/games.spec.ts` with the dev server stopped. The weekly CI run tests the default branch. Image metrics and checksums detect changes but cannot judge whether an illustration teaches the correct meaning.
