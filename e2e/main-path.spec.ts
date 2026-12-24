import { expect, test } from "@playwright/test";
import { ADVANCED } from "@/lib/content/advanced";
import { UNITS } from "@/lib/content/curriculum";
import { findLesson } from "@/lib/content/lessons";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import { MISSIONS } from "@/lib/content/missions";
import { answerPractice, button, expectNoSidewaysScroll, playMission, recordAndSelfCheck, setUp, spoken, typeRecall, useVoice } from "./helpers";

let crashes: string[] = [];
test.beforeEach(async ({ page }) => {
  crashes = [];
  page.on("pageerror", (error) => crashes.push(error.message));
  await useVoice(page, "pt-PT");
});
test.afterEach(() => expect(crashes).toEqual([]));

for (const { level, opener, unit, games } of [
  { level: "I'm brand new", opener: "lesson", unit: UNITS[0], games: ["Sound & Cognates", "Cascading Café"] },
  { level: "I can handle simple errands", opener: "story", unit: UNITS.find((unit) => unit.level === "A2")!, games: ["Finding Your Way", "Cascading Café"] },
] as const) {
  test(`a full session with a break, second half opening with a ${opener}`, async ({ page }) => {
    await page.clock.install();
    await setUp(page, { level });
    await page.getByRole("link", { name: "Start today's session" }).click();

    // Lesson, with a recording
    await expect(page.getByRole("heading", { name: "Listen and repeat" })).toBeVisible();
    await recordAndSelfCheck(page);
    await expect(button(page, "Repeat the next line")).toBeVisible();
    await expectNoSidewaysScroll(page);
    await answerPractice(page, findLesson(unit.lessons[0])!);

    // Game, then a fact
    await playMission(page, games[0]);
    await button(page, "Next: Life in Portugal").click();
    await expect(page.getByText(/^Sources?, read/)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await button(page, "Continue").click();

    // Break: it can be skipped, and it runs out on its own
    await expect(page.getByRole("heading", { name: "Take a break" })).toBeVisible();
    await expect(button(page, "I'm ready now")).toBeEnabled();
    await page.clock.fastForward("03:01");
    await expect(page.getByRole("timer")).toHaveText("0:00");
    await button(page, "Start the next part").click();

    if (opener === "story") {
      const story = findStory(unit.story)!;
      const [word, meaning] = Object.entries(story.glosses)[0];
      await expect(page.getByRole("heading", { name: story.title })).toBeVisible();
      await button(page, word).first().click();
      await expect(page.getByText(`${word}: ${meaning}`)).toBeVisible();
      await button(page, "Show English").click();
      await expect(page.getByText(story.lines[0].en)).toBeVisible();
      await expect(button(page, "Continue")).toBeDisabled();
      await button(page, story.question.options[story.question.answer]).click();
      await expectNoSidewaysScroll(page);
      await button(page, "Continue").click();
    } else {
      await expect(page.getByRole("heading", { name: "Listen and repeat" })).toBeVisible();
      await button(page, "I can't speak right now").click();
      await answerPractice(page, findLesson(unit.lessons[1])!);
    }

    await playMission(page, games[1]);
    await button(page, "Next: Exit check").click();
    await typeRecall(page, "Exit check");
    await button(page, "Continue").click();
    await expect(page.getByRole("heading", { name: "That's enough for today" })).toBeVisible();
    // Speech has no scoring service here, so it must read as unmeasured, not as a pass
    await expect(page.getByText("You met the session standard in everything that was measured.")).toBeVisible();
    await expect(page.getByText("Not measured this time")).toHaveCount(1);
    await page.getByRole("link", { name: "Back to today" }).click();
    await expect(page.getByText("Played once, best 100%")).toHaveCount(2);
  });
}

test("lessons lists every unit, and a lesson, story and message can be done from it", async ({ page }) => {
  const [unit] = UNITS;
  await setUp(page);
  await page.getByRole("link", { name: "Lessons" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Lessons" })).toBeVisible();
  for (const { title } of UNITS) await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.getByText("You're here")).toHaveCount(1);
  await expectNoSidewaysScroll(page);

  // A lesson with one wrong answer first: the clue shows, and a second try still meets the standard
  const lesson = findLesson(unit.lessons[0])!;
  await page.getByRole("link", { name: lesson.title }).click();
  await answerPractice(page, lesson, { missFirst: true });
  await expect(page.locator(`#${unit.id}`)).toContainText(`${lesson.title}, met`);

  // A story
  const story = findStory(unit.story)!;
  await page.getByRole("link", { name: story.titleEn }).click();
  await button(page, story.question.options[story.question.answer]).click();
  await button(page, "Continue").click();
  await expect(page.locator(`#${unit.id}`)).toContainText(`${story.titleEn}, read`);

  // A message: clues first, then the example
  const task = findWriting(unit.writing)!;
  await page.getByRole("link", { name: task.title }).click();
  const message = page.getByLabel("Your message in Portuguese");
  await message.fill("Olá!");
  await button(page, "Check my message").click();
  await expect(page.getByText(task.points[1].hint)).toBeVisible();
  await expect(button(page, "Show an example")).toHaveCount(0);
  await message.fill(task.model.map((line) => line.pt).join(" "));
  await button(page, "Check again").click();
  await expect(page.getByText("Every part is there.")).toBeVisible();
  await button(page, "Show an example").click();
  await expect(page.getByText(task.model[0].en)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await button(page, "Continue").click();
  await expect(page.locator(`#${unit.id}`)).toContainText(`${task.title}, done`);
});

test("the pattern unit turns optional once the café unit is finished", async ({ page }) => {
  const [patterns, cafe, next] = UNITS;
  await setUp(page);
  await page.goto("/learn");
  await expect(page.locator(`#${patterns.id}`)).toContainText("You're here");
  for (const id of cafe.lessons) {
    const lesson = findLesson(id)!;
    await page.getByRole("link", { name: lesson.title }).click();
    await answerPractice(page, lesson);
    await expect(page.locator(`#${cafe.id}`)).toContainText(`${lesson.title}, met`);
  }
  await page.goto(`/missions/${cafe.mission}`);
  await playMission(page, MISSIONS[cafe.mission].title);
  await page.goto("/learn");
  await expect(page.locator(`#${patterns.id}`)).toContainText("Optional, open if you want it");
  await expect(page.locator(`#${cafe.id}`)).toContainText("Meets the standard");
  await expect(page.locator(`#${next.id}`)).toContainText("You're here");
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: findLesson(patterns.lessons[0])!.title }).click();
  await expect(button(page, "Practice this pattern")).toBeVisible();
});

for (const { title } of Object.values(MISSIONS)) {
  test(`${title} can be played from the Today page`, async ({ page }) => {
    await setUp(page, { region: "Setúbal and Costa Azul" });
    await page.getByRole("link", { name: title }).click();
    await playMission(page, title);
    await button(page, "Back to today").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Rumo a /);
    await expect(page.getByText("Played once, best 100%")).toHaveCount(1);
  });
}

