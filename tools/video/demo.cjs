'use strict';

const fs = require('node:fs');
const { encode, openScene, output, preview, work, withBrowser } = require('./render.cjs');
const installDemoArt = require('./demo-art.js');

// A musical beat is indexed on the main timeline, which stops for the bonus scene.
const fps = 60;
const bpm = 130;
const boostBeat = 66;
const boostFrames = Math.round(8.4 * fps);
const at = (beat) => Math.round((beat * fps * 60) / bpm) + (beat > boostBeat ? boostFrames : 0);
const start = at(boostBeat);
const end = start + boostFrames;
const duration = at(74);
const actions = [
  [0, 'sound'],
  [14, 'pick'],
  [16, 'sakura'],
  [20, 'cam'],
  [24, 'Space'],
  [26, 'Space'],
  [28, 'c'],
  [30, 's1'],
  [33, 's15'],
  [36, 's2'],
  [39, 's3'],
  [42, 'normal'],
  [43, 'c'],
  [47, 'c'],
  [48, 'b'],
  [50, 'full'],
  [53, 'h'],
  [58, 'h'],
  [60, 's2'],
  [boostBeat, 'go'],
  [boostBeat, 'auto'],
  [70, 'normal'],
  [71, 'b'],
].map(([beat, act]) => ({ frame: act === 'auto' ? end : at(beat), act, beat }));

const cfg = {
  fps,
  bpm,
  boostBeat,
  duration,
  start,
  end,
  actions,
};

const controls = {
  sound: '#sound',
  cam: '#cam',
  pick: '#pick',
  sakura: '#choices [data-theme="1"]',
  play: '#play',
  normal: '#normal',
  s1: '[data-n="1"]',
  s15: '[data-n="1.5"]',
  s2: '[data-n="2"]',
  s3: '[data-n="3"]',
  full: '#full',
  go: '#go',
};

async function capture(browser) {
  const page = await openScene(browser, 1088, 612, 1920 / 1088);
  const settings = await page.evaluate(() => RIDE_CONFIG);
  cfg.rideTitle = settings.rideSong;
  cfg.boostTitle = settings.boostSong;
  // Composite only the real HTML controls; the scene clock is sampled later.
  await page.addStyleTag({
    content:
      'html,body{background:transparent!important}' +
      '#sea,#world,#fx,#veil,header{visibility:hidden!important}' +
      '*{transition:none!important;animation:none!important;backdrop-filter:none!important;cursor:none!important;outline:none!important}' +
      'footer{bottom:4.9%}aside{top:5.5%}#choices{background:#102a49fa}',
  });
  const records = [];
  for (const [i, action] of actions.entries()) {
    const { act } = action;
    if (act === 'auto')
      await page.evaluate(() => {
        egg = -1;
        window.controls();
      });
    else if (controls[act]) await page.locator(controls[act]).click();
    else await page.keyboard.press(act);

    if (act === 'sound' || act === 'go') {
      // AAC support depends on the installed browser. The two scores are muxed
      // separately, but a failed playback would leave the music label disabled.
      await page.waitForFunction(
        (extra) => {
          const track = extra ? boostMusic : rideMusic;
          if (track.error) throw Error('浏览器无法解码配乐，请检查音频文件及 AAC 支持');
          return !track.paused && track.currentTime > 0;
        },
        act === 'go',
        { timeout: 10000 }
      );
    }
    if (act === 'full') await page.waitForFunction(() => !!document.fullscreenElement);
    await page.mouse.move(2, 400);
    const state = await page.evaluate((sels) => {
      const rects = {};
      for (const [id, sel] of Object.entries(sels)) {
        const { x, y, width, height } = document.querySelector(sel).getBoundingClientRect();
        if (width > 0)
          rects[id] = [
            (x * 1920) / innerWidth,
            (y * 1080) / innerHeight,
            (width * 1920) / innerWidth,
            (height * 1080) / innerHeight,
          ];
      }
      return {
        theme,
        view,
        sound,
        playing,
        rate,
        mode,
        egg,
        clean: document.body.classList.contains('clean'),
        song: document.querySelector('#sound span').textContent,
        rects,
      };
    }, controls);

    if (!state.sound) throw Error('配乐未开启，请检查应用音频功能');
    if (state.song !== (state.egg >= 0 ? cfg.boostTitle : cfg.rideTitle))
      throw Error('应用显示的曲名与当前示例配乐不匹配，请重新构建单文件应用。');

    const file = 'panel' + i + '.png';
    if (!state.clean)
      await page.screenshot({ path: work(file), omitBackground: true, animations: 'disabled' });
    records.push({ ...action, ...state, file });
  }
  fs.writeFileSync(work('edits.json'), JSON.stringify(cfg, null, 2));
  fs.writeFileSync(work('states.json'), JSON.stringify(records, null, 2));
  await page.close();
  console.log('已采集', records.length, '个界面状态');
  return records;
}

async function demo(browser) {
  const mode = process.argv[2] || 'render';
  if (!['capture', 'render', 'preview', 'proof'].includes(mode))
    throw Error('用法: node demo.cjs [capture|render|preview|proof] [节拍 ...]');
  const records = await capture(browser);
  if (mode === 'capture') return;
  const page = await openScene(browser);
  const data = records.map((s) =>
    s.clean ? null : 'data:image/png;base64,' + fs.readFileSync(work(s.file), 'base64')
  );
  await page.evaluate(installDemoArt, { cfg, records, data });

  async function frame(index, width = 1920) {
    const jpeg = await page.evaluate(([i, w]) => window.movie(i, w), [index, width]);
    return Buffer.from(jpeg, 'base64');
  }
  if (mode === 'preview' || mode === 'proof') {
    const beats = process.argv.slice(3).map(Number);
    if (!beats.length)
      beats.push(2, 7, 9, 15, 19, 21, 25, 29, 31, 34, 40, 45, 49, 52, 55, 62, 65, 66, 68, 72);
    for (const beat of beats) {
      // As in the original cut, numbers above 100 address absolute frame + 100.
      const index = beat > 100 ? Math.round(beat) - 100 : at(beat);
      if (!Number.isFinite(index) || index < 0 || index >= duration)
        throw Error('预览时间超出影片范围');
      fs.writeFileSync(
        preview('demo-' + beat + '.jpg'),
        await frame(index, mode === 'proof' ? 1920 : 960)
      );
    }
    console.log('已导出演示预览', preview());
    return;
  }
  await encode(
    'picture',
    fps,
    duration,
    async (index) => {
      const img = await frame(index);
      if (index === at(6)) fs.writeFileSync(output('太刀虾海边蹬单车 - 封面.jpg'), img);
      return img;
    },
    true
  );
}

withBrowser(demo).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
