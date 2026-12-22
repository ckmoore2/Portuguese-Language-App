import { expect, type Page } from "@playwright/test";
import { MISSIONS } from "@/lib/content/missions";
import type { MissionItem } from "@/lib/game/types";

declare global {
  interface Window {
    __spoken: string[];
  }
}

const ITEMS = Object.values(MISSIONS).flatMap((mission) => mission.items);

/** Replaces the device's speech engine with one voice, and records what it was asked to say. */
export async function useVoice(page: Page, lang: "pt-PT" | "pt-BR") {
  await page.addInitScript((voiceLang) => {
    window.__spoken = [];
    class Utterance {
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: voiceLang, name: "Test voice" }],
        speak: (utterance: Utterance) => window.__spoken.push(utterance.text),
        cancel: () => undefined,
        addEventListener: () => undefined,
      },
    });
  }, lang);
}

export const spoken = (page: Page) => page.evaluate(() => window.__spoken);
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Fails when something is wider than the screen. */
export async function expectNoSidewaysScroll(page: Page) {
  const { content, screen } = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth }));
  expect(content, `page is wider than the screen at ${page.url()}`).toBeLessThanOrEqual(screen);
}

/** Erases the test learner if there is one, then goes through setup. */
export async function setUp(page: Page, { region = "Porto and the North", level = "I'm brand new" } = {}) {
  await page.goto("/notes");
  if (new URL(page.url()).pathname === "/notes") {
    await page.getByText("Erase all my learning data").click();
    await button(page, "Erase everything").click();
  }
  await page.waitForURL("**/onboarding");
  await expect(button(page, "Save my plan")).toBeDisabled();
  await page.getByText(region).click();
  await page.getByLabel("Order food and feel at ease in cafés").check();
  await page.getByText(level).click();
  await expectNoSidewaysScroll(page);
  await button(page, "Save my plan").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Rumo a /);
}

/** Records half a second from the fake microphone. */
export async function record(page: Page) {
  await button(page, "Record").click();
  await expect(button(page, "Stop recording")).toBeVisible();
  await page.waitForTimeout(500);
  await button(page, "Stop recording").click();
}

/** With no scoring service the learner rates themselves. */
export async function recordAndSelfCheck(page: Page) {
  await record(page);
  await expect(page.locator("audio")).toBeVisible();
  await button(page, "Done comparing").click();
}

const optionFor = (page: Page, text: string) =>
  page.locator("button[aria-pressed]").filter({ has: page.getByText(text, { exact: true }) });

/** Answers the round on screen correctly, working only from what a learner could see or hear. */
export async function answerRound(page: Page) {
  const instruction = page.getByText(/^(Find the picture|Listen, then|Read this, then|Say the highlighted|Say this in)/);
  const kind = await instruction.innerText();
  if (kind.startsWith("Say ")) {
    await recordAndSelfCheck(page);
    return;
  }
  const listening = kind.startsWith("Listen");
  if (listening) await expect.poll(async () => (await spoken(page)).length).toBeGreaterThan(0);
  const prompt = listening ? (await spoken(page)).at(-1)! : await page.locator('p[lang="pt-PT"]').first().innerText();
  const wanted = (item: MissionItem) =>
    kind.includes("everything") ? new RegExp(`(?<!\\p{L})${item.phrase}(?!\\p{L})`, "u").test(prompt) : item.phrase === prompt;
  for (const item of ITEMS.filter(wanted)) {
    const option = optionFor(page, listening ? item.label : item.en);
    if (await option.count()) await option.click();
  }
  if (kind.includes("everything")) await page.getByRole("button", { name: /^Check \d/ }).click();
}

/** Plays all nine rounds with no mistakes, checking the layout as it goes. */
export async function playMission(page: Page, title: string) {
  for (let round = 1; round <= 9; round++) {
    await expect(page.getByText(`${round} of 9`)).toBeInViewport();
    await page.evaluate(() => (window.__spoken = window.__spoken.slice(-1)));
    await answerRound(page);
    await expectNoSidewaysScroll(page);
    await expect(button(page, "Next")).toBeInViewport();
    await button(page, "Next").click();
  }
  await expect(page.getByRole("heading", { name: `${title} complete` })).toBeVisible();
  await expect(page.getByText("You got 100% on graded rounds.")).toBeVisible();
}
