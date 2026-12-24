import { LESSONS } from "@/lib/content/lessons";
import { expect, test, type Page } from "@playwright/test";
import { answerPractice, answerRound, button, expectNoSidewaysScroll, record, setUp, spoken, useVoice } from "./helpers";

/** Plays up to the given round of the ticket mission. */
async function openRound(page: Page, target: number) {
  await page.goto("/missions/transit_ticket");
  for (let round = 1; round < target; round++) {
    await expect(page.getByText(`${round} of 9`)).toBeVisible();
    await page.evaluate(() => (window.__spoken = window.__spoken.slice(-1)));
    if (await button(page, "I can't speak right now").count()) await button(page, "I can't speak right now").click();
    else await answerRound(page);
    await button(page, "Next").click();
  }
  await expect(page.getByText(`${target} of 9`)).toBeVisible();
}

test("a scored recording keeps its feedback on screen", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await setUp(page);
  await page.route("**/api/audio/transcribe", (route) =>
    route.fulfill({ json: { assessment: { basis: "pronunciation", score: 88, transcript: "um recibo", words: [{ word: "um", ok: true }, { word: "recibo", ok: false }] } } }),
  );
  await openRound(page, 5);
  await record(page);
  await expect(page.getByText("Clear and understood.")).toBeVisible();
  await expect(page.getByText("88 of 100")).toBeVisible();
  await expect(page.getByText("(needs work)")).toBeAttached();
  await expect(button(page, "Record again")).toHaveCount(0);
});

test("a free answer is sent without the expected words", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await setUp(page);
  await openRound(page, 9);
  let body = "";
  await page.route("**/api/audio/transcribe", (route) => {
    body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    return route.fulfill({ json: { transcript: "bom dia" } });
  });
  await record(page);
  await expect(page.getByText(/^Not heard:/)).toBeVisible();
  expect(body).toContain('name="audio"');
  expect(body).not.toContain('name="reference"');
});

test("two misses show the answer, in view", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await setUp(page);
  await openRound(page, 7);
  await page.locator("button[aria-pressed]").first().click();
  await button(page, "Check 1 selected").click();
  await expect(page.getByText("Not quite. Change your selection and check again.")).toBeVisible();
  await button(page, "Check 1 selected").click();
  await expect(page.getByText("Here's the answer. It will come back in your reviews.")).toBeVisible();
  await expect(button(page, "Next")).toBeInViewport();
});

test("a Brazilian voice is never used", async ({ page }) => {
  await useVoice(page, "pt-BR");
  await setUp(page);
  await page.goto("/session");
  await page.getByRole("button", { name: /^Hear/ }).first().click();
  await expect(page.getByText("This device has no voice from Portugal").first()).toBeVisible();
  expect(await spoken(page)).toEqual([]);
  await expectNoSidewaysScroll(page);
});

test("a blocked microphone explains itself and can be skipped", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
  });
  await setUp(page);
  await page.goto("/session");
  await button(page, "Record").click();
  await expect(page.getByText(/^The microphone is blocked/)).toBeVisible();
  await button(page, "I can't speak right now").click();
  await expect(button(page, "Repeat the next line")).toBeVisible();
});

test("saving the plan again keeps one copy of a note", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await setUp(page);
  for (let i = 0; i < 2; i++) {
    await page.goto("/onboarding");
    await page.getByLabel("Anything the tutor should know?").fill("Bringing two kids");
    await button(page, "Save my plan").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Rumo a /);
  }
  await page.goto("/notes");
  await expect(page.getByText("Bringing two kids", { exact: true })).toHaveCount(1);
});

