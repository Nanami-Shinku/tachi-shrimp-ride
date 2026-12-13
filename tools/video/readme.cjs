// Render the silent, looping README preview from the same WebGL animation as the app.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { withBrowser, openScene } = require('./render.cjs');
const images = path.join(__dirname, '../../docs/images');
async function preview(browser) {
  const page = await openScene(browser, 800, 450);
  await page.evaluate(() => {
    document.body.classList.add('clean');
  });
  const frames = [];
  for (let i = 0; i < 90; i++) {
    await page.evaluate((i) => {
      const themeId = Math.floor(i / 30);
      if (theme !== themeId) pickTheme(themeId);
      view = [0, 1, 2][themeId];
      const t = [0.66, 0.65, 0.19][themeId] + (i % 30) / 15;
      render(t, -1, t);
    }, i);
    const frame = await page.screenshot({ type: 'jpeg', quality: 94 });
    frames.push(frame);
  }
  const cmd = spawnSync(
    process.env.FFM || 'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      '15',
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libwebp_anim',
      '-quality',
      '72',
      '-loop',
      '0',
      path.join(images, 'ride.webp'),
    ],
    { input: Buffer.concat(frames), windowsHide: true }
  );
  if (cmd.error) throw cmd.error;
  if (cmd.status) throw Error(cmd.stderr.toString());
  for (let [file, place, t] of [
    ['coast', 0, 2.15],
    ['sakura', 1, 1.67],
    ['harbor', 2, 0.98],
    ['turtle', 2, 6.99],
  ]) {
    await page.evaluate(
      ({ file, place, t }) => {
        view = 0;
        pickTheme(place);
        if (file === 'turtle') render(10, t, t);
        else render(t);
      },
      { file, place, t }
    );
    await page.screenshot({ path: path.join(images, file + '.jpg'), quality: 95 });
  }
}
withBrowser(preview).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
