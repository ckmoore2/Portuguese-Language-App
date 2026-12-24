// Draws the PNG app icons from src/app/icon.svg. Run after changing it: node scripts/make-icons.mjs
// Uses the Google Chrome that the browser tests already need.
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const svg = await readFile("src/app/icon.svg", "utf8");
// Phones round the corners themselves, so these icons fill the whole square.
const square = svg.replace('rx="13" ', "");
// "Maskable" icons can be cropped to a circle, so the drawing stays inside the middle 80%.
const maskable = square.replace("translate(5.1 5.1) scale(.84)", "translate(10.9 10.9) scale(.66)");

// Mac icons sit inside a clear margin, with larger corners than the web icon.
const mac = svg.replace('viewBox="0 0 64 64"', 'viewBox="-7.77 -7.77 79.54 79.54"').replace('rx="13"', 'rx="14.4"');

const ICONS = [
  { file: "src/app/apple-icon.png", size: 180, source: square },
  { file: "public/icon-192.png", size: 192, source: svg },
  { file: "public/icon-512.png", size: 512, source: svg },
  { file: "public/icon-maskable-512.png", size: 512, source: maskable },
  { file: "scripts/desktop-app/icon-1024.png", size: 1024, source: mac },
];

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const { file, size, source } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${source}`);
    await page.screenshot({ path: file, omitBackground: true });
    await page.close();
    console.log(file);
  }
} finally {
  await browser.close();
}
