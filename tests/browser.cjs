'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { previewServer } = require('../scripts/serve.cjs');
const { pack } = require('../scripts/pack.cjs');

async function verify(browser, url, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('request', (r) => {
    if (!/^(data:|file:|http:\/\/127\.0\.0\.1:)/.test(r.url()))
      errors.push('External dependency: ' + r.url());
  });
  await page.goto(url);
  assert.deepEqual(errors, []);
  await page.evaluate(() => readyScenes);
  await page.click('#sound');
  const audio = await page.evaluate(() => rideMusic.canPlayType('audio/mp4; codecs="mp4a.40.2"'));
  if (audio) await page.waitForFunction(() => rideMusic.currentTime > 0, null, { timeout: 5000 });
  await page.click('#pick');
  await page.click('#choices [data-theme="1"]');
  assert.equal(await page.innerText('#pick span'), '樱花海湾');
  await page.keyboard.press('b');
  assert.equal(await page.innerText('#pick span'), '花火夜港');
  for (const name of ['人物近景', '侧面全景', '单车特写', '沿海追拍']) {
    await page.keyboard.press('c');
    assert.equal(await page.textContent('#cam span'), name);
  }
  for (const speed of ['1', '1.5', '2', '3']) {
    await page.click('[data-n="' + speed + '"]');
    assert.equal(await page.evaluate(() => rate), Number(speed));
  }
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(() => playing), false);
  await page.keyboard.press('Space');
  await page.click('#go');
  assert.equal(await page.isDisabled('#go'), true);
  if (audio) await page.waitForFunction(() => !boostMusic.paused && rideMusic.paused);
  await page.keyboard.press('Escape');
  assert.equal(await page.isEnabled('#go'), true);
  await page.click('#go');
  // Seek the deterministic pose function, then let the player finish the last frames.
  const states = await page.evaluate(() => {
    const results = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((e) =>
      pose(time, e, time * speed, time * tau * 1.1 + 0.16)
    );
    egg = duration - 0.08;
    return { results, target: RIDE_CONFIG.effortCm / 100, meshes: renderer.info.render.calls };
  });
  assert.ok(states.meshes > 0);
  assert.ok(states.results.every((v, i, a) => i === 0 || v >= a[i - 1]));
  assert.equal(states.results.at(-1), states.target);
  await page.waitForFunction(() => egg < 0);
  assert.equal(await page.evaluate(() => rate), 3);
  if (audio) await page.waitForFunction(() => !rideMusic.paused && boostMusic.paused);
  await page.click('#normal');
  assert.equal(await page.evaluate(() => rate), 1);
  await page.keyboard.press('h');
  assert.equal(await page.isVisible('footer'), false);
  await page.keyboard.press('h');
  assert.equal(await page.isVisible('footer'), true);
  assert.deepEqual(errors, []);
  console.log(
    'PASS',
    mobile ? 'mobile' : 'desktop',
    new URL(url).protocol,
    audio ? 'audio checked' : 'browser lacks AAC'
  );
  await page.close();
}
async function run() {
  const options = { headless: true, args: ['--enable-unsafe-swiftshader'] };
  const browser = await chromium
    .launch({ ...options, channel: 'chrome' })
    .catch(() => chromium.launch(options));
  const app = previewServer();
  try {
    const bundle = pack();
    await new Promise((res) => app.listen(0, '127.0.0.1', res));
    await verify(browser, 'http://127.0.0.1:' + app.address().port + '/', false);
    await verify(browser, pathToFileURL(bundle).href, true);
    await verify(browser, pathToFileURL(path.resolve(__dirname, '../index.html')).href, false);
  } finally {
    app.close();
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
