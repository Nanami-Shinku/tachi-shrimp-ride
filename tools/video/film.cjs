'use strict';

const fs = require('node:fs');
const { encode, openScene, preview, withBrowser } = require('./render.cjs');
const { clips, fps } = require('./films.json');

// Run this setup in the built application's page. The simulation clock is
// advanced explicitly for each frame, independent of browser rendering speed.
function installCameraCuts(fps) {
  document.body.className = 'clean';
  const out = document.createElement('canvas');
  out.width = 1920;
  out.height = 1080;
  const c = out.getContext('2d', { alpha: false });

  window.mixFrame = (frame, extra) => {
    const t = extra ? 10 : frame / fps;
    const e = extra ? frame / fps : -1;
    view = extra ? 0 : t < 1.55 ? 3 : t < 5.5 ? 0 : t < 8 ? 1 : t < 10.5 ? 2 : 0;
    const next = extra ? 2 : t < 5.5 ? 0 : t < 10.5 ? 1 : 2;
    if (next !== theme) pickTheme(next);
    camera.fov = 27;
    const d = pose(t, e, t * speed, t * tau * 1.1 + 0.16);
    lens(t, e);
    if (!extra) {
      let offset = 0;
      if (view === 1) offset = 0.045 * sin((t - 5.5) * 0.82);
      if (view === 3) offset = 0.08 * (1 - t / 2.25);
      if (view === 0 && t > 11) offset = 0.055 * (t - 11.5);
      camera.fov = 27 * (1 + offset);
      camera.updateProjectionMatrix();
    }

    const clock = extra ? e : t;
    renderScenery(t, e, clock);
    renderer.render(scene, camera);
    fx(t, e, d, clock);
    c.drawImage(seaCanvas, 0, 0, 1920, 1080);
    c.save();
    c.translate(1920, 0);
    c.scale(-1, 1);
    c.drawImage(renderer.domElement, 0, 0, 1920, 1080);
    c.restore();
    c.drawImage(ctx.canvas, 0, 0, 1920, 1080);
    if (!extra && t < 3.9) {
      c.save();
      c.globalAlpha = sat(t / 0.28) * sat((3.9 - t) / 0.45);
      c.translate(99, 144);
      c.rotate(-0.07);
      c.font = 'bold 66px KaiTi, "Noto Serif CJK SC", serif';
      c.shadowColor = '#163778';
      c.shadowBlur = 14;
      c.fillStyle = 'white';
      c.fillText('太刀虾海边蹬单车', 0, 0);
      c.font = '600 23px serif';
      c.fillText('海   風   と   自   転   車', 4, 52);
      c.restore();
    }
    return out.toDataURL('image/jpeg', 0.962).split(',')[1];
  };
}

async function film(browser) {
  const mode = process.argv[2] || 'render';
  if (!['preview', 'render'].includes(mode))
    throw new Error('用法: node film.cjs [preview|render]');
  const page = await openScene(browser);
  await page.evaluate(installCameraCuts, fps);
  for (const clip of clips) {
    async function frame(i) {
      const jpeg = await page.evaluate(
        ([index, extra]) => window.mixFrame(index, extra),
        [i, clip.id === 'bonus']
      );
      const data = Buffer.from(jpeg, 'base64');
      if (clip.stills.includes(i)) fs.writeFileSync(preview(clip.id + '-' + i + '.jpg'), data);
      return data;
    }
    if (mode === 'preview') {
      for (const i of clip.stills) await frame(i);
      console.log('已导出', clip.title, '预览帧');
    } else {
      await encode(clip.id, fps, clip.frames, frame);
    }
  }
}

withBrowser(film).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
