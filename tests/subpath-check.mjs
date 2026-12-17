/**
 * Serves ./dist the way GitHub Pages does, at both
 *   http://localhost:4180/            (USERNAME.github.io)
 *   http://localhost:4180/anza/       (USERNAME.github.io/REPOSITORY/)
 * and checks that every asset loads and the page works in both places.
 *
 * Usage: npm run build && npm run test:subpath
 * Optional: PW_CHROMIUM_PATH=/path/to/chrome npm run test:subpath
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain',
};

const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.startsWith('/anza/')) path = path.slice('/anza'.length);
  else if (path === '/anza') { res.writeHead(301, { Location: '/anza/' }); return res.end(); }
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(dist, path));
  if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
  try {
    await stat(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end('not found');
  }
});
await new Promise((r) => server.listen(4180, r));

const exe = process.env.PW_CHROMIUM_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {});
let failed = false;

for (const base of ['http://localhost:4180/', 'http://localhost:4180/anza/']) {
  const page = await browser.newPage();
  const problems = [];
  const loaded = [];
  page.on('response', (r) => (r.status() >= 400 ? problems.push(`${r.status()} ${r.url()}`) : loaded.push(r.url())));
  page.on('requestfailed', (r) => problems.push(`failed ${r.url()}`));
  page.on('pageerror', (e) => problems.push(`error ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console ${m.text()}`));
  await page.goto(base, { waitUntil: 'networkidle' });

  const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim();
  const thumbOk = await page.locator('.showcase__img').evaluate(async (i) => {
    const probe = new Image(); probe.src = i.currentSrc; await probe.decode();
    return i.complete && probe.naturalWidth > 0 && Math.abs(probe.naturalWidth / probe.naturalHeight - 16 / 9) < 0.01;
  });
  const icon = await page.evaluate(() => new URL(document.querySelector('link[rel=icon]').getAttribute('href'), location.href).href);
  const iconRes = await page.request.get(icon);
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  const ogRes = await page.request.get(new URL(og, base).href);
  await page.getByRole('button', { name: 'Click to Get Script' }).click();
  const modalOpen = await page.getByRole('dialog').isVisible();
  const outside = loaded.filter((u) => !u.startsWith(base));

  const ok = h1 === 'Thanks for Trusting Anza' && thumbOk && iconRes.ok() && ogRes.ok() && modalOpen && !problems.length && !outside.length;
  failed ||= !ok;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${base}`);
  console.log(`      requests: ${loaded.length} loaded, ${problems.length} problems, ${outside.length} outside base`);
  console.log(`      h1="${h1}" thumbnail=${thumbOk} favicon=${iconRes.status()} og-image=${ogRes.status()} modal=${modalOpen}`);
  problems.forEach((p) => console.log(`      ! ${p}`));
  outside.forEach((u) => console.log(`      ! outside base: ${u}`));
  await page.close();
}

await browser.close();
server.close();
process.exit(failed ? 1 : 0);
