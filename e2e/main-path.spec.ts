import { expect, test } from "@playwright/test";
import { STORIES } from "@/lib/content/stories";
import { MISSIONS } from "@/lib/content/missions";
import { button, expectNoSidewaysScroll, playMission, recordAndSelfCheck, setUp, spoken, useVoice } from "./helpers";

let crashes: string[] = [];
test.beforeEach(async ({ page }) => {
  crashes = [];
  page.on("pageerror", (error) => crashes.push(error.message));
  await useVoice(page, "pt-PT");
});
test.afterEach(() => expect(crashes).toEqual([]));

for (const { level, opener } of [
  { level: "I'm brand new", opener: "lesson" },
  { level: "I can handle simple errands", opener: "story" },
] as const) {
  test(`a full session with a break, second half opening with a ${opener}`, async ({ page }) => {
    await page.clock.install();
    await setUp(page, { level });
    await page.getByRole("link", { name: "Start today's session" }).click();

    // Lesson, with a recording
    await expect(page.getByRole("heading", { name: "Shadow it" })).toBeVisible();
    await recordAndSelfCheck(page);
    await expect(page.getByText("Good. Listen for this pattern as you go.")).toBeVisible();
    await expectNoSidewaysScroll(page);
    await button(page, "Continue").click();

    // Game, then a fact
    await playMission(page, "Cascading Café");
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
      const story = STORIES[0];
      await expect(page.getByRole("heading", { name: story.title })).toBeVisible();
      await button(page, "esquina").click();
      await expect(page.getByText("esquina: corner")).toBeVisible();
      await button(page, "Show English").click();
      await expect(page.getByText(story.lines[0].en)).toBeVisible();
      await expect(button(page, "Continue")).toBeDisabled();
      await button(page, story.question.options[story.question.answer]).click();
      await expectNoSidewaysScroll(page);
    } else {
      await expect(page.getByRole("heading", { name: "Shadow it" })).toBeVisible();
      await button(page, "I can't speak right now").click();
    }
    await button(page, "Continue").click();

    await playMission(page, "Next Stop");
    await button(page, "Next: Life in Portugal").click();
    await button(page, "Continue").click();
    await expect(page.getByRole("heading", { name: "That's enough for today" })).toBeVisible();
    await page.getByRole("link", { name: "Back to today" }).click();
    await expect(page.getByText("Played once, best 100%")).toHaveCount(2);
  });
}

test("all four missions can be played from the Today page", async ({ page }) => {
  await setUp(page, { region: "Setúbal and Costa Azul" });
  for (const { title } of Object.values(MISSIONS)) {
    await page.getByRole("link", { name: title }).click();
    await playMission(page, title);
    await button(page, "Back to today").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Rumo a /);
  }
  await expect(page.getByText("Played once, best 100%")).toHaveCount(4);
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
