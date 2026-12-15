const { test, expect } = require('@playwright/test');

const SERVED_PAGES = [
  '/',
  '/select-test.html',
  '/test-intro.html',
  '/quiz.html',
  '/results.html',
  '/dashboard.html',
  '/study-guide.html',
  '/about.html',
  '/admin.html',
  '/login.html',
  '/register.html',
  '/reset-password.html',
  '/faq.html',
  '/asvab-scores.html',
  '/asvab-math-formulas.html',
  '/asvab-word-list.html',
  '/asvab-study-plan.html',
  '/afqt-predictor-test.html',
  '/privacy.html',
  '/asvab-arithmetic-reasoning.html',
  '/asvab-word-knowledge.html',
  '/asvab-paragraph-comprehension.html',
  '/asvab-mathematics-knowledge.html',
  '/asvab-general-science.html',
  '/asvab-electronics-information.html',
  '/asvab-auto-and-shop.html',
  '/asvab-mechanical-comprehension.html',
  '/asvab-score-calculator.html',
  '/resources.html',
  '/asvab-score-requirements.html',
  '/asvab-gt-score.html',
  '/army-asvab-scores.html',
  '/air-force-asvab-scores.html',
  '/navy-asvab-scores.html',
  '/marine-corps-asvab-scores.html',
  '/coast-guard-asvab-scores.html',
  '/my-options.html'
];

// Every generated job page (scripts/build-job-pages.js) joins the smoke run.
const fs = require('fs');
const path = require('path');
const jobsDir = path.resolve(__dirname, '..', '..', 'jobs');
if (fs.existsSync(jobsDir)) {
  for (const f of fs.readdirSync(jobsDir).sort()) if (f.endsWith('.html')) SERVED_PAGES.push('/jobs/' + f);
}

const SUPABASE_STUB = `
(function () {
  function query() {
    return {
      select: function () { return this; },
      insert: function () { return Promise.resolve({ data: null, error: null }); },
      update: function () { return this; },
      delete: function () { return this; },
      eq: function () { return this; },
      order: function () { return this; },
      range: function () { return this; },
      single: function () { return Promise.resolve({ data: null, error: null }); },
      then: function (resolve) { return Promise.resolve({ data: [], error: null, count: 0 }).then(resolve); }
    };
  }
  var fakeSupabase = {
    createClient: function () {
      return {
        auth: {
          getSession: function () { return Promise.resolve({ data: { session: null } }); },
          onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
          signInWithPassword: function () { return Promise.resolve({ data: null, error: null }); },
          signUp: function () { return Promise.resolve({ data: null, error: null }); },
          signOut: function () { return Promise.resolve({ error: null }); },
          resetPasswordForEmail: function () { return Promise.resolve({ error: null }); },
          updateUser: function () { return Promise.resolve({ error: null }); }
        },
        from: function () { return query(); },
        rpc: function () { return Promise.resolve({ data: null, error: null }); }
      };
    }
  };
  // Keep the guest seam stable even after the real, SRI-verified UMD bundle
  // executes. The network resource still loads so CSP + integrity are tested.
  Object.defineProperty(window, 'supabase', {
    configurable: false,
    get: function () { return fakeSupabase; },
    set: function () {}
  });
})();`;

async function isolateExternalServices(page) {
  await page.addInitScript(SUPABASE_STUB);
  await page.route('https://www.googletagmanager.com/**', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.route('**/_vercel/insights/script.js', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: ''
  }));
}

function collectBrowserErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test('all served pages load under the production CSP without browser errors', async ({ browser }) => {
  for (const route of SERVED_PAGES) {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await isolateExternalServices(page);
    const errors = collectBrowserErrors(page);
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response, `${route} should return a response`).not.toBeNull();
    expect(response.status(), `${route} should return HTTP 200`).toBe(200);
    await page.waitForTimeout(50);
    expect(errors, `${route} emitted browser errors`).toEqual([]);
    await page.close();
  }
});

