import { test, expect, type Page } from '@playwright/test';
import { site } from '../src/config/site';

const collectProblems = (page: Page) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  return problems;
};

const openModal = async (page: Page) => {
  await page.getByRole('button', { name: 'Click to Get Script' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.locator('.modal__wrap')).toHaveCSS('opacity', '1');
  return dialog;
};

test.describe('page content', () => {
  test('loads with exact copy, real assets and no errors', async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto('/', { waitUntil: 'networkidle' });

    const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
    expect(h1).toBe('Thanks for Trusting Anza');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/Thanks for Trusting\s+Anza/);

    await expect(page.locator('h2.game-title')).toHaveText('Anime Pixel Legends');
    await expect(page.getByRole('button', { name: 'Click to Get Script' })).toBeVisible();

    const logo = page.locator('.brand__logo');
    await expect(logo).toBeVisible();
    const logoInfo = await logo.evaluate((img: HTMLImageElement) => ({ ok: img.complete && img.naturalWidth > 0, src: img.currentSrc }));
    expect(logoInfo.ok).toBe(true);
    expect(logoInfo.src).toMatch(/anza-logo.*\.webp$/);

    const thumb = page.locator('.showcase__img');
    const t = await thumb.evaluate(async (img: HTMLImageElement) => {
      const r = img.getBoundingClientRect();
      // naturalWidth is density-corrected under srcset, so read the real file dimensions
      const probe = new Image();
      probe.src = img.currentSrc;
      await probe.decode();
      return { fw: probe.naturalWidth, fh: probe.naturalHeight, ratio: r.width / r.height, src: img.currentSrc };
    });
    expect(t.src).toMatch(/game-thumbnail(-480)?-[\w-]+\.webp$/);
    expect(Math.abs(t.fw / t.fh - 768 / 432)).toBeLessThan(0.01); // the file keeps the original proportions
    expect(Math.abs(t.ratio - 768 / 432)).toBeLessThan(0.01); // and it is not stretched on screen

    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', /favicon/);
    await page.waitForTimeout(2500); // let the entrance finish
    expect(problems).toEqual([]);
  });

  test('logo returns to the top', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForFunction(() => window.scrollY > 0);
    await page.locator('.brand').click();
    await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 3000 });
    expect(page.url()).not.toContain('#');
  });
});

test.describe('script modal', () => {
  test('shows the configured script as plain text, highlighted', async ({ page }) => {
    await page.goto('/');
    await openModal(page);
    await expect(page.locator('.modal__title')).toHaveText(site.gameTitle);
    await expect(page.locator('.modal__kind')).toHaveText('Lua script');
    const text = await page.locator('[data-script]').evaluate((el) => el.textContent);
    expect(text).toBe(site.luaScript);
    expect(await page.locator('[data-script] .tok-keyword').count()).toBeGreaterThan(0);
  });

  test('closes with the close button, Escape and an outside click; focus returns', async ({ page }) => {
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Click to Get Script' });

    for (const how of ['button', 'escape', 'outside'] as const) {
      const dialog = await openModal(page);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
      if (how === 'button') await page.getByRole('button', { name: 'Close' }).click();
      if (how === 'escape') await page.keyboard.press('Escape');
      if (how === 'outside') await page.mouse.click(8, 8);
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
    }
  });

  test('traps keyboard focus inside the modal', async ({ page }) => {
    await page.goto('/');
    await openModal(page);
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => ({
        inside: !!document.activeElement?.closest('#script-modal'),
        id: document.activeElement?.className ?? '',
      }));
      expect(info.inside).toBe(true);
      seen.add(info.id);
    }
    expect(seen.size).toBe(3); // close, code block, copy
  });

  test('copies the exact configured string and confirms it', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard read permission is only grantable in Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await openModal(page);
    const copy = page.locator('[data-copy]');
    await copy.click();
    await expect(copy).toHaveText('Copied!');
    await expect(copy).toHaveClass(/is-copied/);
    await expect(page.getByRole('status')).toHaveText('Script copied to clipboard');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toBe(site.luaScript);
    await expect(copy).toHaveText('Copy Script', { timeout: 4000 });
  });

  test('does not claim success when copying fails', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
      document.execCommand = () => false;
    });
    await page.goto('/');
    await openModal(page);
    const copy = page.locator('[data-copy]');
    await copy.click();
    await expect(page.locator('[data-fallback]')).toBeVisible();
    await expect(copy).toHaveText('Copy Script');
    await expect(copy).not.toHaveClass(/is-copied/);
    await expect(page.getByRole('status')).toHaveText('');
    const selected = await page.evaluate(() => window.getSelection()?.toString());
    expect(selected).toBe(await page.evaluate(() => document.querySelector('[data-script]')!.textContent));
  });

  test('a very long script does not break the layout', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await openModal(page);
    await page.locator('[data-script]').evaluate((el) => {
      el.textContent = 'loadstring(game:HttpGet("https://example.com/' + 'x'.repeat(3000) + '"))()\n'.repeat(3);
    });
    const r = await page.evaluate(() => {
      const panel = document.querySelector('.modal__panel')!.getBoundingClientRect();
      return { right: panel.right, vw: window.innerWidth, docOverflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    expect(r.right).toBeLessThanOrEqual(r.vw);
    expect(r.docOverflow).toBeLessThanOrEqual(0);
  });
});

test.describe('keyboard', () => {
  test('skip link, logo and action are reachable; Enter opens the modal', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit skips links on Tab unless the OS setting is on');
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.brand')).toBeFocused();
    await page.keyboard.press('Tab');
    const trigger = page.getByRole('button', { name: 'Click to Get Script' });
    await expect(trigger).toBeFocused();
    const outline = await trigger.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
});

test.describe('responsive', () => {
  for (const width of [320, 390, 768, 1024, 1280, 1440, 1920, 2560]) {
    test(`no horizontal overflow, nothing clipped at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.waitForTimeout(2200);
      const m = await page.evaluate(() => {
        const brand = document.querySelector('.welcome__brand')!;
        const mask = brand.parentElement!;
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          brandFits: brand.getBoundingClientRect().right <= mask.getBoundingClientRect().right + 1,
          ctaHeight: document.querySelector('.cta')!.getBoundingClientRect().height,
        };
      });
      expect(m.overflow).toBeLessThanOrEqual(0);
      expect(m.brandFits).toBe(true);
      expect(m.ctaHeight).toBeGreaterThanOrEqual(44);
    });
  }

  test('mobile modal stacks the copy button under the code', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await openModal(page);
    const code = await page.locator('.code').boundingBox();
    const copy = await page.locator('[data-copy]').boundingBox();
    expect(copy!.y).toBeGreaterThan(code!.y + code!.height - 1);
  });

  test('desktop modal places the copy button beside the code', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await openModal(page);
    const code = await page.locator('.code').boundingBox();
    const copy = await page.locator('[data-copy]').boundingBox();
    expect(copy!.x).toBeGreaterThan(code!.x + code!.width - 1);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('content is fully visible immediately and the pointer tilt is off', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.classList.contains('is-entering'))).toBe(false);
    for (const sel of ['.welcome__brand', '.showcase', '.cta-row', '.game-title__text']) {
      await expect(page.locator(sel)).toHaveCSS('opacity', '1');
    }
    await page.mouse.move(900, 400);
    await page.mouse.move(1000, 450);
    const transform = await page.locator('.showcase__tilt').evaluate((el) => getComputedStyle(el).transform);
    expect(transform).toBe('none');
    await openModal(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
