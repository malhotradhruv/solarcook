import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function run() {
  const outDir = path.resolve(process.cwd(), '../../docs/audit-before');
  const outDir2 = path.resolve(process.cwd(), '../docs/audit-before');
  for (const d of [outDir, outDir2]) {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
    }
  }

  const browser = await chromium.launch({ headless: true });

  // Desktop 1440x900
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(3500); // Wait for preloader & 3D canvas
    for (const d of [outDir, outDir2]) {
      await page.screenshot({ path: path.join(d, 'desktop_1440x900_full.png'), fullPage: true });
      await page.screenshot({ path: path.join(d, 'desktop_1440x900_above_fold.png'), fullPage: false });
    }
    await page.close();
  }

  // Mobile 390x844
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(3500);
    for (const d of [outDir, outDir2]) {
      await page.screenshot({ path: path.join(d, 'mobile_390x844_full.png'), fullPage: true });
      await page.screenshot({ path: path.join(d, 'mobile_390x844_above_fold.png'), fullPage: false });
    }
    await page.close();
  }

  await browser.close();
  console.log('Baseline screenshots successfully saved to docs/audit-before/');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
