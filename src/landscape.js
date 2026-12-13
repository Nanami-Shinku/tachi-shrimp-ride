'use strict';
// All screen-space layers travel to the right. Distances are metres; the bicycle faces left.
const backgrounds = [
  {
    name: '夏日海岸',
    file: 'assets/scenes/coast.png',
    horizon: 0.564,
    origin: 0.54,
    tint: [1, 1, 1],
    pavement: [1, 1, 1],
  },
  {
    name: '樱花海湾',
    file: 'assets/scenes/sakura.png',
    horizon: 0.59,
    origin: 0.545,
    tint: [1, 0.923, 0.981],
    pavement: [1.18, 0.91, 1.02],
  },
  {
    name: '花火夜港',
    file: 'assets/scenes/harbor.png',
    horizon: 0.703,
    origin: 0.637,
    tint: [0.699, 0.687, 0.99],
    pavement: [0.175, 0.168, 0.375],
  },
];
let theme = 0,
  ambientTime = 0;
const seaCanvas = document.getElementById('sea'),
  seaCtx = seaCanvas.getContext('2d', { alpha: false });
const wrap = (x, w = 1) => x - w * Math.floor(x / w);
function loopTexture(image) {
  const n = image.naturalWidth,
    h = image.naturalHeight,
    b = Math.ceil(n * 0.046),
    cv = document.createElement('canvas');
  cv.width = n - b;
  cv.height = h;
  let c = cv.getContext('2d');
  c.drawImage(image, 0, 0);
  // Use a smooth overlap so looping the panorama does not produce a hard cut.
  for (let i = 0; i < b; i++) {
    c.globalAlpha = 1 - S(i / b);
    c.drawImage(image, n - b + i, 0, 1, h, i, 0, 1, h);
  }
  c.globalAlpha = 1;
  return cv;
}
const readyScenes = Promise.all(
  backgrounds.map(async (sceneInfo, i) => {
    const image = new Image();
    image.src = sceneInfo.file;
    await image.decode();
    sceneInfo.tile = loopTexture(image);
  })
);
const paintSets = [];
function collectTint(root, isRoad) {
  const remap = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let m = o.material;
    if (!remap.has(m)) {
      let local = m;
      if (isRoad) {
        local = m.clone();
        local.onBeforeCompile = m.onBeforeCompile;
        local.customProgramCacheKey = m.customProgramCacheKey;
      }
      remap.set(m, local);
      paintSets.push([local, m.color.clone(), isRoad]);
    }
    o.material = remap.get(m);
  });
}
collectTint(road, true);
collectTint(ride, false);
function tintScene(id) {
  const chosen = backgrounds[id];
  for (let [m, base, ground] of paintSets) {
    let [r, g, b] = ground ? chosen.pavement : chosen.tint;
    m.color.setRGB(base.r * r, base.g * g, base.b * b);
  }
}
function drawDistant(c, w, h, y, clock, distance, info, zoom) {
  let tile = info.tile;
  if (!tile) {
    c.fillStyle = '#68a9ec';
    c.fillRect(0, 0, w, h);
    return;
  }
  let ih = Math.max(h * 1.14, (w / (tile.width / tile.height)) * 1.15) * zoom,
    iw = (ih * tile.width) / tile.height;
  let y0 = y - ih * info.horizon;
  if (y0 + ih < h) {
    // Only the last, near strip of sea is hidden behind the 3D road.
    c.fillStyle = ['#337eb3', '#4897af', '#192f5e'][theme];
    c.fillRect(0, 0, w, h);
  }
  let start = mix([0.53, 0.246, 0.75][theme], info.origin, S((w / h - 0.54) / 0.84));
  let shift = wrap(0.5 - start + distance / 366) * iw;
  let x0 = wrap((w - iw) * 0.5 + shift, iw) - iw;
  for (let x = x0; x < w; x += iw) c.drawImage(tile, x, y0, iw + 1, ih);
  // Sunlight and harbor lights reflected at different wave depths.
  c.save();
  c.globalCompositeOperation = 'lighter';
  let colors =
    theme === 2
      ? ['#ffb5aa', '#ff56bf', '#79cdff', '#ffe075']
      : ['#fcecc5', '#b7f9ff', '#fff', '#e2f7ff'];
  let count = theme === 2 ? 185 : 218;
  for (let i = 0; i < count; i++) {
    let v = wrap(i * 0.236068),
      wave = clock * (0.7 + v * 0.8) + i * 3.13;
    let x = w * wrap(i * 0.618034 + distance * (0.0046 + v * 0.007) + 0.007 * sin(wave)),
      yy = y + h * (0.006 + 0.181 * v + 0.0018 * sin(wave * 1.45));
    let flash = Math.pow(0.5 + 0.5 * cos(wave * 3.15), 6);
    if (flash < 0.023) continue;
    let r = h * (0.001 + v * 0.002) * flash;
    c.fillStyle = colors[i % 4];
    c.globalAlpha = 0.16 + 0.41 * flash;
    c.fillRect(x - r * 3, yy, r * 6, 0.5 + h * 0.001 * flash);
    if (i % 6 === 1) {
      c.globalAlpha = 0.65 * flash;
      c.beginPath();
      c.moveTo(x - 4 * r, yy);
      c.lineTo(x - 0.6 * r, yy - 0.27 * r);
      c.lineTo(x, yy - 2.25 * r);
      c.lineTo(x + 0.52 * r, yy - 0.27 * r);
      c.lineTo(x + 4 * r, yy);
      c.lineTo(x + 0.52 * r, yy + 0.27 * r);
      c.lineTo(x, yy + 2.25 * r);
      c.lineTo(x - 0.52 * r, yy + 0.27 * r);
      c.fill();
    }
  }
  c.restore();
}
function polygon(c, fill, p) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(...p[0]);
  for (let j = 1; j < p.length; j++) c.lineTo(...p[j]);
  c.closePath();
  c.fill();
}
function drawSloop(c, x, y, r, t, color, dir) {
  c.save();
  c.translate(x, y);
  c.scale(dir * r, r);
  c.globalAlpha = 0.85;
  c.fillStyle = '#dcf7ff';
  for (let n = 0; n < 10; n++) {
    let w = (1 - 0.067 * n) * (0.78 + 0.23 * cos(4 * t + n * 4));
    c.globalAlpha = 0.55 - 0.046 * n;
    c.fillRect(-w * 0.5 + 0.035 * sin(2 * t + n), 0.055 + 0.035 * n, w, 0.022);
  }
  c.globalAlpha = 0.95;
  c.rotate(0.036 * sin(t * 2));
  polygon(c, '#364d77', [
    [-0.49, -0.077],
    [0.5, -0.092],
    [0.32, 0.028],
    [-0.32, 0.028],
  ]);
  polygon(c, '#fbfaf1', [
    [-0.49, -0.101],
    [0.5, -0.12],
    [0.417, -0.058],
    [-0.42, -0.036],
  ]);
  c.fillStyle = '#616c82';
  c.fillRect(-0.026, -1.28, 0.018, 1.17);
  polygon(c, '#edf7ff', [
    [-0.06, -1.22],
    [-0.088, -0.186],
    [-0.49, -0.145],
  ]);
  polygon(c, '#fff9e3', [
    [0.012, -1.1],
    [0.397, -0.212],
    [0.01, -0.164],
  ]);
  polygon(c, color, [
    [-0.382, -0.401],
    [-0.077, -0.435],
    [-0.078, -0.345],
    [-0.424, -0.313],
  ]);
  polygon(c, color, [
    [-0.017, -1.28],
    [-0.226, -1.252],
    [-0.017, -1.207],
  ]);
  c.restore();
}
function breezyDay(c, w, h, y, t, d) {
  for (let i = 0; i < 3; i++) {
    const p = [0.22, 0.79, 0.86][i],
      z = [0.058, 0.033, 0.019][i];
    let x =
      wrap(
        p * (w + h * 0.16) + (d * (0.033 - i * 0.005) + t * (i ? -0.006 : 0.002)) * h,
        w + h * 0.16
      ) -
      h * 0.08;
    drawSloop(
      c,
      x,
      y + z * h + sin(t * 2 + i) * 0.0013 * h,
      h * z * 0.81,
      t + i,
      i ? '#d97760' : '#0c94ac',
      i ? -1 : 1
    );
  }
  // A loose flock. The tips lag the shoulders on every downstroke.
  for (let i = 0; i < 8; i++) {
    let r = h * (0.01 + (i % 4) * 0.004),
      p = i * 0.517,
      beat = t * (3.04 + (i % 3) * 0.46) + 1.95 * i;
    let dx = wrap(w * (0.25 + p) + h * (0.043 * d + 0.023 * t), w + 0.15 * h) - 0.07 * h;
    let dy =
      Math.min(h, y * 1.8) * (0.188 + 0.073 * sin(i * 3.86) + 0.043 * sin(t * 0.62 + i * 4.4)) +
      0.015 * h * sin(beat);
    c.save();
    c.translate(dx, dy);
    c.scale(r, r);
    c.rotate(0.15 * sin(p + t));
    for (let side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      let e = -0.18 + 0.29 * sin(beat),
        f = e - 0.04 + 0.44 * sin(beat - 0.58);
      c.fillStyle = side < 0 ? '#d7ebff' : '#fff';
      c.beginPath();
      c.moveTo(-0.06, 0.085);
      c.quadraticCurveTo(0.38, e - 0.27, 1.26, f);
      c.quadraticCurveTo(0.48, e - 0.087, 0.05, 0.179);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.restore();
  }
}
function drawPetal(c, x, y, r, theta, t) {
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  c.scale(r, r * (0.54 + 0.41 * cos(t)));
  c.fillStyle = '#fff0f6';
  c.beginPath();
  c.moveTo(-1, 0);
  c.bezierCurveTo(-0.8, -0.5, 0.34, -1.1, 0.93, -0.4);
  c.lineTo(0.7, -0.12);
  c.lineTo(1, 0.02);
  c.bezierCurveTo(0.72, 0.86, -0.31, 0.78, -1, 0);
  c.fill();
  c.fillStyle = '#ff9fbd';
  c.beginPath();
  c.moveTo(-1, 0);
  c.quadraticCurveTo(-0.05, 0.32, 0.66, 0.047);
  c.quadraticCurveTo(-0.14, 0.64, -1, 0);
  c.fill();
  c.restore();
}
function nearAtmosphere(c, w, h, t, d) {
  if (theme !== 1) return;
  for (let i = 0; i < 26; i++) {
    let a = i * 2.176 + t * 0.81,
      u = wrap(0.2625 * i + 0.057 * t),
      z = (i % 5) * 0.18 + 0.3;
    let x =
      wrap((w + 100) * i * 0.62 + h * (0.13 * z * d + 0.035 * t + 0.072 * cos(a)), w + 100) - 50;
    let y = h * (1.16 * u - 0.12 + 0.08 * sin(a * 0.79));
    if (x > w * 0.39 && x < w * 0.603 && y < h * 0.442) continue;
    c.globalAlpha = 0.52 + 0.26 * z;
    drawPetal(c, x, y, h * (0.004 + 0.007 * z), a * 1.8 + 0.72 * sin(a), a * 2.91);
  }
  c.globalAlpha = 1;
}
// Project station markers at the water's edge through the same camera as the bike.
function groundLayer(c, w, h, t, d) {
  for (let i = 0; i < 8; i++) {
    let X = wrap(i * 6.85 + (theme === 2 ? 2.26 : 3.01) - d, 54.8) - 27.4;
    let base = V(X, 0.02, -2.56).project(camera),
      top = V(X, 1, -2.56).project(camera);
    if (base.z > 1 || base.z < 0 || Math.abs(base.x) > 1.55) continue;
    let x = (1 - base.x) * w * 0.5,
      y = (1 - base.y) * h * 0.5,
      k = (top.y - base.y) * h * 0.5;
    if (k <= 0) continue;
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (theme === 2) harborLamp(c, t, i);
    else if (theme === 0 && i % 3 === 0) signpost(c);
    else if (theme !== 2) {
      // wind-blown grasses and clusters of hillside flowers at the edge of the quay
      c.scale(1 + (i % 2) * 0.35, 1);
      let palette =
        theme === 1
          ? ['#bc5790', '#f481aa', '#ffc0cc', '#fff0ea']
          : ['#4d90e1', '#73baf3', '#cee9ff', '#ffffff'];
      for (let m = 0; m < 25; m++) {
        let p = m * 2.51,
          u = sin(p) * 0.48,
          y1 = -0.24 - 0.125 * cos(2.16 * m),
          q = u * 0.5 + 0.03 * sin(t * 1.6 + p);
        c.fillStyle = ['#15726e', '#167978', '#279286', '#60af84'][m % 4];
        c.beginPath();
        c.moveTo(u * 0.6, 0);
        c.quadraticCurveTo(u - 0.052, y1 * 0.78, u + q, y1);
        c.quadraticCurveTo(u + 0.062, y1 * 0.76, u * 0.6 + 0.12, 0.04);
        c.fill();
      }
      for (let b = 0; b < 9; b++) {
        let a = b * 1.311,
          px = sin(a) * 0.38 + 0.023 * sin(t * 1.5 + a),
          py = -0.28 - 0.091 * cos(a * 3);
        for (let m = 0; m < 13; m++) {
          let v = 2.399 * m,
            r = 0.024 * sqrt(m);
          c.fillStyle = palette[(m + 2 * b) % 4];
          c.beginPath();
          c.arc(px + cos(v) * r, py + sin(v) * r * 0.7, 0.024, 0, tau);
          c.fill();
        }
      }
    }
    c.restore();
  }
}
function signpost(c) {
  c.fillStyle = '#7486a4';
  c.fillRect(-0.021, -1.18, 0.042, 1.18);
  c.fillStyle = '#eef6ff';
  c.fillRect(-0.017, -1.18, 0.018, 1.18);
  c.fillStyle = '#f8fbf4';
  c.beginPath();
  c.roundRect(-0.169, -1.27, 0.338, 0.338, 0.055);
  c.fill();
  c.fillStyle = '#237baa';
  c.beginPath();
  c.roundRect(-0.153, -1.254, 0.306, 0.306, 0.047);
  c.fill();
  c.lineWidth = 0.011;
  c.strokeStyle = '#fff';
  c.beginPath();
  for (let x of [-0.076, 0.076]) {
    c.moveTo(x + 0.042, -1.072);
    c.arc(x, -1.072, 0.042, 0, tau);
  }
  c.stroke();
  c.beginPath();
  c.moveTo(-0.076, -1.072);
  c.lineTo(-0.044, -1.135);
  c.lineTo(0.058, -1.135);
  c.lineTo(0.013, -1.072);
  c.closePath();
  c.moveTo(0.013, -1.072);
  c.lineTo(-0.044, -1.135);
  c.lineTo(-0.06, -1.16);
  c.lineTo(-0.103, -1.16);
  c.moveTo(0.076, -1.072);
  c.lineTo(0.049, -1.164);
  c.lineTo(0.07, -1.164);
  c.stroke();
}
function harborLamp(c, t, i) {
  c.fillStyle = '#212447';
  c.fillRect(-0.019, -1.603, 0.038, 1.603);
  c.fillStyle = '#575083';
  c.fillRect(-0.015, -1.54, 0.008, 1.54);
  c.fillStyle = '#141e3d';
  c.fillRect(-0.293, -1.575, 0.586, 0.028);
  for (let s of [-1, 1]) {
    c.save();
    c.translate(s * 0.198, -1.56);
    c.rotate(0.071 * sin(0.9 * t + i + 1.2 * s));
    c.fillStyle = '#281e36';
    c.fillRect(-0.008, 0, 0.016, 0.1);
    let glow = c.createRadialGradient(0, 0.21, 0.02, 0, 0.21, 0.282);
    glow.addColorStop(0, '#ff913cee');
    glow.addColorStop(0.37, '#ff59304d');
    glow.addColorStop(1, '#ff442400');
    c.fillStyle = glow;
    c.fillRect(-0.3, -0.09, 0.6, 0.6);
    c.fillStyle = '#6e3038';
    c.fillRect(-0.056, 0.078, 0.112, 0.26);
    c.beginPath();
    c.ellipse(0, 0.206, 0.094, 0.119, 0, 0, tau);
    let g = c.createLinearGradient(-0.098, 0, 0.098, 0);
    ['#ff3749', '#ff9256', '#fff1a5', '#ffb163', '#fd414b'].forEach((col, j) =>
      g.addColorStop(j / 4, col)
    );
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = '#b94c4777';
    c.lineWidth = 0.003;
    for (let j = -4; j <= 4; j++) {
      let y = 0.206 + 0.023 * j,
        r = 0.094 * sqrt(1 - ((0.023 * j) / 0.119) ** 2);
      c.beginPath();
      c.moveTo(-r, y);
      c.quadraticCurveTo(0, y + 0.009, r, y);
      c.stroke();
    }
    c.fillStyle = '#d33b51';
    c.fillRect(-0.007, 0.334, 0.014, 0.055);
    c.restore();
  }
}
function renderScenery(t, e = -1, clock = t + Math.max(e, 0)) {
  const w = innerWidth,
    h = innerHeight,
    b = Math.min(1.6, devicePixelRatio),
    c = seaCtx;
  if (seaCanvas.width !== Math.round(b * w) || seaCanvas.height !== Math.round(b * h)) {
    seaCanvas.width = Math.round(b * w);
    seaCanvas.height = Math.round(b * h);
  }
  c.setTransform(b, 0, 0, b, 0, 0);
  const meters = t * speed,
    zoom = e >= 0 ? 1 + 0.068 * S(e * 1.45) * S((3.57 - e) * 2) : [1, 1.082, 1, 1.06][view];
  const horizon = h * (e < 0 && view === 1 ? 0.554 : e < 0 && view === 3 ? 0.19 : 0.431);
  drawDistant(c, w, h, horizon, clock, meters, backgrounds[theme], zoom);
  if (theme === 0 && horizon > 0.27 * h) breezyDay(c, w, h, horizon, clock, meters);
  if (theme === 1) drawSakura(c, w, h, horizon, clock, meters);
  if (theme === 2) drawHanabi(c, w, h, horizon, clock, meters);
  groundLayer(c, w, h, clock, meters);
}
