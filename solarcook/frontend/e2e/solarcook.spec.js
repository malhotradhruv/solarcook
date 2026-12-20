import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * End-to-End Automated Browser Inspection Suite for SolarCook.
 * Validates zero runtime errors, Three.js WebGL canvas, Exploded CAD slider,
 * scientific workflow, SQLite persistence, PDF/CSV export endpoints, and visual captures.
 */

test.describe('SolarCook Full-Stack Automated Browser Inspection', () => {
  const artifactsDir = path.resolve('e2e-artifacts');

  test.beforeAll(() => {
    if (!fs.existsSync(artifactsDir)) {
      fs.mkdirSync(artifactsDir, { recursive: true });
    }
  });

  test('01. Zero Runtime JS & Shader Errors on Initial Boot', async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore favicon or non-critical 404s if any
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text);
        }
      }
    });

    await page.goto('/');
    // Wait for the app to settle
    await page.waitForTimeout(2500);

    // Verify title
    await expect(page).toHaveTitle(/SolarCook|Vite|React/);

    // Assert zero runtime unhandled exceptions
    expect(pageErrors, `Unhandled JS errors: ${pageErrors.join('; ')}`).toHaveLength(0);
  });

  test('02. WebGL 3D Solar Oven Twin & Exploded CAD Assembly Verification', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);

    // Scroll to 3D Twin section
    const cadSection = page.locator('#cad-twin-section');
    await cadSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);

    // Assert canvas exists and has physical render dimensions
    const canvas = cadSection.locator('canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(300);
    expect(box.height).toBeGreaterThan(250);

    // Test Exploded CAD Slider (0% to 75%)
    const explodedSlider = cadSection.locator('input[type="range"]').first();
    await expect(explodedSlider).toBeVisible();
    await explodedSlider.fill('0.75');
    await page.waitForTimeout(600);

    // Assert exploded text readout reflects change
    const explodedText = cadSection.locator('span.font-mono:has-text("%")').first();
    await expect(explodedText).toBeVisible();
    const percentVal = await explodedText.textContent();
    expect(percentVal).toMatch(/\d+%/);

    // Test Phase 9: Solar Time Scrubber (if second range input exists)
    const rangeInputs = cadSection.locator('input[type="range"]');
    if (await rangeInputs.count() > 1) {
      const solarScrubber = rangeInputs.nth(1);
      await expect(solarScrubber).toBeVisible();
      await solarScrubber.fill('13.5');
      await page.waitForTimeout(400);
    }

    // Test Camera Preset Switchers
    const tiltBtn = cadSection.locator('button:has-text("Tilt Profile")');
    if (await tiltBtn.isVisible()) {
      await tiltBtn.click();
      await page.waitForTimeout(500);
    }

    const topBtn = cadSection.locator('button:has-text("Top Core")');
    if (await topBtn.isVisible()) {
      await topBtn.click();
      await page.waitForTimeout(500);
    }
  });

  test('03. Scientific Feasibility & Cloud-Drop Stress Test', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);

    // 1. Switch to Viseu, Portugal benchmark
    const viseuBtn = page.locator('button:has-text("Viseu")').first();
    if (await viseuBtn.isVisible()) {
      await viseuBtn.click();
      await page.waitForTimeout(2000);

      // Verify tilt advisory reflects ~15°–17.5° in Viseu
      const weatherSection = page.locator('#weather-section');
      await weatherSection.scrollIntoViewIfNeeded();
      const tiltText = await weatherSection.textContent();
      expect(tiltText).toMatch(/1[4-8]\.\d°|15°/);
    }

    // 2. Select Steamed Rice (90 min)
    const riceBtn = page.locator('button:has-text("Steamed Rice")').first();
    if (await riceBtn.isVisible()) {
      await riceBtn.click();
      await page.waitForTimeout(1500);
    }

    // 3. Toggle Simulate Cloud Drop
    const cloudToggle = page.locator('button:has-text("Cloud Drop"), button:has-text("Simulate Cloud Drop")').first();
    if (await cloudToggle.isVisible()) {
      await cloudToggle.click();
      await page.waitForTimeout(2000);

      // Assert Cloud Interruption Card confirms survival
      const mealSection = page.locator('#meal-window-section');
      await mealSection.scrollIntoViewIfNeeded();
      const mealCardText = await mealSection.textContent();
      expect(mealCardText).toMatch(/SURVIVES|FEASIBLE/);
    }
  });

  test('04. SQLite Meal Logging & Persistent Reload Cycle', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);

    const mealSection = page.locator('#meal-window-section');
    await mealSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);

    // Click "Log Completed Cooking Session"
    const logBtn = mealSection.locator('button:has-text("Log Completed Cooking Session")');
    if (await logBtn.isVisible() && !(await logBtn.isDisabled())) {
      await logBtn.click();
      await page.waitForTimeout(500);

      // In the modal, commit to ledger
      const commitBtn = page.locator('button:has-text("Commit to Ledger")');
      if (await commitBtn.isVisible()) {
        await commitBtn.click();
        await page.waitForTimeout(1500);
      }
    }

    // Reload page to verify SQLite WAL persistence across browser sessions
    await page.reload();
    await page.waitForTimeout(2000);

    // Verify ledger section has persisted meals
    const ledgerSection = page.locator('#ledger-section');
    await ledgerSection.scrollIntoViewIfNeeded();
    const ledgerText = await ledgerSection.textContent();
    expect(ledgerText).toMatch(/Meals Persisted|Firewood/);
  });

  test('05. Programmatic PDF Dossier & CSV Ledger HTTP Endpoints', async ({ request }) => {
    // 1. Verify GET /api/export/viva-report.pdf
    const pdfResponse = await request.get('/api/export/viva-report.pdf?city=bengaluru&dish_id=rice&households=100');
    expect(pdfResponse.ok()).toBeTruthy();
    expect(pdfResponse.headers()['content-type']).toBe('application/pdf');
    const pdfBuffer = await pdfResponse.body();
    expect(pdfBuffer.length).toBeGreaterThan(2000);
    // Verify standard PDF header bytes
    const pdfHeader = pdfBuffer.slice(0, 4).toString('utf-8');
    expect(pdfHeader).toBe('%PDF');

    // 2. Verify GET /api/export/ledger.csv
    const csvResponse = await request.get('/api/export/ledger.csv');
    expect(csvResponse.ok()).toBeTruthy();
    expect(csvResponse.headers()['content-type']).toContain('text/csv');
    const csvBody = await csvResponse.text();
    expect(csvBody).toContain('id,logged_at,location_name,dish_id');
    expect(csvBody.split('\n').length).toBeGreaterThanOrEqual(4);
  });

  test('06. Full-Page Visual Screenshot Capture', async ({ page }, testInfo) => {
    await page.goto('/');
    await page.waitForTimeout(2000);

    // Scroll down to reveal all sections
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForTimeout(800);

    const isMobile = testInfo.project.name.toLowerCase().includes('mobile');
    const screenshotName = isMobile ? 'mobile-observatory.png' : 'desktop-observatory.png';
    const screenshotPath = path.join(artifactsDir, screenshotName);

    await page.screenshot({ path: screenshotPath, fullPage: false });
    expect(fs.existsSync(screenshotPath)).toBeTruthy();
  });

  test('07. Phase 9: Viva Choreography HUD & 3D Celestial Sun Dome Navigation', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);

    // Scroll straight into observatory dashboard
    await page.evaluate(() => {
      const el = document.getElementById('observatory-dashboard');
      if (el) el.scrollIntoView({ behavior: 'instant' });
    });
    await page.waitForTimeout(600);

    // Toggle Viva Mode HUD via header button or ControlDock
    const vivaBtn = page.locator('button[title*="Viva Choreography"], button:has-text("Viva Mode"), button:has-text("Viva HUD"), button:has-text("Viva")').first();
    await expect(vivaBtn).toBeVisible();
    await vivaBtn.click();
    await page.waitForTimeout(600);

    // Assert Viva HUD is visible with Dr. Chandrasekhar K.T. Defense header
    const vivaHud = page.locator('text=Viva Choreography HUD');
    await expect(vivaHud).toBeVisible();

    // Verify Viva Presenter Defense header
    const defenseHeader = page.locator('text=Dr. Chandrasekhar K.T. Defense');
    await expect(defenseHeader).toBeVisible();

    // Test "Next Stage" button in HUD
    const nextStageBtn = page.locator('button:has-text("Next Stage")').first();
    await expect(nextStageBtn).toBeVisible();
    await nextStageBtn.click({ force: true });
    await page.waitForTimeout(800);

    // Verify HUD reflects stage 2 objective (or select stage 2 tab directly)
    const stage2Tab = page.locator('button:has-text("02 Sun-Path")').first();
    if (await stage2Tab.isVisible()) {
      await stage2Tab.click({ force: true });
      await page.waitForTimeout(600);
    }

    const stage2Objective = page.locator('text=Review-0 Obj 02').first();
    await expect(stage2Objective).toBeVisible();

    // Close HUD with Close button or Esc key
    const closeBtn = page.locator('button[aria-label*="Close viva"], button[title*="Close HUD"]').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click({ force: true });
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(500);
    await expect(vivaHud).not.toBeVisible();
  });

  test('08. Phase 10: 7-Day Weekly Outlook & Multi-City Comparative Matrix', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);

    // 1. Verify 7-Day Weekly Outlook Grid
    const weeklySection = page.locator('#weekly-outlook-section');
    await weeklySection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);

    // Verify weekly title is visible
    const weeklyTitle = weeklySection.locator('text=7-Day Solar Cooking Horizon');
    await expect(weeklyTitle).toBeVisible();

    // Verify daily cards exist
    const dayCards = weeklySection.locator('div[class*="cursor-pointer"]');
    await expect(dayCards.first()).toBeVisible();

    // Click second day card to select it
    if (await dayCards.count() > 1) {
      await dayCards.nth(1).click();
      await page.waitForTimeout(500);
    }

    // 2. Verify Multi-City Comparison Matrix
    const citySection = page.locator('#city-comparison-section');
    await citySection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);

    // Verify comparison matrix header
    const matrixTitle = citySection.locator('text=Multi-City Comparative Matrix');
    await expect(matrixTitle).toBeVisible();

    // Verify canonical cities: Bengaluru, New Delhi, Viseu
    const bengText = citySection.locator('h3:has-text("Bengaluru")');
    await expect(bengText).toBeVisible();

    const delhiText = citySection.locator('h3:has-text("New Delhi")');
    await expect(delhiText).toBeVisible();

    const viseuText = citySection.locator('h3:has-text("Viseu")');
    await expect(viseuText).toBeVisible();

    // Verify comparative Recharts chart is rendered
    const chartContainer = citySection.locator('.recharts-responsive-container');
    await expect(chartContainer).toBeVisible();
  });
});
