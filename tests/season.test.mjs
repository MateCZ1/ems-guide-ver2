// Vánoční výzdoba: off by default; only the super admin switches it on, then both the public
// website and the intranet page say so (<html data-season="xmas">, season.js does the rest).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, SUPER, makeEnv, login, call } from './support/real-worker.mjs';

const worker = (await import('../_worker.js')).default;
async function page(ctx, cookie, path) {
  const response = await worker.fetch(new Request(`https://ems.test${path}`, { headers: cookie ? { Cookie: cookie } : {} }), ctx.env, { waitUntil() {} });
  return response.text();
}

test('vánoční výzdoba: výchozí vypnutá, zapíná jen super admin, pak ji má veřejný web i intranet', async () => {
  const ctx = makeEnv();
  ctx.env.ASSETS = { fetch: async () => new Response('<!doctype html>\n<html lang="cs">\n<head></head><body><script src="season.js"></script></body></html>', { headers: { 'Content-Type': 'text/html', ETag: '"x"' } }) };
  const admin = await login(ctx, '100', ADMIN);
  const superAdmin = await login(ctx, '101', SUPER);

  assert.equal((await call(ctx, admin, 'GET', '/api/admin/season')).body.season, '', 'výchozí vypnutá');
  assert.doesNotMatch(await page(ctx, null, '/'), /data-season|season\.js/);
  assert.doesNotMatch(await page(ctx, superAdmin, '/intranet'), /data-season/);

  assert.equal((await call(ctx, admin, 'POST', '/api/admin/season', { season: 'xmas' })).status, 403, 'admin ne');
  const on = await call(ctx, superAdmin, 'POST', '/api/admin/season', { season: 'xmas' });
  assert.equal(on.body.season, 'xmas');
  assert.match(await page(ctx, null, '/'), /<html lang="cs" data-season="xmas">[\s\S]*season\.js/);
  assert.match(await page(ctx, superAdmin, '/intranet'), /<html lang="cs" data-season="xmas">/);

  await call(ctx, superAdmin, 'POST', '/api/admin/season', { season: '' });
  assert.doesNotMatch(await page(ctx, null, '/'), /data-season/);
  // the public website's visitors aren't logged in: the script and the snowdrift must load for them
  for (const path of ['/season.js', '/assets/xmas-drift-corner.webp', '/assets/xmas-drift-strip.webp', '/assets/xmas-tree.webp', '/assets/xmas-bauble.webp', '/assets/xmas-gifts.webp']) {
    const response = await worker.fetch(new Request(`https://ems.test${path}`), ctx.env, { waitUntil() {} });
    assert.equal(response.status, 200, path);
  }
  // the texts form of the website can't switch it
  await call(ctx, superAdmin, 'POST', '/api/admin/public/settings', { season: 'xmas' });
  assert.equal((await call(ctx, admin, 'GET', '/api/admin/season')).body.season, '');
});
