import { expect, test, type Page } from "@playwright/test";
import { BANK } from "@/lib/content/bank";
import { DOMINO_SETS, decksFor, SENTENCE_CHAINS, type TilePair } from "@/lib/content/tiles";
import { button, expectNoSidewaysScroll, setUp, spoken, useVoice } from "./helpers";

const DECKS = decksFor("porto");
const deckNamed = (id: string) => DECKS.find((deck) => deck.id === id)!;
const tiles = (page: Page, side: string) => page.getByRole("group", { name: side, exact: true }).getByRole("button");
const holding = (page: Page, side: string, text: string) => tiles(page, side).filter({ has: page.getByText(text, { exact: true }) });

test.beforeEach(async ({ page }) => {
  await useVoice(page, "pt-PT");
  await setUp(page);
  await page.goto("/learn");
  await page.getByRole("link", { name: "Practice on your own with card and tile games" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Card and tile games");
  await expectNoSidewaysScroll(page);
});

/** Turns every card once to learn where it is, then matches from memory. */
async function clearMemory(page: Page, pairs: readonly TilePair[], count: number) {
  const board = page.getByRole("region", { name: "Memory" });
  const cards = board.getByRole("listitem").getByRole("button");
  await expect(cards).toHaveCount(count * 2);
  const place = new Map<string, number[]>();
  for (let i = 0; i < count * 2; i++) {
    if (await cards.nth(i).getAttribute("aria-disabled")) continue;
    await cards.nth(i).click();
    if ((await board.count()) === 0) return; // every pair happened to sit side by side
    const text = await cards.nth(i).innerText();
    const pair = pairs.find((entry) => text.startsWith(entry.left)) ?? pairs.find((entry) => text.startsWith(entry.right))!;
    place.set(pair.id, [...(place.get(pair.id) ?? []), i]);
  }
  for (const [a, b] of place.values()) {
    if ((await board.count()) === 0) return; // the spare card below can finish the board
    if (await cards.nth(a).getAttribute("aria-disabled")) continue;
    // Whatever was left face up, this turns over a fresh pair
    if ((await board.getByRole("button", { name: /face down$/ }).count()) % 2) await board.getByRole("button", { name: /face down$/ }).first().click();
    if ((await board.count()) === 0) return;
    if (await cards.nth(a).getAttribute("aria-disabled")) continue;
    await cards.nth(a).click();
    await cards.nth(b).click();
  }
}

test("memory cards: words, pictures and a second go at the misses", async ({ page }) => {
  await page.getByLabel("Deck").selectOption(DECKS[0].id);
  await page.getByLabel("Pairs", { exact: true }).selectOption("4");
  await clearMemory(page, DECKS[0].pairs, 4);
  // A rare lucky deal has no misses to practice, so play another
  while (!(await button(page, "Practice these as word pairs").isVisible())) {
    await button(page, "Play again").click();
    await clearMemory(page, DECKS[0].pairs, 4);
  }
  await expect(page.getByRole("heading", { name: "All matched" })).toBeFocused();
  await expectNoSidewaysScroll(page);
  expect((await spoken(page)).length).toBeGreaterThan(3);
  await button(page, "Practice these as word pairs").click();
  await expect(page.getByText("The pairs you missed.")).toBeVisible();
  await expect(page.getByText("The pairs you missed.")).toBeFocused();
  await expect(page.getByRole("region", { name: "Word pairs" })).toBeVisible();

  await page.getByRole("button", { name: /^Memory/ }).click();
  await page.getByLabel("Cards show").selectOption("pictures");
  await button(page, "Card 1, face down").click();
  await expectNoSidewaysScroll(page);
  await page.getByLabel("Cards show").selectOption("words");
  await button(page, "Card 1, face down").click();
  await expect(page.getByRole("region", { name: "Memory" }).getByRole("listitem").first().locator("strong")).toBeVisible();
  await page.getByLabel("Cards show").selectOption("sound");
  const down = page.getByRole("button", { name: /face down$/ });
  await expect(down).toHaveCount(8);

  // An open sound card says its word again when pressed, without using a turn
  const listen = page.getByRole("region", { name: "Memory" }).getByRole("button", { name: "Listen" });
  for (let i = 0; i < 8 && (await listen.count()) === 0; i++) await page.getByRole("button", { name: `Card ${i + 1}, face down` }).click();
  // After a miss two cards are up, and pressing one starts a new turn with it. Get to one open card first
  if (await page.getByText("Those two don't match.").isVisible()) await listen.first().click();
  const turns = await page.getByText(/ matched\. \d+ turns?\.$/).innerText();
  const before = (await spoken(page)).length;
  await listen.first().click();
  await expect.poll(async () => (await spoken(page)).length).toBe(before + 1);
  await expect(page.getByText(turns, { exact: true })).toBeVisible();
});

test("word pairs: a clue, then the answer, then the whole deck", async ({ page }) => {
  const deck = deckNamed("opposites");
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  await page.getByLabel("Deck").selectOption(deck.id);
  const lefts = () => tiles(page, "Portuguese").evaluateAll((nodes) => nodes.map((node) => node.querySelector("span[lang]")!.textContent!));

  const [first, second] = (await lefts()).map((text) => deck.pairs.find((pair) => pair.left === text)!);
  for (const reply of [`Not quite. ${first.clue}`, `Not quite. ${first.left} goes with ${first.right}.`]) {
    await holding(page, "Portuguese", first.left).click();
    await holding(page, "The other half", second.right).click();
    await expect(page.getByText(reply, { exact: true })).toBeVisible();
  }
  for (let round = 1; round <= 2; round++) {
    await expect(page.getByText(`Round ${round} of 2`)).toBeVisible();
    for (const text of await lefts()) {
      await holding(page, "The other half", deck.pairs.find((pair) => pair.left === text)!.right).click();
      await holding(page, "Portuguese", text).click();
    }
    await expectNoSidewaysScroll(page);
    if (round === 1) {
      await expect(button(page, "Next round")).toBeFocused();
      await button(page, "Next round").click();
    }
  }
  await expect(page.getByRole("heading", { name: "All joined" })).toBeFocused();
  await expect(page.getByText("You got 90%.")).toBeVisible();
});

test("word pairs saves a mission word missed twice, and offers another try when that fails", async ({ page }) => {
  const saves: string[] = [];
  let offline = true;
  await page.route("**/games", async (route) => {
    const body = route.request().postData() ?? "";
    if (route.request().method() !== "POST" || !body.includes("itemIds")) return route.continue();
    saves.push(body);
    return offline ? route.abort() : route.continue();
  });
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  await page.getByLabel("Deck").selectOption(DECKS[0].id);
  const { pairs } = DECKS[0];
  let missed: TilePair | undefined;
  for (let done = false; !done;) {
    const left = tiles(page, "Portuguese");
    const words = await left.evaluateAll((nodes) => nodes.map((node) => node.querySelector("span[lang]")!.textContent!));
    const [first, second] = words.map((text) => pairs.find((pair) => pair.left === text)!);
    if (!missed) {
      missed = first;
      for (let i = 0; i < 2; i++) {
        await holding(page, "Portuguese", first.left).click();
        await holding(page, "English", second.right).click();
      }
    }
    for (const text of words) {
      await holding(page, "Portuguese", text).click();
      await holding(page, "English", pairs.find((pair) => pair.left === text)!.right).click();
    }
    const next = button(page, "Next round");
    const end = page.getByRole("heading", { name: "All joined" });
    await expect(next.or(end)).toBeVisible();
    if (await end.isVisible()) done = true;
    else await next.click();
  }
  await expect(page.getByText("The words you missed weren't saved for review.")).toBeVisible();
  offline = false;
  await button(page, "Save again").click();
  await expect(page.getByText("The words you missed weren't saved for review.")).toBeHidden();
  await expect.poll(() => saves.length).toBeGreaterThanOrEqual(2);
  for (const body of saves) expect(JSON.parse(body)).toEqual([{ game: "pairs", itemIds: [missed!.id] }]);
  await button(page, "Play again").click();
  await expect(page.getByText("Match the Portuguese from this mission to its meaning.")).toBeFocused();
});

test("word pairs sprint ends when the clock does", async ({ page }) => {
  await page.clock.install();
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  await page.getByLabel("Deck").selectOption(DECKS[0].id);
  await page.getByLabel("Pace").selectOption("sprint");
  await expect(page.getByRole("timer")).toBeVisible();
  const left = await tiles(page, "Portuguese").first().innerText();
  const pair = DECKS[0].pairs.find((entry) => entry.left === left)!;
  await holding(page, "Portuguese", pair.left).click();
  await holding(page, "English", pair.right).click();
  await expect(page.getByText("1 joined")).toBeVisible();
  await page.clock.runFor(61_000);
  await expect(page.getByRole("heading", { name: "Time's up" })).toBeVisible();
  await expect(page.getByText("1 pair in 60 seconds.")).toBeVisible();
});

test("dominoes: an endless line and a sentence", async ({ page }) => {
  await page.getByRole("button", { name: /^Dominoes/ }).click();
  const set = DOMINO_SETS.find((entry) => entry.id === "in_to_from")!;
  await page.getByLabel("Pattern").selectOption(set.id);
  const hand = tiles(page, "Your tiles");
  const question = page.locator("p", { hasText: "What can follow" });
  for (let step = 0; step < 8; step++) {
    await expect(page.getByText(`${step} of 8 joined.`)).toBeVisible();
    const open = await question.locator("strong").innerText();
    const { fit } = set.openings.find((end) => end.pt === open)!;
    const texts = await hand.evaluateAll((nodes) => nodes.map((node) => node.querySelector("span[lang]")!.textContent!));
    const fits = texts.map((text) => set.endings.find((end) => end.pt === text)!.fit === fit);
    if (step === 0) {
      await hand.nth(fits.indexOf(false)).click();
      await expect(page.getByText(`Not quite. ${set.clues[fit]}`)).toBeVisible();
    }
    await hand.nth(fits.indexOf(true)).click();
    await expectNoSidewaysScroll(page);
  }
  await expect(page.getByRole("heading", { name: "Line finished" })).toBeFocused();
  await expect(page.getByText("You got 94%.")).toBeVisible();
  await expect(page.getByRole("link", { name: "See the lesson for this pattern" })).toHaveAttribute("href", `/learn/lesson/${set.lesson}`);

  const chain = SENTENCE_CHAINS[0];
  await page.getByLabel("Pattern").selectOption(chain.id);
  await holding(page, "Your tiles", chain.extras[0].words).click();
  await expect(page.getByText(`Not quite. ${chain.extras[0].note} ${chain.links[0].clue}`)).toBeVisible();
  for (const link of chain.links) await holding(page, "Your tiles", link.words).click();
  await expect(page.getByText("You got 90%.")).toBeVisible();
  await expect(page.getByText("Vou ao café, mas passo pelo parque da cidade. Vens comigo?")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("fresh decks move on to new words, and a finished game is remembered", async ({ page }) => {
  await expect(page.getByLabel("Deck")).toHaveValue("fresh_words");
  await expect(page.getByText("You're on A1 words and sentences")).toBeVisible();
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  const entries = BANK.flatMap((pack) => pack.entries);
  const words = () => tiles(page, "Portuguese").evaluateAll((nodes) => nodes.map((node) => node.querySelector("span[lang]")!.textContent!));

  /** Clears the board, and returns the words that were on it. */
  async function clear(rightSide: string) {
    const seen: string[] = [];
    for (let done = false; !done;) {
      for (const text of await words()) {
        seen.push(text);
        await holding(page, "Portuguese", text).click();
        await holding(page, rightSide, entries.find((entry) => entry.left === text)!.right).click();
      }
      const next = button(page, "Next round");
      const end = page.getByRole("heading", { name: "All joined" });
      await expect(next.or(end)).toBeVisible();
      if (await end.isVisible()) done = true;
      else await next.click();
    }
    return seen;
  }
  const saved = page.waitForResponse((response) => response.request().method() === "POST" && (response.request().postData() ?? "").includes("bank:"));
  const first = await clear("English");
  expect((await saved).ok()).toBe(true);
  expect(first).toHaveLength(8);
  await button(page, "Play again").click();
  expect((await words()).filter((word) => first.includes(word))).toEqual([]);

  // After a reload the words just learned wait behind the ones not met yet
  await page.reload();
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  expect((await words()).filter((word) => first.includes(word))).toEqual([]);

  await page.getByLabel("Deck").selectOption("fresh_sentences");
  await expectNoSidewaysScroll(page);
  await clear("The other half");
  await expectNoSidewaysScroll(page);
});

test("both cards of a pair show one picture, and only English tiles have one in word pairs", async ({ page }) => {
  await expect(page.getByLabel("Cards show")).toHaveValue("pictures");
  const cards = page.getByRole("region", { name: "Memory" }).getByRole("listitem").getByRole("button");
  const entries = BANK.flatMap((pack) => pack.entries);
  const seen = new Map<string, { lang: string; picture: string }[]>();
  for (let i = 0; i < 12; i++) {
    if (await cards.nth(i).getAttribute("aria-disabled")) continue;
    await cards.nth(i).click();
    if (await cards.nth(i).getAttribute("aria-disabled")) continue; // matched by luck
    const word = cards.nth(i).locator("strong");
    const text = await word.innerText();
    const { id } = entries.find((entry) => entry.left === text || entry.right === text)!;
    seen.set(id, [...(seen.get(id) ?? []), { lang: (await word.getAttribute("lang"))!, picture: await word.locator("xpath=preceding-sibling::*").evaluate((node) => node.innerHTML) }]);
  }
  const both = [...seen.values()].filter((sides) => sides.length === 2);
  expect(both.length).toBeGreaterThan(0);
  for (const [one, two] of both) {
    expect(new Set([one.lang, two.lang])).toEqual(new Set(["pt-PT", "en"]));
    expect(one.picture).toBe(two.picture);
  }
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  const drawings = (side: string) => tiles(page, side).evaluateAll((nodes) => nodes.map((node) => node.querySelectorAll(".inscription > :is(svg:not(.absolute), .watercolor, img)").length));
  expect((await drawings("English")).every((n) => n === 1)).toBe(true);
  expect((await drawings("Portuguese")).every((n) => n === 0)).toBe(true);
});

test("long words stay inside their cards and tiles on small screens", async ({ page }) => {
  const spills = () => page.getByRole("region", { name: /^(Memory|Word pairs)$/ }).getByRole("listitem").getByRole("button").evaluateAll((nodes) => nodes
    .filter((node) => {
      const box = node.getBoundingClientRect();
      return [...node.querySelectorAll("strong, span, svg, img:not(.watercolor > img)")].some((part) => {
        const inner = part.getBoundingClientRect();
        return !part.classList.contains("sr-only") && (inner.top < box.top || inner.bottom > box.bottom || inner.left < box.left || inner.right > box.right);
      });
    }).map((node) => node.textContent));
  for (const width of [360, 640]) {
    await page.setViewportSize({ width, height: 800 });
    for (const deck of [DECKS[0].id, "familiar_endings", "fresh_sentences"]) {
      await page.getByRole("button", { name: /^Memory/ }).click();
      await page.getByLabel("Deck").selectOption(deck);
      await page.getByLabel("Pairs", { exact: true }).selectOption("8");
      for (let i = 0; i < 16; i += 2) {
        for (const card of [i, i + 1]) await page.getByRole("region", { name: "Memory" }).getByRole("listitem").getByRole("button").nth(card).click();
        expect(await spills(), `memory ${deck} at ${width}`).toEqual([]);
        if (await page.getByRole("heading", { name: "All matched" }).isVisible()) break;
      }
      await page.getByRole("button", { name: /^Word pairs/ }).click();
      expect(await spills(), `pairs ${deck} at ${width}`).toEqual([]);
      await expectNoSidewaysScroll(page);
    }
  }
});

test("illustrated deck shows watercolor artwork on cards and English ceramic tiles only", async ({ page }) => {
  await page.getByLabel("Deck").selectOption("illustrated");
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  const imgs = (side: string) => tiles(page, side).evaluateAll((nodes) => nodes.map((node) => {
    const img = node.querySelector("img");
    return img ? { src: img.getAttribute("src"), ok: img.complete && img.naturalWidth > 0 } : null;
  }));
  const english = await imgs("English");
  const portuguese = await imgs("Portuguese");
  expect(english.every((entry) => entry && entry.src?.startsWith("/images/tiles/") && entry.ok)).toBe(true);
  expect(portuguese.every((entry) => entry === null)).toBe(true);
  await expectNoSidewaysScroll(page);

  await page.getByRole("button", { name: /^Memory/ }).click();
  await page.getByRole("button", { name: "Card 1, face down" }).click();
  const cardImg = page.getByRole("region", { name: "Memory" }).locator("img").first();
  await expect(cardImg).toBeVisible();
  await expect.poll(() => cardImg.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expectNoSidewaysScroll(page);

  await page.getByRole("button", { name: /^Dominoes/ }).click();
  await page.getByLabel("Pattern").selectOption("everyday_nouns");
  await expect(page.getByText("0 of 8 joined.")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("personal phrases persist and populate the three game formats", async ({ page }) => {
  await page.getByText(/Add words or phrases/).click();
  await page.getByRole("textbox", { name: "Portuguese" }).fill("Bom dia");
  await page.getByRole("textbox", { name: "English" }).fill("Good morning");
  await page.getByRole("button", { name: "Add to games" }).click();
  await expect(page.getByLabel("Deck", { exact: true })).toHaveValue("personal");
  await page.getByRole("button", { name: /^Word pairs/ }).click();
  await expect(tiles(page, "Portuguese").filter({ hasText: "Bom dia" })).toHaveCount(1);
  await expect(tiles(page, "English").filter({ hasText: "Good morning" })).toHaveCount(1);
  await page.getByRole("button", { name: /^Dominoes/ }).click();
  await expect(page.getByRole("region", { name: "Translation dominoes" })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/My collection \(1\)/)).toBeVisible();
});

test("fresh dominoes show the picture and full translation for each bank item", async ({ page }) => {
  await page.getByRole("button", { name: /^Dominoes/ }).click();
  const board = page.getByRole("region", { name: "Translation dominoes" });
  for (const kind of ["words", "sentences"] as const) {
    await page.getByLabel("Pattern").selectOption("fresh_" + kind);
    const entries = BANK.filter(pack => pack.kind === kind).flatMap(pack => pack.entries);
    for (let step = 0; step < 8; step++) {
      const english = await board.locator(".translation-piece").first().locator("span").first().innerText();
      const entry = entries.find(item => item.en === english)!;
      const image = board.locator("[data-picture]").first();
      await expect(image).toHaveAttribute("data-picture", entry.icon!);
      await expect(image.locator("svg, img").first()).toBeVisible();
      await expect.poll(() => image.evaluate(node => {
        const img = node.querySelector("img");
        return !img || (img.complete && img.naturalWidth > 0);
      })).toBe(true);
      await expectNoSidewaysScroll(page);
      await board.getByRole("button", { name: entry.spoken, exact: true }).click();
      await expect(board.getByRole("status")).toContainText((step+1) + " of 8 joined");
    }
  }
});