test('guest completes an AFQT practice test and reaches numeric results', async ({ page }) => {
  await isolateExternalServices(page);
  const errors = collectBrowserErrors(page);

  await page.goto('/select-test.html');
  await page.getByLabel('Your Name').fill('Practice Tester');
  await page.locator('.test-type-card[data-type="quick"]').click();
  await expect(page.locator('#startBtn')).toBeEnabled();
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/test-intro\.html$/);
  await expect(page.locator('#questionCount')).toHaveText('55');
  await expect(page.locator('#timeLimit')).toHaveText('122');
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/quiz\.html$/);
  for (let answered = 0; answered < 55; answered++) {
    await page.locator('.answer-option').first().click();
    if (answered === 54) {
      page.once('dialog', (dialog) => dialog.accept());
      await Promise.all([
        page.waitForURL(/results\.html$/),
        page.locator('#nextBtn').click()
      ]);
    } else {
      await page.locator('#nextBtn').click();
    }
  }

  await expect(page.locator('#afqtLabel')).toHaveText('Estimated AFQT Score');
  const score = Number(await page.locator('#afqtScore').textContent());
  expect(Number.isInteger(score)).toBe(true);
  expect(score).toBeGreaterThanOrEqual(1);
  expect(score).toBeLessThanOrEqual(99);
  expect(errors).toEqual([]);
});

test('guest completes the 20-question APT-style predictor and sees a predicted AFQT range', async ({ page }) => {
  await isolateExternalServices(page);
  const errors = collectBrowserErrors(page);

  await page.goto('/select-test.html');
  await page.getByLabel('Your Name').fill('Predictor Tester');
  await page.locator('.test-type-card[data-type="apt"]').click();
  await expect(page.locator('#startBtn')).toHaveText('Start AFQT Predictor');
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/test-intro\.html$/);
  await expect(page.locator('#questionCount')).toHaveText('20');
  await expect(page.locator('#timeLimit')).toHaveText('25');
  await expect(page.locator('#aptNotice')).toBeVisible();
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/quiz\.html$/);
  for (let answered = 0; answered < 20; answered++) {
    await page.locator('.answer-option').first().click();
    if (answered === 19) {
      page.once('dialog', (dialog) => dialog.accept());
      await Promise.all([
        page.waitForURL(/results\.html$/),
        page.locator('#nextBtn').click()
      ]);
    } else {
      await page.locator('#nextBtn').click();
    }
  }

  await expect(page.locator('#afqtLabel')).toHaveText('Predicted AFQT (APT-Style)');
  await expect(page.locator('#afqtPercentile')).toContainText('likely range');
  const score = Number(await page.locator('#afqtScore').textContent());
  expect(score).toBeGreaterThanOrEqual(1);
  expect(score).toBeLessThanOrEqual(99);

  // AFQT-only result: the job options card leads to branch eligibility.
  await expect(page.locator('#jobOptionsCta')).toBeVisible();
  await expect(page.locator('#jobOptionsTitle')).toContainText('branches');
  await page.locator('#jobOptionsCta a').click();
  await expect(page).toHaveURL(/my-options\.html$/);
  await expect(page.locator('.opt-chip')).toHaveCount(5);
  await expect(page.locator('.opt-tab')).toHaveCount(5);
  await expect(page.locator('#optSource')).toContainText('APT-Style AFQT Predictor');
  await page.locator('#goalJob').selectOption('68W');
  await page.locator('#goalForm button').click();
  await expect(page.locator('#goalStatus')).toContainText('Your AFQT estimate ' + score);
  await page.locator('#opt-tab-navy').click();
  await expect(page.locator('#opt-panel-navy')).toBeVisible();
  await expect(page.locator('#opt-panel-army')).toBeHidden();
  expect(errors).toEqual([]);
});

