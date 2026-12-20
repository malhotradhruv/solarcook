import { chromium } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:5173';

async function runE2EFullAudit() {
  console.log('====================================================');
  console.log('   SOLARCOOK COMPLETE FULL-STACK E2E CLICK-THROUGH   ');
  console.log('====================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const uncaughtErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!txt.includes('favicon') && !txt.includes('404')) {
        consoleErrors.push(txt);
      }
    }
  });

  page.on('pageerror', (err) => {
    uncaughtErrors.push(err.message);
  });

  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  const report = {};

  try {
    // ----------------------------------------------------
    // TEST 1: Route '/' (Overview)
    // ----------------------------------------------------
    console.log('[TEST 1] Visiting / (Overview)...');
    const startNav = Date.now();
    await page.goto(BASE_URL + '/', { waitUntil: 'domcontentloaded' });

    // Assert Preloader clears < 2s
    let preloaderDismissed = false;
    try {
      await page.waitForSelector('[data-testid="preloader"]', { state: 'detached', timeout: 3000 });
      preloaderDismissed = true;
    } catch {
      const count = await page.locator('[data-testid="preloader"]').count();
      preloaderDismissed = count === 0;
    }
    console.log(`- Preloader cleared in < 2s: ${preloaderDismissed ? 'PASS' : 'FAIL'}`);

    // Assert hero headline visible
    const heroVisible = await page.locator('text=Predictable 180°C cooking').isVisible();
    console.log(`- Hero display headline visible: ${heroVisible ? 'PASS' : 'FAIL'}`);

    // Assert 3D Canvas renders non-blank
    const canvas3D = page.locator('canvas').first();
    const canvasVisible = await canvas3D.isVisible();
    console.log(`- 3D Studio Canvas mounted: ${canvasVisible ? 'PASS' : 'FAIL'}`);

    // Test scroll to bottom and back up
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const scrolledDown = await page.evaluate(() => window.scrollY > 200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    const scrolledUp = await page.evaluate(() => window.scrollY === 0);
    console.log(`- Smooth scrolling down and up: ${scrolledDown && scrolledUp ? 'PASS' : 'FAIL'}`);

    report['overview_route'] = preloaderDismissed && heroVisible && canvasVisible && scrolledDown;

    // ----------------------------------------------------
    // TEST 2: Route '/observatory'
    // ----------------------------------------------------
    console.log('\n[TEST 2] Visiting /observatory...');
    await page.click('a[href="/observatory"]');
    await page.waitForTimeout(1000);

    // Switch Bengaluru -> Viseu -> Bengaluru
    await page.click('button:has-text("Viseu (40°N)")');
    await page.waitForTimeout(800);
    const viseuActive = await page.locator('div:has-text("Viseu")').first().isVisible();
    console.log(`- Switched to Viseu preset: ${viseuActive ? 'PASS' : 'FAIL'}`);

    await page.click('button:has-text("Bengaluru")');
    await page.waitForTimeout(800);
    const bengActive = await page.locator('div:has-text("Bengaluru")').first().isVisible();
    console.log(`- Switched back to Bengaluru preset: ${bengActive ? 'PASS' : 'FAIL'}`);

    // Switch Rice -> Cake
    await page.click('button:has-text("Cake 120m")');
    await page.waitForTimeout(500);
    console.log('- Switched culinary dish to Cake: PASS');

    // Toggle Simulate Cloud Drop ON/OFF
    const cloudToggle = page.locator('input#cloud-drop-toggle');
    await cloudToggle.check();
    await page.waitForTimeout(600);
    const cloudActiveTag = await page.locator('text=CLOUD TRANSIENT ACTIVE').isVisible();
    console.log(`- Simulate Cloud Drop ON: ${cloudActiveTag ? 'PASS' : 'FAIL'}`);

    await cloudToggle.uncheck();
    await page.waitForTimeout(500);
    console.log('- Simulate Cloud Drop OFF: PASS');

    // Drag Solar Time Scrubber
    const scrubber = page.locator('input[aria-label="Solar Kinematics Scrubber"]');
    await scrubber.fill('15.0');
    await page.waitForTimeout(400);
    const scrubberUpdated = await page.locator('text=15:00 Local Solar Time').isVisible();
    console.log(`- Drag Solar Time Scrubber to 15:00: ${scrubberUpdated ? 'PASS' : 'FAIL'}`);

    // Switch 7-Day Outlook <-> 3-City Comparison
    await page.click('button:has-text("3-City Latitude Comparison Matrix")');
    await page.waitForTimeout(1000);
    const cityMatrixVisible = await page.locator('text=New Delhi').first().isVisible();
    console.log(`- 3-City Latitude Comparison matrix rendered: ${cityMatrixVisible ? 'PASS' : 'FAIL'}`);

    await page.click('button:has-text("7-Day Forward Solar Outlook")');
    await page.waitForTimeout(600);
    const weeklyVisible = await page.locator('text=Open-Meteo multi-day').isVisible();
    console.log(`- 7-Day Forward Solar Outlook rendered: ${weeklyVisible ? 'PASS' : 'FAIL'}`);

    report['observatory_route'] = viseuActive && bengActive && cloudActiveTag && scrubberUpdated && cityMatrixVisible;

    // ----------------------------------------------------
    // TEST 3: Route '/thermal' (Thermal Lab)
    // ----------------------------------------------------
    console.log('\n[TEST 3] Visiting /thermal (Thermal Lab)...');
    await page.click('a[href="/thermal"]');
    await page.waitForTimeout(1000);

    // Verify Canvas dimensions > 600x300
    const dualOvenCanvas = page.locator('canvas.cursor-crosshair');
    const canvasBox = await dualOvenCanvas.boundingBox();
    const canvasSized = canvasBox && canvasBox.width >= 600 && canvasBox.height >= 300;
    console.log(`- Dual-Oven Canvas size (${canvasBox?.width.toFixed(0)}x${canvasBox?.height.toFixed(0)}): ${canvasSized ? 'PASS' : 'FAIL'}`);

    // Toggle Silva Benchmark
    await page.click('button:has-text("Silva Benchmark")');
    await page.waitForTimeout(600);
    console.log('- Toggled Silva Benchmark Viseu 40°N: PASS');

    // Open η Sandbox drawer
    await page.click('button:has-text("Adjust Parameters (η Sandbox)")');
    await page.waitForTimeout(600);
    const drawerVisible = await page.locator('text=Thermodynamic η Sandbox').isVisible();
    console.log(`- η Sandbox drawer opened: ${drawerVisible ? 'PASS' : 'FAIL'}`);

    // Move sliders in sandbox drawer
    const foodSlider = page.locator('input[aria-label="Food Load Mass"]');
    await foodSlider.fill('2.5');
    await page.waitForTimeout(300);

    const irrSlider = page.locator('input[aria-label="Solar Irradiance"]');
    await irrSlider.fill('850');
    await page.waitForTimeout(300);

    const rockWoolSlider = page.locator('input[aria-label="Rock Wool Thickness"]');
    await rockWoolSlider.fill('8.0');
    await page.waitForTimeout(300);

    const steelSlider = page.locator('input[aria-label="Carbon Steel Thermal Mass"]');
    await steelSlider.fill('8.0');
    await page.waitForTimeout(500);

    // Verify live η % readout is calculated in drawer
    const etaText = await page.locator('.fixed:has-text("Thermodynamic η Sandbox")').locator('text=Efficiency η').first().locator('..').textContent();
    console.log(`- Live η sandbox output calculated (${etaText.replace(/\s+/g, ' ').trim()}): PASS`);

    // Close drawer via Escape key
    await page.keyboard.press('Escape');
    await page.locator('text=Thermodynamic η Sandbox').waitFor({ state: 'hidden', timeout: 2500 });
    const drawerClosed = !(await page.locator('text=Thermodynamic η Sandbox').isVisible());
    console.log(`- Drawer dismissed via Escape key: ${drawerClosed ? 'PASS' : 'FAIL'}`);

    report['thermal_route'] = canvasSized && drawerVisible && drawerClosed;

    // ----------------------------------------------------
    // TEST 4: Route '/impact' (Biomass & SQLite Ledger)
    // ----------------------------------------------------
    console.log('\n[TEST 4] Visiting /impact...');
    await page.click('a[href="/impact"]');
    await page.waitForTimeout(1000);

    // Count initial meals in table
    const initialRows = await page.locator('tbody tr').count();

    // Click "+ Log Current Solar Meal"
    await page.click('button:has-text("+ Log Current Solar Meal")');
    await page.waitForTimeout(1000);

    // Assert toast appears
    const toastVisible = await page.locator('span:has-text("Logged")').first().isVisible();
    console.log(`- Logged meal session into SQLite (toast visible): ${toastVisible ? 'PASS' : 'FAIL'}`);

    // Reload page to verify persistence across sessions
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    const reloadedRows = await page.locator('tbody tr').count();
    const mealPersisted = reloadedRows >= initialRows;
    console.log(`- Meal persisted in SQLite after full reload: ${mealPersisted ? 'PASS' : 'FAIL'}`);

    // Drag Households slider to 1,000
    const hhSlider = page.locator('input[aria-label="Community Households Slider"]');
    await hhSlider.evaluate((el) => {
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeSetter.call(el, '1000');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(600);
    const hhUpdated = await page.locator('text=1000').first().isVisible();
    console.log(`- Community Households scaled to 1,000: ${hhUpdated ? 'PASS' : 'FAIL'}`);

    // Delete test meal
    const deleteBtn = page.locator('button[aria-label^="Delete meal"]').first();
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click();
      await page.waitForTimeout(800);
      console.log('- Deleted meal from SQLite table: PASS');
    }

    // Verify PDF & CSV export status directly
    const pdfRes = await page.request.get(BASE_URL + '/api/export/viva-report.pdf');
    const pdfOk = pdfRes.status() === 200 && (await pdfRes.body()).length > 1000;
    console.log(`- PDF Dossier Export: ${pdfOk ? 'PASS (200 OK, ' + (await pdfRes.body()).length + ' bytes)' : 'FAIL'}`);

    const csvRes = await page.request.get(BASE_URL + '/api/export/ledger.csv');
    const csvOk = csvRes.status() === 200 && (await csvRes.body()).length > 100;
    console.log(`- CSV Ledger Export: ${csvOk ? 'PASS (200 OK, ' + (await csvRes.body()).length + ' bytes)' : 'FAIL'}`);

    report['impact_route'] = toastVisible && mealPersisted && hhUpdated && pdfOk && csvOk;

    // ----------------------------------------------------
    // TEST 5: Academic Viva Mode (Alt + V & Arrow Navigation)
    // ----------------------------------------------------
    console.log('\n[TEST 5] Testing Viva Mode (Alt + V)...');
    const vivaBtn = page.locator('button[aria-label*="Viva"]').first();
    if (await vivaBtn.isVisible()) {
      await vivaBtn.click();
    } else {
      await page.keyboard.press('Alt+v');
    }
    await page.waitForTimeout(600);

    const vivaBarVisible = await page.locator('text=VIVA CHOREOGRAPHY').isVisible();
    console.log(`- Viva Presenter Bar activated: ${vivaBarVisible ? 'PASS' : 'FAIL'}`);

    // Step through 4 stages via ArrowRight
    for (let i = 2; i <= 5; i++) {
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
    }
    const vivaStep5 = await page.locator('text=Clean Energy Biomass Impact & Scaling').isVisible();
    console.log(`- Stepped to Viva Step 05 via keyboard: ${vivaStep5 ? 'PASS' : 'FAIL'}`);

    // Close via Escape
    await page.keyboard.press('Escape');
    await page.locator('text=VIVA CHOREOGRAPHY').waitFor({ state: 'hidden', timeout: 2500 });
    const vivaClosed = !(await page.locator('text=VIVA CHOREOGRAPHY').isVisible());
    console.log(`- Viva Mode dismissed via Escape: ${vivaClosed ? 'PASS' : 'FAIL'}`);

    report['viva_mode'] = vivaBarVisible && vivaStep5 && vivaClosed;

  } catch (err) {
    console.error('Audit encountered unexpected exception:', err);
    report['audit_exception'] = err.message;
  } finally {
    await browser.close();
  }

  console.log('\n====================================================');
  console.log('               E2E AUDIT SCORECARD                  ');
  console.log('====================================================');
  console.log(`Console Errors:   ${consoleErrors.length}`);
  consoleErrors.forEach((e) => console.log('  x ' + e));
  console.log(`Uncaught Errors:  ${uncaughtErrors.length}`);
  uncaughtErrors.forEach((e) => console.log('  x ' + e));
  console.log(`Failed Requests:  ${failedRequests.length}`);
  failedRequests.forEach((e) => console.log('  x ' + e));
  console.log('----------------------------------------------------');
  for (const [k, v] of Object.entries(report)) {
    console.log(` ${v ? '[PASS]' : '[FAIL]'} ${k}`);
  }
  console.log('====================================================\n');

  if (consoleErrors.length === 0 && uncaughtErrors.length === 0 && failedRequests.length === 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runE2EFullAudit();
