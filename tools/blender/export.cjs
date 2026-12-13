'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'dist', 'blender');
const entry = path.join(root, 'index.html');

// Playwright serializes this function into the local page. All scene variables
// below come from the same scripts that run the interactive animation.
function sampleScene() {
  manual = true;
  view = 0;
  const fps = 24,
    normalFrames = 240,
    totalFrames = 442;
  const geom = {},
    matlib = {},
    objs = [],
    nodes = [];
  const rounded = (values) => Array.from(values, (n) => Math.round(n * 1e6) / 1e6);

  function add(node, parent = -1) {
    const obj = { name: node.name, parent, keys: [] };
    const id = objs.push(obj) - 1;
    nodes.push(node);
    if (node.isMesh) {
      const g = node.geometry,
        m = node.material;
      obj.geo = g.id;
      obj.mat = m.id;
      if (!geom[g.id]) {
        const data = (geom[g.id] = {
          v: rounded(g.attributes.position.array),
          i: g.index ? [...g.index.array] : null,
        });
        if (g.attributes.color) data.color = rounded(g.attributes.color.array);
        if (g.morphAttributes.position) {
          data.morph = g.morphAttributes.position.map((a) => [a.name, rounded(a.array)]);
        }
      }
      if (m.map && !geom[g.id].uv) geom[g.id].uv = rounded(g.attributes.uv.array);
      if (!matlib[m.id]) {
        matlib[m.id] = {
          color: m.color.toArray(),
          name: m.name,
          shade: Boolean(mats[m.name]),
          alpha: m.opacity,
          texture: m.map?.image.toDataURL('image/png'),
          vc: Boolean(m.vertexColors),
        };
      }
    }
    for (const child of node.children) add(child, id);
  }

  for (const child of scene.children) add(child);
  camera.name = '镜头';
  add(camera);

  const previous = [];
  for (let i = 0; i < totalFrames; i++) {
    const t = Math.min(i, normalFrames) / fps;
    const e = i < normalFrames ? -1 : (i - normalFrames) / fps;
    pose(t, e, t * speed, t * tau * 1.1 + 0.16);
    lens(t, e);
    nodes.forEach((node, j) => {
      const value = rounded([
        ...node.position,
        ...node.quaternion,
        ...(node.visible ? node.scale : [0, 0, 0]),
        ...(node.morphTargetInfluences || []),
      ]);
      if (i && value.every((v, k) => v === previous[j][k])) return;
      const keys = objs[j].keys;
      // Keep both ends of a hold to avoid interpolating through a long pause.
      if (i && keys.at(-1)[0] !== i) keys.push([i, ...previous[j]]);
      keys.push([i + 1, ...value]);
      previous[j] = value;
    });
  }
  return JSON.stringify({ fps, normalFrames, totalFrames, geom, matlib, objs });
}

async function run() {
  if (!fs.existsSync(entry)) throw new Error('缺少仓库根目录的 index.html。');
  const options = { headless: true, args: ['--enable-unsafe-swiftshader'] };
  // Also support machines with Chrome but without a Playwright browser cache.
  if (!fs.existsSync(chromium.executablePath())) options.channel = 'chrome';
  const browser = await chromium.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    const failures = [];
    page.on('pageerror', (e) => failures.push(e.message));
    await page.goto(pathToFileURL(entry).href);
    if (failures.length) throw new Error(failures.join('\n'));
    const serialized = await page.evaluate(sampleScene);
    fs.mkdirSync(out, { recursive: true });
    const file = path.join(out, 'scene.json');
    fs.writeFileSync(file, serialized);
    console.log('已导出场景', file);
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