test("a phrase plays first, then the microphone opens for the learner's turn", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (options) => { window.__spoken.push("[microphone]"); return open(options); };
  });
  await setUp(page);
  const [first, second] = LESSONS[0].examples;
  await page.goto(`/learn/lesson/${LESSONS[0].id}`);
  await button(page, "Listen, then repeat").click();
  await expect(page.getByText("Your turn. Say it now")).toBeVisible();
  expect(await spoken(page)).toEqual([first.pt, "[microphone]"]);
  await expect(button(page, "Stop recording")).toBeFocused();
  await page.waitForTimeout(300);
  await button(page, "Stop recording").click();
  await button(page, "Done comparing").click();
  await button(page, "Repeat the next line").click();
  await expect(page.getByText(`Line 2 of ${LESSONS[0].examples.length}`)).toBeVisible();

  // Skipping while the phrase plays must not open the microphone afterward
  await button(page, "Listen, then repeat").click();
  await button(page, "I can't speak right now").click();
  await page.waitForTimeout(800);
  expect(await spoken(page)).toEqual([first.pt, "[microphone]", second.pt]);
  await expectNoSidewaysScroll(page);
});

test("listen and repeat explains a missing voice, and recording still works", async ({ page }) => {
  await useVoice(page, "pt-BR");
  await setUp(page);
  await page.goto(`/learn/lesson/${LESSONS[0].id}`);
  await button(page, "Listen, then repeat").click();
  await expect(page.getByText("This device has no voice from Portugal")).toBeVisible();
  expect(await spoken(page)).toEqual([]);
  await expect(button(page, "Record")).toBeEnabled();
});

test("a message is said three times in less time, and the first and last can be compared", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await page.clock.install();
  await setUp(page);
  await page.goto("/learn");
  await page.getByRole("link", { name: "Order for the table" }).click();
  await expect(page.getByRole("heading", { name: "Lines that may help" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await button(page, "Record and start").click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lines that may help" })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await page.clock.fastForward("01:01"); // the clock ends this turn
  await expect(page.getByText("Turn 2 of 3: 45 seconds")).toBeFocused();

  await button(page, "Start without recording").click();
  await button(page, "I've finished").click();
  await expect(page.getByText("Turn 3 of 3: 30 seconds")).toBeVisible();

  await button(page, "Record and start").click();
  await page.waitForTimeout(500);
  await button(page, "I've finished").click();
  await expect(page.getByRole("heading", { name: "You said it three times" })).toBeVisible();
  await expect(page.getByText("First time: 60 seconds")).toBeVisible();
  await expect(page.locator("audio")).toHaveCount(2);
  await expectNoSidewaysScroll(page);

  await button(page, "Go again").click();
  await expect(page.getByText("Turn 1 of 3: 60 seconds")).toBeFocused();
  await button(page, "Back to lessons").click();
  await expect(page.getByRole("heading", { level: 1, name: "Lessons" })).toBeVisible();
});

test("the timed speaking task still works when the microphone is blocked", async ({ page }) => {
  await useVoice(page, "pt-PT");
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
  });
  await setUp(page);
  await page.goto("/learn/aloud/introduce");
  await button(page, "Record and start").click();
  await expect(page.getByText(/^The microphone is blocked/)).toBeVisible();
  for (let turn = 1; turn <= 3; turn++) {
    await button(page, "Start without recording").click();
    await button(page, "I've finished").click();
  }
  await expect(page.getByText(/^Was the last time easier/)).toBeVisible();
  await expect(page.locator("audio")).toHaveCount(0);
});

for (const id of ["words_tion", "false_friends", "through_in_a", "words_ty_ly"]) {
  test(`the ${id} lesson can be finished`, async ({ page }) => {
    await useVoice(page, "pt-PT");
    await setUp(page);
    await page.goto(`/learn/lesson/${id}`);
    await answerPractice(page, LESSONS.find((lesson) => lesson.id === id)!);
    await expect(page.getByRole("heading", { level: 1, name: "Lessons" })).toBeVisible();
  });
}

test("keeps the chosen avatar, works from the keyboard and loads the pictures", async ({ page }) => {
  await setUp(page);
  await page.goto("/profile");
  await page.getByRole("radio", { name: "Woman in yellow headwrap" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Avatar saved.")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  const second = page.getByRole("radio", { name: "Man with glasses and terracotta overshirt" });
  await expect(second).toBeChecked();
  await expect(second).toBeFocused();
  await expect(page.getByText("Avatar saved.")).toBeVisible();
  await page.reload();
  await expect(second).toBeChecked();
  for (const path of ["/", "/profile", "/compete/badges"]) {
    await page.goto(path);
    const first = page.locator("main img").first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expectNoSidewaysScroll(page);
  }
});
