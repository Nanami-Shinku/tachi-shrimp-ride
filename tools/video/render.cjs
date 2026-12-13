'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const entry = path.join(root, 'dist', 'tachi-shrimp-ride.html');
const output = (...names) => path.join(root, 'dist', 'video', ...names);
const work = (...names) => output('_work', ...names);
const preview = (...names) => output('preview', ...names);

async function withBrowser(render) {
  if (!fs.existsSync(entry)) throw new Error('先构建单文件应用，再运行视频工具。缺少 ' + entry);
  for (const dir of [work(), preview()]) fs.mkdirSync(dir, { recursive: true });
  const options = {
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  };
  let browser;
  try {
    browser = await chromium.launch({ ...options, channel: 'chrome' });
  } catch (err) {
    console.warn('未能启动 Chrome，将尝试 Playwright Chromium。', err.message);
    browser = await chromium.launch(options);
  }
  try {
    await render(browser);
  } finally {
    await browser.close();
  }
}

async function openScene(browser, width = 1920, height = 1080, deviceScaleFactor = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  let pageError;
  page.on('pageerror', (err) => {
    pageError ||= err;
    console.error(err);
    process.exitCode = 1;
  });
  await page.goto(pathToFileURL(entry).href);
  if (pageError) throw pageError;
  await page.evaluate(async () => {
    manual = true;
    await readyScenes;
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
  return page;
}

// The frame generator is consumed with stream backpressure, so a slow encoder
// doesn't queue hundreds of uncompressed frames. Check the encoder's exit code
// before replacing a previous render.
async function encode(name, fps, count, jpeg, demo = false) {
  const temporary = work(name + '.partial.mp4');
  const color = demo
    ? [
        '-vf',
        'scale=1920:1080:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
        '-profile:v',
        'high',
        '-level:v',
        '4.2',
        '-maxrate',
        '24M',
        '-bufsize',
        '48M',
        '-g',
        String(fps * 2),
        '-color_range',
        'tv',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
      ]
    : ['-pix_fmt', 'yuv420p'];
  const proc = spawn(
    process.env.FFM || 'ffmpeg',
    [
      '-hide_banner',
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-threads',
      '8',
      '-crf',
      demo ? '16' : '15',
      ...color,
      '-movflags',
      '+faststart',
      temporary,
    ],
    { windowsHide: true, stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const finished = new Promise((resolve, reject) => {
    proc.once('error', reject);
    proc.once('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error('FFmpeg 未成功生成 ' + name + '，退出码 ' + code));
    });
  });
  async function* frames() {
    for (let i = 0; i < count; i++) {
      if (i % (2 * fps) === 0) console.log(name, i, '/', count);
      yield await jpeg(i);
    }
  }
  try {
    await Promise.all([finished, pipeline(frames(), proc.stdin)]);
    fs.renameSync(temporary, work(name + '.mp4'));
    console.log('已生成无声画面', work(name + '.mp4'));
  } catch (err) {
    proc.kill();
    await finished.catch(() => {});
    fs.rmSync(temporary, { force: true });
    throw err;
  }
}

module.exports = { withBrowser, openScene, encode, output, work, preview };
