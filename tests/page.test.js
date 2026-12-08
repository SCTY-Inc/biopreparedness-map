import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('all local page assets exist', async () => {
  const paths = Array.from(html.matchAll(/(?:src|href)="((?!https?:|#|mailto:)[^"]+)"/g), (match) => match[1]);
  await Promise.all(paths.map((path) => access(new URL(`../${path}`, import.meta.url))));
});

test('interactive page regions expose their accessible controls', () => {
  assert.match(html, /id="resource-open"/);
  assert.match(html, /id="filter-toggle"[^>]*aria-expanded="false"/s);
  assert.match(html, /class="nav-tab active"[^>]*role="tab"/s);
  assert.match(html, /class="content-tab active"[^>]*role="tab"/s);
  assert.match(html, /id="map-loading"[^>]*role="status"/s);
});

test('deploy-sensitive assets use versioned URLs', () => {
  assert.match(html, /href="css\/tailwind\.css\?v=[^"]+"/);
  assert.match(html, /href="css\/site\.css\?v=[^"]+"/);
  assert.match(html, /src="js\/app\.js\?v=[^"]+"/);
});

test('security and cache headers preserve CARTO referer and revalidate data.json', async () => {
  const headers = await readFile(new URL('../_headers', import.meta.url), 'utf8');
  assert.match(headers, /Referrer-Policy:\s*strict-origin-when-cross-origin/);
  assert.match(headers, /\/data\.json[\s\S]*Cache-Control:\s*no-cache/);
  await access(new URL('../robots.txt', import.meta.url));
  await access(new URL('../sitemap.xml', import.meta.url));
});

test('inject-carto-key fails loud in Cloudflare Pages builds when key is missing', () => {
  assert.throws(() => {
    execFileSync(process.execPath, ['scripts/inject-carto-key.mjs'], {
      cwd: new URL('..', import.meta.url),
      env: { ...process.env, CF_PAGES: '1', CARTO_API_KEY: '' },
      stdio: 'pipe',
    });
  });
});