test("progress shows levels, legal requirements and what is unmeasured", async ({ page }) => {
  await setUp(page);
  await page.goto("/missions/market_day");
  await playMission(page, "Market Day");
  await expect(page.getByText("You met the mission standard in everything that was measured.")).toBeVisible();
  await page.getByRole("link", { name: "Your progress" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
  await expect(page.getByText("Needs more rounds")).toHaveCount(2);
  await expect(page.getByText("Not measured yet")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Permanent or EU long-term residence" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Free ways to learn" })).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("a listening round says its prompt once", async ({ page }) => {
  await setUp(page);
  await page.goto("/missions/cascading_cafe");
  for (let round = 1; round <= 2; round++) {
    for (const option of await page.locator("button[aria-pressed]").all()) {
      if (await option.isEnabled()) await option.click();
    }
    await button(page, "Next").click();
  }
  await expect(page.getByText("Listen, then pick the item you heard.")).toBeVisible();
  await expect.poll(async () => (await spoken(page)).length).toBe(1);
  await page.waitForTimeout(500); // long enough for a duplicate to show up
  expect(await spoken(page)).toHaveLength(1);
});

test("starting point opens a workshop and saves its result", async ({ page }) => {
  await setUp(page);
  await page.goto("/learn");
  await page.getByText("Find a starting point", { exact: true }).click();
  for (const choice of ["um", "fui", "I’m unsure"]) await button(page, choice).click();
  await page.getByRole("link", { name: "B1 · Future plans" }).click();
  const lesson = findLesson("future_when")!;
  await answerPractice(page, lesson);
  const card = page.locator("#future_when");
  await expect(card).toContainText(lesson.title + ", met");
  const { story, writing } = ADVANCED[0];
  await card.getByRole("link", { name: story.titleEn }).click();
  await button(page, story.question.options[story.question.answer]).click();
  await button(page, "Continue").click();
  await expect(card).toContainText("2 of 3 tracked goals");
  await card.getByRole("link", { name: writing.title }).click();
  await page.getByLabel("Your message in Portuguese").fill(writing.model[0].pt);
  await button(page, "Check my message").click();
  await button(page, "Continue").click();
  await expect(card).toContainText("3 of 3 tracked goals");
  await expectNoSidewaysScroll(page);
});

test("Loom audio, shadowing, three retellings and scored check", async ({ page }) => {
  await setUp(page);
  await page.goto("/learn/lesson/loom");
  await expect(page.getByText("na pasta", { exact: true })).not.toBeVisible();
  await button(page, "Play listening card").click();
  await expect.poll(() => spoken(page)).toContain("na pasta");
  for (let i = 0; i < 7; i++) {
    await button(page, "Reveal words").click();
    await button(page, i ? "I remembered" : "Review tomorrow").click();
  }
  await button(page, "Save and listen").click();
  await button(page, "Hear the full passage").click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toContain("fala comigo");
  await button(page, "Make three sentences").click();
  for (let i = 1; i <= 3; i++) await page.getByLabel(`Sentence ${i} ready`).check();
  await page.clock.install();
  await button(page, "Practice from memory").click();
  for (const seconds of [60, 45, 30]) {
    await expect(page.getByRole("timer")).toHaveText(`${seconds} s`);
    await button(page, "Start timer").click();
    await page.clock.fastForward(seconds * 1000 + 500);
    await expect(page.getByRole("timer")).toHaveText("0 s");
    if (seconds !== 30) await button(page, "Next round").click();
  }
  await button(page, "Start final check").click();
  await answerPractice(page, findLesson("loom")!, { alreadyStarted: true });
  await expect(page.locator("#loom")).toContainText("Best check");
  await expectNoSidewaysScroll(page);
});
