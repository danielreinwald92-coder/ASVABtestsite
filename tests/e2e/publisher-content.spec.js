const { test, expect } = require('@playwright/test');

test('complete lessons and publisher contact remain available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/study-guide.html');
  const directory = page.getByRole('region', { name: 'Read the full lessons' });
  await expect(directory).toBeVisible();
  await expect(directory.getByRole('link')).toHaveCount(8);
  await directory.getByRole('link', { name: 'Arithmetic Reasoning: solve the word problem' }).click();
  await expect(page).toHaveURL(/asvab-arithmetic-reasoning.html$/);
  await expect(page.getByRole('heading', { name: 'Arithmetic Reasoning Lessons', exact: true })).toBeVisible();
  await page.locator('footer').getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page).toHaveURL(/about.html#contact$/);
  await expect(page.getByRole('heading', { name: 'Contact and corrections' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'support@missionasvab.org', exact: true })).toHaveAttribute('href', 'mailto:support@missionasvab.org');
  await context.close();
});

test('job score examples and preparation are readable on a narrow screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/jobs/navy-aecf-advanced-electronics-computer-field-et-fc.html');
  await expect(page.locator('.job-examples')).toContainText('50 + 2 x 50 + 50 = 200');
  await expect(page.locator('.job-score-reading')).toContainText('meet every condition in one complete path');
  await expect(page.locator('.job-preparation')).toContainText('algebra');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await context.close();
});
