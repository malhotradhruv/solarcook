import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function run() {
  const outDir = path.resolve(process.cwd(), 'docs/audit-before');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const browser = await chromium.launch();

  // Desktop 1440x900
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2500); // Wait for preloader/initial renders
    await page.screenshot({ path: path.join(outDir, 'desktop_1440x900_full.png'), fullPage: true });
    await page.screenshot({ path: path.join(outDir, 'desktop_1440x900_above_fold.png'), fullPage: false });
    await page.close();
  }

  // Mobile 390x844
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(outDir, 'mobile_390x844_full.png'), fullPage: true });
    await page.screenshot({ path: path.join(outDir, 'mobile_390x844_above_fold.png'), fullPage: false });
    await page.close();
  }

  await browser.close();
  console.log('Baseline screenshots captured into docs/audit-before/');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
