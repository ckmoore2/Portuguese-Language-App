import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { button, expectNoSidewaysScroll, setUp } from "./helpers";

test("opening the app shows its name, then the company, then login", async ({ page }) => {
  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ short_name: "Mercury 3 Nine", start_url: "/welcome" });
  for (const icon of manifest.icons) expect((await page.request.get(icon.src)).headers()["content-type"]).toBe("image/png");

  await page.goto(manifest.start_url);
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Mercury 3 Nine");
  await expectNoSidewaysScroll(page);
  await expect(title).toHaveText("Zodiac Gemini");
  await page.waitForURL("**/login");
  await expect(title).toHaveText("Log in");
});

test("the opening screens can be tapped through", async ({ page }) => {
  await page.goto("/welcome");
  await button(page, "Continue").click();
  await expect(page.getByRole("heading", { name: "Zodiac Gemini" })).toBeVisible();
  await button(page, "Continue").click();
  await page.waitForURL("**/login");
});

test("login leads to sign-up, and sign-up asks for what it needs", async ({ page }) => {
  await page.goto("/login");
  await expectNoSidewaysScroll(page);
  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByLabel("Password", { exact: true }).fill("four random words");
  await button(page, "Show password").click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByLabel("I'm 18 or older").check();
  await page.getByLabel(/^I agree to the/).check();
  await button(page, "Create account").click();
  await expect(page.getByText("Accounts aren't set up on this server.")).toBeVisible(); // local mode has none
});

test("profile and settings are saved, and the data download has them", async ({ page }) => {
  await setUp(page);
  await page.getByRole("link", { name: "Profile" }).click();
  await page.getByLabel("What should we call you?").fill("Maya");
  await button(page, "Save").click();
  await expect(page.getByRole("heading", { name: "Maya's profile" })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.goto("/settings");
  await page.getByLabel("Larger").check();
  await page.getByLabel("Turn off animations").check();
  const notes = page.getByLabel("Let the tutor add notes about me after a conversation");
  const saved = page.waitForResponse((response) => response.request().method() === "POST");
  await notes.uncheck();
  await saved;
  await expectNoSidewaysScroll(page);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text", "larger");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "less");
  await expect(page.getByLabel("Larger")).toBeChecked();
  await expect(notes).not.toBeChecked();

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download my data" }).click();
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(data.profile).toMatchObject({ displayName: "Maya", saveTutorNotes: false, selectedRegion: "porto" });
});

test("legal pages are linked from every page and fit the screen", async ({ page }) => {
  for (const name of ["Privacy", "Terms", "Accessibility"]) {
    await page.goto("/login");
    await page.getByRole("contentinfo").getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByText("New accounts stay closed until they are.")).toBeVisible();
    await expectNoSidewaysScroll(page);
  }
});

test("the translator says what it needs when no AI is connected", async ({ page }) => {
  await setUp(page);
  await page.goto("/translate");
  await expect(page.getByText("The translator needs an AI key.")).toBeVisible();
  expect((await page.request.post("/api/translate", { data: { text: "Hello", direction: "en-pt" } })).status()).toBe(503);
});
