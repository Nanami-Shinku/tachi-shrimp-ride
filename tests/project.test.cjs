'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { Script } = require('node:vm');
const { pack } = require('../scripts/pack.cjs');
const { previewServer } = require('../scripts/serve.cjs');
const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('entry points use only bundled browser dependencies', () => {
  const page = read('index.html');
  const files = Array.from(page.matchAll(/(?:src|href)="(.*?)"/g), (m) => m[1]).filter(
    (x) => !x.startsWith('data:')
  );
  assert.ok(files.includes('src/ride.js') && files.includes('src/control.js'));
  for (const file of files) {
    assert.doesNotMatch(file, /^([\\/.]|https?:)/i);
    assert.ok(fs.existsSync(path.join(root, file)), file);
    if (file.endsWith('.js')) new Script(read(file), { filename: file });
  }
});

test('single-file export embeds three backdrops, both demo tracks, CSS, JS and license notices', () => {
  const file = fs.readFileSync(pack(), 'utf8');
  assert.equal(file.match(/data:image\/png;base64,/g)?.length, 3);
  assert.equal(file.match(/data:audio\/mp4;base64,/g)?.length, 2);
  assert.doesNotMatch(file, /<script\s+src=|<link\s+rel="stylesheet"|<audio[^>]+src="(?!data:)/);
  assert.match(file, /Three\.js Authors/i);
  assert.ok(file.includes('Tachi Shrimp Ride contributors'));
  for (let track of ['ride', 'boost']) {
    const bytes = fs.readFileSync(path.join(root, 'assets/audio', track + '.m4a'));
    assert.ok(file.includes(bytes.toString('base64')));
  }
});

test('preview serves web files, supports audio seeking and keeps local music private', async (t) => {
  const app = previewServer();
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  const url = 'http://127.0.0.1:' + app.address().port;
  assert.match(await (await fetch(url)).text(), /太刀虾海边蹬单车/);
  const r = await fetch(url + '/assets/audio/ride.m4a', { headers: { range: 'bytes=4-7' } });
  assert.equal(r.status, 206);
  assert.equal(await r.text(), 'ftyp');
  for (const file of [
    '/.git/config',
    '/local/audio/ride.m4a',
    '/package.json',
    '/src/missing.js',
  ]) {
    assert.equal((await fetch(url + file)).status, 404);
  }
});

test('document links and images point to files in this repository', () => {
  for (let file of [
    'README.md',
    'CONTRIBUTING.md',
    'THIRD_PARTY_NOTICES.md',
    'tools/video/README.md',
    'tools/blender/README.md',
  ]) {
    for (const m of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      const target = m[1].split('#')[0];
      if (!target || /^https?:/.test(target)) continue;
      const local = path.resolve(root, path.dirname(file), decodeURIComponent(target));
      assert.ok(local.startsWith(root + path.sep) && fs.existsSync(local), file + ' -> ' + target);
    }
  }
});
