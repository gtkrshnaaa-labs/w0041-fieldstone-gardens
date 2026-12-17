const fs = require('node:fs');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const ROOT = path.resolve(__dirname, '../..');
const PROJECTS = ['hollow-lane-courtyard', 'meadow-house', 'slate-and-fern', 'rose-wall-garden', 'kitchen-terrace', 'dry-stone-retreat'];
const POSTS = ['why-we-build-walls-without-mortar', 'planting-for-the-fourth-year', 'what-a-garden-survey-actually-measures'];

async function imagesLoaded(page) {
  await page.evaluate(() => { document.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }); });
  await expect.poll(() => page.$$eval('img', (imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)), { timeout: 7000 }).toBe(true);
}

test('home renders forest hero, statement, projects, services, palette, journal, and CTA', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('Gardens with');
  await expect(page.locator('.hero-facts div')).toHaveCount(3);
  await expect(page.locator('.project-row')).toHaveCount(3);
  await expect(page.locator('.svc-mini li')).toHaveCount(4);
  await expect(page.locator('.swatch')).toHaveCount(5);
  await expect(page.locator('.journal-teaser')).toHaveCount(2);
  await imagesLoaded(page);
  expect(errors).toEqual([]);
});

test('project filters show matching garden types and reset', async ({ page }) => {
  await page.goto('/pages/projects.html');
  await expect(page.locator('.project-card')).toHaveCount(6);
  await page.locator('[data-proj-filter="Courtyard"]').click();
  await expect(page.locator('.project-card:not([hidden])')).toHaveCount(2);
  await expect(page.locator('#proj-count')).toHaveText('Showing 2 of 6 projects');
  await page.locator('[data-proj-filter="Family garden"]').click();
  await expect(page.locator('.project-card:not([hidden])')).toHaveCount(2);
  await page.locator('[data-proj-filter="Meadow"]').click();
  await expect(page.locator('.project-card:not([hidden])')).toHaveCount(1);
  await page.locator('[data-proj-filter="All"]').click();
  await expect(page.locator('.project-card:not([hidden])')).toHaveCount(6);
});

test('project detail page renders narrative, materials, next link, and estimate link', async ({ page }) => {
  await page.goto('/pages/projects/hollow-lane-courtyard.html');
  await expect(page.locator('h1')).toHaveText('Hollow Lane Courtyard');
  await expect(page.locator('.project-narrative section')).toHaveCount(3);
  await expect(page.locator('.project-quote')).toBeVisible();
  await expect(page.locator('.materials-box li')).toHaveCount(5);
  await expect(page.locator('.project-aside a.btn').first()).toHaveAttribute('href', 'pages/estimate.html?type=courtyard');
  await expect(page.locator('.project-next a').first()).toHaveAttribute('href', 'pages/projects/meadow-house.html');
  await imagesLoaded(page);
});

test('estimate builder updates range and timeline for type, size, finish, and scope', async ({ page }) => {
  await page.goto('/pages/estimate.html');
  await expect(page.locator('#est-type-name')).toHaveText('Courtyard');
  await expect(page.locator('#est-range')).toHaveText('£14,200 - £17,700');
  await expect(page.locator('#est-sum-weeks')).toHaveText('6 to 8 weeks');
  await page.locator('#est-type').selectOption('meadow');
  await page.locator('#est-size').fill('160');
  await page.locator('input[name="finish"][value="standard"]').check();
  await page.locator('input[name="scope"][value="Planting scheme"]').uncheck();
  await page.locator('input[name="scope"][value="Garden lighting"]').check();
  await page.locator('input[name="scope"][value="Meadow seeding"]').check();
  await expect(page.locator('#est-size-output')).toHaveText('160 sq m');
  await expect(page.locator('#est-type-name')).toHaveText('Meadow');
  await expect(page.locator('#est-sum-finish')).toHaveText('Standard');
  await expect(page.locator('#est-sum-scope')).toHaveText('Garden lighting, Meadow seeding');
  await expect(page.locator('#est-range')).toHaveText('£16,400 - £20,400');
  await expect(page.locator('#est-sum-weeks')).toHaveText('9 to 11 weeks');
});

