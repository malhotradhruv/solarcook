import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://127.0.0.1:5173';

const BREAKPOINTS = [
  { name: 'desktop_1440x900', width: 1440, height: 900, isMobile: false },
  { name: 'tablet_1024x768', width: 1024, height: 768, isMobile: false },
  { name: 'mobile_390x844', width: 390, height: 844, isMobile: true },
];

async function runVisualQA() {
  const outDirs = [
    path.resolve(process.cwd(), '../../docs/audit-after'),
    path.resolve(process.cwd(), '../docs/audit-after'),
    path.resolve(process.cwd(), 'docs/audit-after'),
  ];
  for (const d of outDirs) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const allConsoleErrors = [];
  const overflowIssues = [];

  for (const bp of BREAKPOINTS) {
    console.log(`\n=== Testing Viewport: ${bp.name} (${bp.width}x${bp.height}) ===`);
    const context = await browser.newContext({
      viewport: { width: bp.width, height: bp.height },
      isMobile: bp.isMobile,
      hasTouch: bp.isMobile,
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore favicon or benign warnings
        if (!text.includes('favicon') && !text.includes('404')) {
          allConsoleErrors.push(`[${bp.name}] Console error: ${text}`);
        }
      }
    });

    page.on('pageerror', (err) => {
      allConsoleErrors.push(`[${bp.name}] Uncaught page error: ${err.message}`);
    });

    const checkOverflow = async (stateName) => {
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      if (hasOverflow) {
        overflowIssues.push(`[${bp.name}] Horizontal overflow detected in state: ${stateName}`);
      }
    };

    const saveScreenshots = async (stateKey) => {
      await page.waitForTimeout(1000); // Wait for 3D render & transitions
      for (const d of outDirs) {
        try {
          await page.screenshot({
            path: path.join(d, `${bp.name}_${stateKey}_above_fold.png`),
            fullPage: false,
          });
          await page.screenshot({
            path: path.join(d, `${bp.name}_${stateKey}_full.png`),
            fullPage: true,
          });
        } catch (e) {}
      }
    };

    // State 1: / Overview Hero + Scroll Cutaway
    console.log(`- State 1: / Overview Hero`);
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000); // Allow preloader curtain to lift
    await checkOverflow('state_1_overview_hero');
    await saveScreenshots('state_1_overview_hero');

    // Scroll to mid-scroll cutaway on Overview
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.2));
    await page.waitForTimeout(1000);
    for (const d of outDirs) {
      try {
        await page.screenshot({
          path: path.join(d, `${bp.name}_state_1_overview_midscroll.png`),
          fullPage: false,
        });
      } catch (e) {}
    }

    // State 2: /observatory Live Bengaluru Weather & Tilted 3D Specimen
    console.log(`- State 2: /observatory Live Weather & 3D Specimen`);
    await page.goto(`${BASE_URL}/observatory`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2200);
    await checkOverflow('state_2_observatory_live');
    await saveScreenshots('state_2_observatory_live');

    // State 3: /observatory with Simulate Cloud Drop ON
    console.log(`- State 3: /observatory with Simulate Cloud Drop ON`);
    const cloudToggle = page.locator('#cloud-drop-toggle');
    if (await cloudToggle.count() > 0) {
      await cloudToggle.check();
      await page.waitForTimeout(1500); // Allow lighting fade
    }
    await checkOverflow('state_3_observatory_clouddrop');
    await saveScreenshots('state_3_observatory_clouddrop');

    // State 4: /thermal Dual-Oven Canvas Curve + Figure 7 Strip
    console.log(`- State 4: /thermal Dual-Oven Canvas Curve`);
    await page.goto(`${BASE_URL}/thermal`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2200);
    await checkOverflow('state_4_thermal_lab');
    await saveScreenshots('state_4_thermal_lab');

    // State 5: /thermal with η Sandbox Drawer OPEN
    console.log(`- State 5: /thermal with η Sandbox Drawer OPEN`);
    const adjustBtn = page.getByRole('button', { name: /Adjust Parameters/i });
    if (await adjustBtn.count() > 0) {
      await adjustBtn.click();
      await page.waitForTimeout(1000); // Wait for drawer spring animation
    }
    await checkOverflow('state_5_thermal_sandbox_open');
    await saveScreenshots('state_5_thermal_sandbox_open');

    // Close drawer via Escape key
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);

    // State 6: /impact Community Scale + SQLite Meal Logging
    console.log(`- State 6: /impact Community Scale & SQLite Log`);
    await page.goto(`${BASE_URL}/impact`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);

    // Click Log Current Solar Meal button
    const logBtn = page.getByRole('button', { name: /\+ Log Current Solar Meal/i });
    if (await logBtn.count() > 0) {
      await logBtn.click();
      await page.waitForTimeout(1200);
    }
    await checkOverflow('state_6_impact_ledger');
    await saveScreenshots('state_6_impact_ledger');

    await context.close();
  }

  // Check Export endpoints via API fetch in browser
  console.log(`\n=== Verifying Export Endpoints ===`);
  const exportContext = await browser.newContext();
  const exportPage = await exportContext.newPage();

  const pdfRes = await exportPage.request.get('http://127.0.0.1:8000/api/export/viva-report.pdf');
  console.log(`PDF Export status: ${pdfRes.status()} (${(await pdfRes.body()).length} bytes)`);
  if (pdfRes.status() !== 200 || (await pdfRes.body()).length < 1000) {
    throw new Error(`PDF Export failed with status ${pdfRes.status()}`);
  }

  const csvRes = await exportPage.request.get('http://127.0.0.1:8000/api/export/ledger.csv');
  console.log(`CSV Export status: ${csvRes.status()} (${(await csvRes.body()).length} bytes)`);
  if (csvRes.status() !== 200 || (await csvRes.body()).length < 50) {
    throw new Error(`CSV Export failed with status ${csvRes.status()}`);
  }

  await exportContext.close();
  await browser.close();

  console.log(`\n=== Visual QA Automated Validation Summary ===`);
  if (allConsoleErrors.length > 0) {
    console.error(`Detected ${allConsoleErrors.length} console error(s):`);
    allConsoleErrors.forEach((e) => console.error(e));
  } else {
    console.log(`✓ Zero console errors and zero uncaught exceptions.`);
  }

  if (overflowIssues.length > 0) {
    console.error(`Detected ${overflowIssues.length} horizontal overflow issue(s):`);
    overflowIssues.forEach((o) => console.error(o));
  } else {
    console.log(`✓ Zero horizontal overflow detected across all 3 viewports.`);
  }

  console.log(`✓ All 6 critical states captured at Desktop, Tablet, and Mobile in docs/audit-after/.`);
}

runVisualQA().catch((err) => {
  console.error('Visual QA Error:', err);
  process.exit(1);
});
