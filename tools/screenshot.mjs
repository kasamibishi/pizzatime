// Captures 1440px and 390px screenshots into screenshots/.
// Setup, once, as two commands:
//   npm i --no-save playwright
//   npx playwright install chromium
// Run: node tools/screenshot.mjs
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const out = fileURLToPath(new URL('../screenshots/', import.meta.url));
await mkdir(out, { recursive: true });

const server = await serve();
const url = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();

try {
  for (const [name, width, height] of [['desktop-1440', 1440, 900], ['mobile-390', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('.pizza-row');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}${name}.png` });
    await page.screenshot({ path: `${out}${name}-full.png`, fullPage: true });
    await page.close();
    process.stdout.write(`saved ${name}\n`);
  }
} finally {
  await browser.close();
  server.close();
}