test('estimate builder validates scope and contact then persists confirmation', async ({ page }) => {
  await page.goto('/pages/estimate.html');
  await page.locator('.estimate-summary button[type="submit"]').click();
  await expect(page.locator('#estimate-result')).toBeHidden();
  await expect(page.locator('#est-status')).toContainText('name and a valid email');
  await page.locator('#est-name').fill('Ruth Maple');
  await page.locator('#est-email').fill('ruth@example.com');
  await page.locator('input[name="scope"][value="Planting scheme"]').uncheck();
  await page.locator('.estimate-summary button[type="submit"]').click();
  await expect(page.locator('#estimate-result')).toBeHidden();
  await expect(page.locator('#est-status')).toContainText('at least one scope item');
  await page.locator('input[name="scope"][value="Planting scheme"]').check();
  await page.locator('#est-type').selectOption('terrace');
  await page.locator('.estimate-summary button[type="submit"]').click();
  await expect(page.locator('#estimate-result')).toBeVisible();
  await expect(page.locator('#estimate-result')).toContainText('Ruth Maple');
  await expect(page.locator('#estimate-result')).toContainText('Terrace');
  await expect(page.locator('#estimate-result')).toContainText('£');
  await expect(page.locator('#estimate-result')).toContainText('FG-2026-');
  await page.reload();
  await expect(page.locator('#estimate-result')).toBeVisible();
  await expect(page.locator('#estimate-result')).toContainText('Ruth Maple');
});

test('type query parameter preselects the estimate garden type', async ({ page }) => {
  await page.goto('/pages/estimate.html?type=meadow');
  await expect(page.locator('#est-type')).toHaveValue('meadow');
  await expect(page.locator('#est-type-name')).toHaveText('Meadow');
  await expect(page.locator('#est-range')).toHaveText('£9,100 - £11,300');
  await page.goto('/pages/projects/meadow-house.html');
  await expect(page.locator('.project-aside a.btn').first()).toHaveAttribute('href', 'pages/estimate.html?type=meadow');
});

test('services page lists four services, five process phases, and material palette', async ({ page }) => {
  await page.goto('/pages/services.html');
  await expect(page.locator('.svc-row')).toHaveCount(4);
  await expect(page.locator('.svc-row').first().locator('.svc-fee')).toContainText('£1,800');
  await expect(page.locator('.process-grid li')).toHaveCount(5);
  await expect(page.locator('.swatch')).toHaveCount(5);
});

test('journal index and article render complete content', async ({ page }) => {
  await page.goto('/pages/journal.html');
  await expect(page.locator('.journal-row')).toHaveCount(3);
  await page.goto('/pages/journal/planting-for-the-fourth-year.html');
  await expect(page.locator('h1')).toHaveText('Planting for the fourth year');
  await expect(page.locator('.article-prose p')).toHaveCount(2);
  await expect(page.locator('.article-prose blockquote')).toBeVisible();
  await expect(page.locator('.article-aside a.btn')).toHaveAttribute('href', 'pages/services.html');
  await imagesLoaded(page);
});

test('all routes render and internal links resolve', async ({ page }) => {
  const routes = ['index.html', 'pages/projects.html', 'pages/services.html', 'pages/estimate.html', 'pages/journal.html', ...PROJECTS.map((slug) => `pages/projects/${slug}.html`), ...POSTS.map((slug) => `pages/journal/${slug}.html`)];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of routes) {
    await page.goto('/' + (route === 'index.html' ? '' : route));
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.title()).not.toBe('');
    await expect(page.locator('.site-footer a[href="https://github.com/gtkrshnaaa"]')).toBeVisible();
    const links = await page.$$eval('a[href]', (nodes) => nodes.map((n) => ({ raw: n.getAttribute('href'), absolute: n.href })));
    for (const link of links) {
      if (!link.raw || link.raw.startsWith('#') || link.raw.startsWith('mailto:')) continue;
      const resolved = new URL(link.absolute);
      if (resolved.origin !== new URL(page.url()).origin) continue;
      const local = path.join(ROOT, decodeURIComponent(resolved.pathname));
      expect(fs.existsSync(local), `broken link ${link.raw} on ${route}`).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

test('responsive layouts avoid overflow and axe checks pass', async ({ page }) => {
  test.setTimeout(90000);
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1280, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const route of ['/', '/pages/projects.html', '/pages/services.html', '/pages/estimate.html']) {
      await page.goto(route);
      await imagesLoaded(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow on ${route} at ${viewport.width}px`).toBeLessThanOrEqual(1);
    }
  }
  const routes = ['/', '/pages/projects.html', '/pages/projects/hollow-lane-courtyard.html', '/pages/services.html', '/pages/estimate.html', '/pages/journal.html', '/pages/journal/why-we-build-walls-without-mortar.html'];
  for (const route of routes) {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
    expect(results.violations, `axe violations on ${route}: ${JSON.stringify(results.violations.map((v) => v.id))}`).toEqual([]);
  }
  await page.goto('/pages/estimate.html');
  await page.locator('#est-name').fill('Ruth Maple');
  await page.locator('#est-email').fill('ruth@example.com');
  await page.locator('.estimate-summary button[type="submit"]').click();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  expect(results.violations, `axe estimate confirmation: ${JSON.stringify(results.violations.map((v) => v.id))}`).toEqual([]);
});
