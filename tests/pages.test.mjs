// What Google and visitors rely on: links that work, one clear title per page, and a sitemap that matches the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), pub = join(root, 'public');
const read = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const file = path => join(pub, path.endsWith('/') ? `${path}index.html` : extname(path) ? path : `${path}.html`);
const paths = [...read(join(pub, 'sitemap.xml')).matchAll(/<loc>https:\/\/adillu\.com([^<]*)<\/loc>/g)].map(m => m[1]);
const one = (html, re, what) => { const all = [...html.matchAll(re)]; assert.equal(all.length, 1, `${what}: found ${all.length}`); return all[0][1]; };

test('the pages in public match tools/pages.mjs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'adillu-'));
  try {
    execFileSync(process.execPath, [join(root, 'tools/pages.mjs'), dir]);
    for (const p of [...paths.filter(p => p !== '/' && p !== '/privacy').map(p => `${p}.html`), 'sitemap.xml', '404.html']) assert.equal(read(join(pub, p)), read(join(dir, p)), `${p} is out of date. Run: node tools/pages.mjs`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('each listed page has its own title, description, heading and address', () => {
  assert.ok(paths.length >= 10);
  const titles = new Set(), blurbs = new Set();
  for (const p of paths) {
    const html = read(file(p)), title = one(html, /<title>([^<]+)<\/title>/g, `${p} title`), blurb = one(html, /<meta name="description" content="([^"]+)"/g, `${p} description`);
    one(html, /<h1[^>]*>([\s\S]*?)<\/h1>/g, `${p} h1`);
    assert.equal(one(html, /<link rel="canonical" href="([^"]+)"/g, `${p} canonical`), `https://adillu.com${p}`);
    assert.doesNotMatch(html, /noindex/, p);
    assert.ok(title.length <= 72, `${p} title is ${title.length} letters`);
    assert.ok(blurb.length <= 165, `${p} description is ${blurb.length} letters`);
    titles.add(title); blurbs.add(blurb);
    for (const [, j] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.ok(JSON.parse(j)['@context']);
  }
  assert.equal(titles.size, paths.length); assert.equal(blurbs.size, paths.length);
});
test('every link and file on the pages exists', () => {
  for (const p of [...paths, '/404', '/mobile']) for (const [, to] of read(file(p)).matchAll(/(?:href|src|poster|data-src)="(\/[^"#?]*)/g)) assert.ok(existsSync(file(to)), `${p} points to missing ${to}`);
});
test('each film has a page Google can read as a video', async () => {
  const { films } = await import('../public/js/films.js');
  for (const f of films) {
    assert.ok(paths.includes(f.page), `${f.id} is not in the sitemap`);
    const html = read(file(f.page)), video = [...html.matchAll(/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(x => x['@type'] === 'VideoObject');
    for (const k of ['name', 'description', 'thumbnailUrl', 'uploadDate', 'duration', 'contentUrl']) assert.ok(video[k], `${f.id} ${k}`);
    assert.match(video.uploadDate, /^\d{4}-\d\d-\d\dT[\d:]+[+-]\d\d:\d\d$/);
    for (const u of [video.contentUrl, ...video.thumbnailUrl]) assert.ok(existsSync(file(new URL(u).pathname)), u);
  }
});
test('each mobile film has a vertical poster and a fast-start video', async () => {
  const { mobileFilms } = await import('../public/js/films.js');
  for (const f of mobileFilms) {
    const base = f.media || f.id;
    const mp4 = join(pub, `media/${base}-mobile.mp4`), poster = join(pub, (f.poster || `/media/${base}-mobile.webp`).replace(/^\//, ''));
    assert.ok(existsSync(mp4), `${f.id} has no vertical video`);
    assert.ok(existsSync(poster), `${f.id} has no vertical poster`);
    const bytes = readFileSync(mp4), order = [];
    for (let at = 0; at + 8 <= bytes.length && order.length < 2;) {
      let size = bytes.readUInt32BE(at);
      const type = bytes.toString('latin1', at + 4, at + 8);
      if (size === 1) size = Number(bytes.readBigUInt64BE(at + 8));
      if (size < 8 || at + size > bytes.length) break;
      if (type === 'moov' || type === 'mdat') order.push(type);
      at += size;
    }
    assert.deepEqual(order, ['moov', 'mdat'], `${base}-mobile.mp4 must put moov before mdat (+faststart)`);
  }
});
test('other addresses forward to adillu.com, home page included', () => {
  const { redirects } = JSON.parse(read(join(root, 'vercel.json')));
  for (const host of ['www.adillu.com', 'adillu.vercel.app']) {
    const r = redirects.find(x => x.has[0].value === host);
    // "/:path*" looks right but Vercel does not apply it to "/".
    assert.equal(r.source, '/(.*)'); assert.equal(r.destination, 'https://adillu.com/$1'); assert.equal(r.permanent, true);
  }
});
