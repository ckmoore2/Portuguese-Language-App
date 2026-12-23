import { expect, type Page } from "@playwright/test";
import type { Lesson } from "@/lib/content/lessons";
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
      onend?: () => void;
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: voiceLang, name: "Test voice" }],
        speak: (utterance: Utterance) => { window.__spoken.push(utterance.text); setTimeout(() => utterance.onend?.(), 400); },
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
  const instruction = page.locator("p").filter({ hasText: /^(Find the picture|Listen, then|Read this, then|Say the highlighted|Say this in)/ });
  const kind = await instruction.innerText();
  if (kind.startsWith("Say ")) {
    // Hearing the phrase first is offered only when its words are already on screen
    await expect(button(page, "Listen, then repeat")).toHaveCount(kind.startsWith("Say the highlighted") ? 1 : 0);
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

/** Types each word from memory. The first one needs the hint; the rest are right, without accents. */
export async function typeRecall(page: Page, title: "Quick recall" | "Exit check") {
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  const total = Number((await page.getByText(/\d+ of \d+\.$/).innerText()).match(/of (\d+)\.$/)![1]);
  for (let n = 1; n <= total; n++) {
    await expect(page.getByText(new RegExp(`${n} of ${total}\\.$`))).toBeVisible();
    const english = await page.locator("p.font-board").innerText();
    const field = page.getByLabel("In Portuguese");
    if (n === 1) {
      await field.fill("xyz");
      await page.keyboard.press("Enter");
      await expect(page.getByText(/^Not quite\. It starts like this:/)).toBeVisible();
    }
    const { phrase } = ITEMS.find((item) => item.en === english)!;
    await field.fill(phrase.normalize("NFD").replace(/\p{M}/gu, ""));
    await page.keyboard.press("Enter");
    await expect(page.getByText(n === 1 ? "Right, with a hint. You'll see it again tomorrow." : "That's right.", { exact: true })).toBeVisible();
    await expect(page.locator("li [lang='pt-PT']")).toBeVisible();
    await expectNoSidewaysScroll(page);
    await button(page, "Next").click();
  }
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

/** From the end of a lesson: does its practice correctly, or with one miss at the start. */
export async function answerPractice(page: Page, lesson: Lesson, { missFirst = false, alreadyStarted = false } = {}) {
  if (!alreadyStarted) await button(page, "Practice this pattern").click();
  for (const [index, exercise] of lesson.practice.entries()) {
    await expect(page.getByText(new RegExp(`${index + 1} of ${lesson.practice.length}\\.$`))).toBeVisible();
    if (exercise.kind === "choose") {
      if (missFirst && index === 0) {
        await button(page, exercise.wrong[0]).click();
        await expect(page.getByText(`Not quite. ${exercise.rule}`)).toBeVisible();
      }
      await button(page, exercise.answer).click();
    } else if (exercise.kind === "build") {
      const words = exercise.pt.replace(/[.,!?]/g, "").split(" ");
      const bank = page.getByRole("group", { name: "Words to use" });
      for (const [i, word] of words.entries()) await bank.getByRole("button", { name: i === 0 ? word.toLowerCase() : word, exact: true, disabled: false }).first().click();
      await button(page, "Check").click();
    } else {
      await page.getByLabel("In Portuguese").fill(exercise.pt.normalize("NFD").replace(/\p{M}/gu, ""));
      await page.keyboard.press("Enter");
    }
    await expect(page.getByText(missFirst && index === 0 ? "Right on the second try." : "That's right.", { exact: true })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await button(page, "Next").click();
  }
  await expect(page.getByText("That meets the standard for this pattern.")).toBeVisible();
  await button(page, "Continue").click();
}
