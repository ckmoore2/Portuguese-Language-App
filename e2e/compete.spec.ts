import { expect, test, type Page } from "@playwright/test";
import { TRIVIA } from "@/lib/content/trivia";
import { button, expectNoSidewaysScroll, setUp, useVoice } from "./helpers";

let crashes: string[] = [];
test.beforeEach(async ({ page }) => {
  crashes = [];
  page.on("pageerror", (error) => crashes.push(error.message));
  await useVoice(page, "pt-PT");
  await setUp(page);
});
test.afterEach(() => expect(crashes).toEqual([]));

async function join(page: Page) {
  await page.getByRole("link", { name: "Play a quick game" }).click();
  await expect(page.getByRole("radio", { name: /^\S+ \S+ \d+$/ })).toHaveCount(4);
  await expectNoSidewaysScroll(page);
  await button(page, "Join the games").click();
  await expect(page.getByRole("heading", { name: "Start a match" })).toBeVisible();
}

async function playAlone(page: Page, game: string) {
  await page.goto("/compete");
  await page.getByRole("radio", { name: new RegExp(`^${game}`) }).check();
  await page.getByLabel("Players").selectOption("1");
  await expectNoSidewaysScroll(page);
  await button(page, "Play").click();
  await page.waitForURL("**/compete/match/*");
  await expect(page.getByRole("heading", { level: 1, name: game })).toBeVisible();
  await button(page, "Start").click();
}
const choices = (page: Page) => page.locator("section button.min-h-14");
const finished = (page: Page, timeout = 10_000) => expect(page.getByRole("heading", { name: "Finished", exact: true })).toBeVisible({ timeout });

test("joins, plays trivia, and sees it on a leaderboard and in badges", async ({ page }) => {
  await join(page);
  await expect(page.getByText("so nobody can join your matches")).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Say It Clearly/ })).toBeDisabled(); // no speech service in tests
  await playAlone(page, "Life in Portugal");
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByText(`${n} of 10`, { exact: true })).toBeVisible();
    const text = await page.getByRole("region", { name: "Life in Portugal" }).innerText();
    const { answer } = TRIVIA.find((entry) => text.includes(entry.question))!;
    await expectNoSidewaysScroll(page);
    await button(page, answer).click();
  }
  await finished(page);
  await page.goto("/compete/boards?board=trivia");
  await expect(page.locator("ol li", { hasText: "(you)" })).toContainText("points");
  await expectNoSidewaysScroll(page);
  await page.goto("/compete/badges");
  await expect(page.locator("li", { has: page.getByRole("heading", { name: "Game on" }) })).toContainText("Earned");
  await expect(page.locator("li", { has: page.getByRole("heading", { name: "First win" }) })).toContainText("0 of 1");
  await expectNoSidewaysScroll(page);
});

test("a sprint counts down and ends by itself", async ({ page }) => {
  test.setTimeout(120_000);
  await join(page);
  await playAlone(page, "Sprint");
  await expect(page.getByRole("timer")).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await choices(page).first().click();
    await expect(page.getByText(/^(Right\.|Not this time\.)/)).toBeVisible();
  }
  await finished(page, 70_000);
});