test('score calculator shows job matches for entered standard scores', async ({ page }) => {
  await isolateExternalServices(page);
  const errors = collectBrowserErrors(page);
  await page.goto('/asvab-score-calculator.html');
  for (const [code, v] of [['AR', 55], ['MK', 55], ['WK', 55], ['PC', 55], ['GS', 55], ['EI', 55], ['AS', 55], ['MC', 55]]) {
    await page.locator('#ss' + code).fill(String(v));
  }
  await page.getByRole('button', { name: 'Calculate My Scores' }).click();
  await expect(page.locator('#calcJobs')).toBeVisible();
  await expect(page.locator('#calcJobsView .opt-qualify .opt-job').first()).toBeVisible();
  await page.locator('#calcJobFilter').fill('68W');
  await expect(page.locator('#calcJobsView .opt-job:visible')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('homepage start links skip the chooser and open the matching test intro', async ({ page }) => {
  await isolateExternalServices(page);
  const errors = collectBrowserErrors(page);
  await page.goto('/');
  await expect(page.locator('.hero-start')).toHaveAttribute('href', 'select-test.html');
  await page.locator('a[href="select-test.html?type=apt&start=1"]').click();
  await expect(page).toHaveURL(/test-intro\.html$/);
  const config = await page.evaluate(() => JSON.parse(sessionStorage.getItem('testConfig')));
  expect(config.type).toBe('apt');
  expect(errors).toEqual([]);
});

test('select-test ?type= without start=1 only preselects the card', async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto('/select-test.html?type=apt');
  await expect(page.locator('.test-type-card[data-type="apt"]')).toHaveClass(/selected/);
  await expect(page.locator('.test-type-card[data-type="diagnostic"]')).not.toHaveClass(/selected/);
});

test('my-options without a saved result offers a test and the calculator', async ({ page }) => {
  await isolateExternalServices(page);
  await page.goto('/my-options.html');
  await expect(page.locator('#optEmpty')).toBeVisible();
  await expect(page.locator('#optSummary')).toBeHidden();
});

test('guest diagnostic finishes in 18 questions and yields a personalized mission and an AFQT estimate', async ({ page }) => {
  await isolateExternalServices(page);
  const errors = collectBrowserErrors(page);

  await page.goto('/select-test.html');
  // The name is optional: Start works without one.
  await expect(page.locator('.test-type-card[data-type="diagnostic"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#startBtn')).toBeEnabled();
  await expect(page.locator('#pickerSummary')).toContainText('18 questions in 4 sections, 20 minutes');
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/test-intro\.html$/);
  await expect(page.locator('#questionCount')).toHaveText('18');
  await expect(page.locator('#timeLimit')).toHaveText('20');
  await expect(page.locator('#diagnosticNotice')).toBeVisible();
  await page.locator('#startBtn').click();

  await expect(page).toHaveURL(/quiz\.html$/);
  for (let answered = 0; answered < 18; answered++) {
    await page.locator('.answer-option').first().click();
    if (answered === 17) {
      page.once('dialog', (dialog) => dialog.accept());
      await Promise.all([
        page.waitForURL(/results\.html$/),
        page.locator('#nextBtn').click()
      ]);
    } else {
      await page.locator('#nextBtn').click();
    }
  }

  await expect(page.locator('#afqtLabel')).toHaveText('Estimated AFQT (Diagnostic)');
  await expect(page.locator('#afqtScore')).toHaveText(/^\d+$/);
  await expect(page.locator('#afqtPercentile')).toContainText('Based on 18 questions');
  await expect(page.locator('#missionPanel')).toBeVisible();
  const target = await page.locator('#missionStartBtn').getAttribute('href');
  expect(target).toMatch(/study-guide\.html\?section=/);
  const score = await page.locator('#afqtScore').textContent();
  await page.goto('/');
  await expect(page.locator('#returnLinks')).toContainText('Estimated AFQT ' + score);
  await expect(page.locator('#returnLinks a[href^="study-guide"]')).toHaveAttribute('href', target);
  expect(errors).toEqual([]);
});

test('daily challenge resumes, locks answers and counts one completion per local day on mobile', async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12));
  await page.goto('/');
  await page.locator('.hero-try').click();
  const panel = page.locator('#dailyPanel');
  const first = await panel.locator('p').first().innerText();
  for (let i = 0; i < 5; i++) {
    if (i === 1) {
      await page.reload();
      await page.locator('#dailyStart').click();
    }
    await expect(panel.locator('h3').first()).toContainText((i + 1) + ' / 5');
    await panel.locator('button').first().click();
    await expect(panel.locator('button:disabled')).toHaveCount(4);
    await expect(panel.locator('p')).toHaveCount(2);
    if (i < 4 && i !== 0) await panel.locator('.daily-next').click();
  }
  await expect(page.locator('#dailyStats')).toContainText('1-day streak');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect(await page.evaluate(() => window.dataLayer.filter(x => x[1] === 'daily_complete').length)).toBe(1);
  await page.reload();
  await page.locator('#dailyStart').click();
  await expect(panel.locator('button:disabled')).toHaveCount(4);
  await page.clock.setFixedTime(new Date(2026, 11, 15, 12));
  await page.reload();
  await page.locator('#dailyStart').click();
  await expect(panel.locator('p').first()).not.toHaveText(first);
  await expect(panel.locator('button:enabled')).toHaveCount(4);
  for (let i = 0; i < 5; i++) {
    await panel.locator('button').first().click();
    if (i < 4) await panel.locator('.daily-next').click();
  }
  await expect(page.locator('#dailyStats')).toContainText('2-day streak');
  await expect(page.locator('#dailyStats')).toContainText('Last 2 sets');
  expect(await page.evaluate(() => localStorage.getItem('quizResults'))).toBeNull();
});

