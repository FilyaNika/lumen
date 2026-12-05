// Captures README screenshots from a running production build.
// Usage: npm run build && npx vite preview --port 4173 & node scripts/screenshots.mjs
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT = new URL('../docs/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const shots = [
  { name: 'directory', viewport: { width: 1440, height: 900 }, theme: 'dark' },
  { name: 'writing', viewport: { width: 1440, height: 900 }, theme: 'dark', write: true },
  { name: 'light', viewport: { width: 1440, height: 900 }, theme: 'light', mobile: null },
  { name: 'mobile', ...devices['iPhone 13'], theme: 'dark' },
];

for (const shot of shots) {
  const context = await browser.newContext({
    viewport: shot.viewport ?? { width: 390, height: 844 },
    deviceScaleFactor: shot.deviceScaleFactor ?? 1,
    isMobile: Boolean(shot.isMobile),
  });
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate((theme) => localStorage.setItem('lumen.theme', theme), shot.theme);
  await page.reload();
  await page.waitForSelector('.post-item');
  if (shot.write) await page.click('button:has-text("Write")');
  if (shot.mobile) await page.click('.post-item >> nth=0');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}${shot.name}.png` });
  console.log(`✓ docs/${shot.name}.png`);
  await context.close();
}

await browser.close();