test("board, card and word games work to the end", async ({ page }) => {
  test.setTimeout(120_000);
  await join(page);

  await playAlone(page, "Tram Line");
  for (let n = 1; n <= 8; n++) {
    await expect(page.getByText(`${n} of 8`, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^1 stop/ }).click();
    await choices(page).first().click();
  }
  await finished(page);

  await playAlone(page, "Pairs");
  await button(page, "Card 1, face down").click();
  await expect(button(page, "Card 1, face down")).toHaveCount(0);
  await button(page, "Card 2, face down").click();
  await expect(page.getByRole("button", { name: /face down$/ })).toHaveCount(10);
  await expectNoSidewaysScroll(page);

  await playAlone(page, "Word Pairs");
  await page.getByRole("group", { name: "Portuguese phrases" }).getByRole("button").first().click();
  await page.getByRole("group", { name: "English meanings" }).getByRole("button").first().click();
  await expect(page.getByText(/^(Right\.|Not this time\.)/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  await playAlone(page, "Dominoes");
  await expect(page.getByRole("group", { name: "Domino tiles" }).getByRole("button")).toHaveCount(6);
  await page.getByRole("group", { name: "Domino tiles" }).getByRole("button").first().click();
  await expect(page.getByText(/^(Right\.|Not this time\.)/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  await playAlone(page, "Hangman");
  for (const letter of "aeiosrtnmdlcpugbqhfvzjxkwy") {
    const done = page.getByRole("heading", { name: "Finished", exact: true });
    const used = page.locator("button[aria-disabled=true]", { hasText: new RegExp(`^${letter}$`) });
    await button(page, letter).click();
    await expect(done.or(used)).toBeVisible();
    if (await done.isVisible()) break;
    await expect(used).toBeFocused(); // keyboard players keep their place
  }
  await finished(page);

  await playAlone(page, "Five Letters or So");
  const length = Number((await page.getByText(/^\d letters\./).innerText())[0]);
  for (let n = 1; n <= 6; n++) {
    await page.getByLabel(`Guess ${n} of 6`).fill("bfghjk"[n - 1].repeat(length));
    await button(page, "Guess").click();
  }
  await finished(page);
  await expectNoSidewaysScroll(page);
});

test("doesn't start ranked listening games on a device that can't read Portuguese aloud", async ({ page }) => {
  await join(page);
  const ranked = page.getByLabel(/^Ranked/);
  await expect(ranked).toBeEnabled();
  await useVoice(page, "pt-BR");
  await page.reload();
  await expect(ranked).toBeDisabled();
  await expect(page.getByText("This device has no voice from Portugal, so ranked play here needs English to Portuguese")).toBeVisible();
  await page.getByLabel("Language", { exact: true }).selectOption("to_portuguese");
  await expect(ranked).toBeEnabled();
  await expectNoSidewaysScroll(page);

  // On your own, a listening question shows its words instead.
  await page.getByLabel("Language", { exact: true }).selectOption("to_english");
  await page.getByLabel("Level", { exact: true }).selectOption("sharp");
  await page.getByLabel("Players").selectOption("1");
  await button(page, "Play").click();
  await page.waitForURL("**/compete/match/*");
  await expect(page.getByText(/^Finish by \w+, \w+ \d+/)).toBeVisible();
  await button(page, "Start").click();
  await expect(page.getByText("Read it instead:")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("invites a friend, starts a pod, sets a coin goal, then leaves", async ({ page }) => {
  await page.goto("/compete/pod");
  await expect(page.getByRole("link", { name: "Join the games first" })).toBeVisible();
  await page.goto("/");
  await join(page);

  await expect(page.getByLabel(/^Ranked/)).toBeVisible();
  await page.getByLabel(/^Only friends I invite/).check();
  await expect(page.getByLabel(/^Ranked/)).toHaveCount(0);
  await button(page, "Create the match").click();
  await expect(page.getByText(/^Send your friends this code: [A-Z2-9]{8}/)).toBeVisible();
  await expect(page.getByText(/^One place is still open/)).toBeVisible();

  await page.goto("/compete/pod");
  await button(page, "Start a pod").click();
  await expect(page.getByText("The streak starts once a second person joins.")).toBeVisible();
  await expect(page.getByText("Check-ins need a speech service")).toBeVisible();
  await expect(page.getByText("The relay needs an AI key")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.goto("/compete/goals");
  await button(page, "Start tomorrow").click();
  await expect(page.getByRole("heading", { name: "Your 7-day goal" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  for (const board of ["effort", "league", "rating", "sprint"]) {
    await page.goto(`/compete/boards?board=${board}`);
    await expect(page.getByRole("heading", { level: 1, name: "Leaderboards" })).toBeVisible();
    await expectNoSidewaysScroll(page);
  }

  await page.goto("/compete");
  await page.getByText("Leave the games").click();
  await button(page, "Leave and delete my results").click();
  await expect(button(page, "Join the games")).toBeVisible();
});