test('job goal persists on home and can be cleared without an account', async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/my-options.html');
  await page.locator('#goalJob').selectOption('68W');
  await page.locator('#goalForm button').click();
  await expect(page.locator('#goalStatus')).toContainText('68W');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.goto('/');
  await page.locator('#returnLinks a').filter({ hasText: '68W' }).click();
  await expect(page.locator('#goalJob')).toHaveValue('68W');
  await page.locator('#goalClear').click();
  await page.reload();
  await expect(page.locator('#goalJob')).toHaveValue('');
});

test('picker and intro defer bank, resume keeps the original test and analytics excludes free text', async ({ page }) => {
  await isolateExternalServices(page);
  const bank = [];
  page.on('request', req => { if (req.url().includes('quiz-data.js')) bank.push(req.url()); });
  await page.goto('/select-test.html?type=quick&start=1');
  await expect(page.locator('#questionCount')).toHaveText('55');
  expect(bank).toHaveLength(0);
  await page.locator('#startBtn').click();
  await expect(page.locator('.answer-option').first()).toBeVisible();
  const events = await page.evaluate(() => window.dataLayer.filter(x => x[0] === 'event').map(x => [...x]));
  expect(events.map(x => x[1])).toEqual(['practice_start', 'practice_section_start']);
  expect(events[1][2]).toEqual({ send_to: 'G-194WWZH8T0', test_type: 'afqt', practice_mode: 'timed', practice_section: 'AR' });
  const original = await page.evaluate(() => sessionStorage.getItem('generatedTest'));
  await page.goto('/');
  await page.getByText('Resume your test').click();
  await expect(page.locator('.answer-option').first()).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('generatedTest'))).toBe(original);
  expect(await page.evaluate(() => window.dataLayer.some(x => x[1] === 'practice_start'))).toBe(false);
});

test('phone picker shows all four presets above the start bar and the full plan fits a narrow screen', async ({ page }) => {
  await isolateExternalServices(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/select-test.html');
  await page.evaluate(() => document.fonts.ready);
  const last = page.locator('[data-type="full"]');
  await expect(last).toContainText('2 hr 53 min · 110 questions');
  const box = await last.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual((await page.locator('.start-bar').boundingBox()).y);
  await last.click();
  await page.locator('#startBtn').click();
  await expect(page.locator('#sectionPlanBody tr')).toHaveCount(8);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.locator('#questionCount')).toHaveText('110');
  await expect(page.locator('#timeLimit')).toHaveText('173');
});
