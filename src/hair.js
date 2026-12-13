'use strict';
// 头发、发饰和发际投影。贴脸发束跟随头部，后发由 pose() 逐束驱动。
// A fitted scalp follows the temple, behind the ear and down to the nape.
const hairRoot = group(sculpt, '发际、颞部与后枕');
const capTone = 'e5e9f7',
  darkHair = '99a6c5',
  hairLine = '7784a2';
function scalp(a, b, lift = 0) {
  let sn = sin(b),
    h = cos(b),
    back = max(0, -cos(a)),
    temple = max(0, -h);
  let r = sn * (1 + 0.042 * temple);
  return V(
    (0.175 + lift) * sin(a) * r,
    0.011 + (0.19 + lift) * h,
    -0.006 + (0.181 + 0.019 * back + lift) * cos(a) * r - 0.022 * temple * back
  );
}
function hairline(a) {
  let x = abs(a);
  return 1.18 + 0.22 * S(x / 0.98) + 0.55 * S((x - 0.78) / 0.59) + 0.486 * S((x - 1.34) / 0.96);
}
grid(
  hairRoot,
  112,
  36,
  (u, v) => {
    let a = (u - 0.5) * tau,
      b = hairline(a) * (1 - v);
    return scalp(a, b, -0.008 * (1 - S(v / 0.095))).toArray();
  },
  capTone,
  '贴合发底'
);
function sweep(
  g,
  name,
  coords,
  widths,
  normal,
  color,
  thickness = 0.4,
  lining = hairLine,
  slices = 32
) {
  let c = new T.CatmullRomCurve3(coords.map(vec)),
    rings = [];
  for (let j = 0; j <= slices; j++) {
    let v = j / slices,
      p = c.getPoint(v),
      t = c.getTangent(v),
      axis = normal instanceof Function ? normal(p, v) : vec(normal);
    let side = axis.clone().cross(t).normalize();
    if (j && side.dot(rings[j - 1].side) < 0) side.negate();
    let i = min(widths.length - 2, Math.floor(v * (widths.length - 1))),
      u = v * (widths.length - 1) - i,
      A = widths[i],
      B = widths[i + 1];
    let w =
      mix(A, B, u) +
      0.5 *
        u *
        (u - 1) *
        ((1 - u) * (widths[max(0, i - 1)] - 2 * A + B) +
          u * (A - 2 * B + widths[min(widths.length - 1, i + 2)]));
    rings.push({ p, side, normal: t.clone().cross(side), w: max(0.00017, w) });
  }
  function point(r, a) {
    return r.p
      .clone()
      .addScaledVector(r.side, r.w * cos(a))
      .addScaledVector(r.normal, r.w * thickness * sin(a));
  }
  let o = grid(
    g,
    20,
    slices,
    (u, v) => point(rings[Math.round(v * slices)], tau * u).toArray(),
    color,
    name
  );
  if (lining)
    for (let k of [0, pi])
      path(
        g,
        rings.filter((_, i) => !(i % 2)).map((r) => point(r, k)),
        0.00069,
        lining,
        name + ' · 发线',
        slices
      );
  return o;
}
function headNormal(p) {
  return V(p.x, p.y - 0.011, p.z + 0.006).normalize();
}
// Long combed sections share the cap surface, with a different parting on either side.
for (let s of [-1, 1]) {
  for (let i = 0; i < 8; i++) {
    let a = 1.26 + i * 0.257,
      k = 0.014 * sin(i * 2.6),
      ends = hairline(a) - 0.055;
    let b0 = 0.26 + 0.09 * sin(i),
      b1 = ends + 0.092 * sin(i * 3.88 + s * 0.7);
    let pts = Array.from({ length: 7 }, (_, j) => {
      let t = j / 6,
        b = mix(b0, b1, t),
        p = scalp(s * (a + 0.226 * sin((t - 0.38) * pi) + k), b, 0.0015);
      p.z -= 0.04 * S((t - 0.66) * 3);
      p.y -= 0.025 * S((t - 0.74) * 4);
      return p;
    });
    sweep(
      hairRoot,
      '后发 · 梳理',
      pts,
      [0.002, 0.016, 0.025, 0.033, 0.033, 0.021, 0],
      headNormal,
      i % 3 === 2 ? 'e0e6f6' : 'e8edfc',
      0.265,
      false,
      24
    );
  }
}
// Parametric curved hairband and waves stay in contact with the hair.
function circlet(t, h, lift = 0) {
  let z = 0.026 + h - 0.009 * cos(t),
    a = sqrt(1 - ((z + 0.006) / 0.184) ** 2);
  return V((0.186 + lift) * a * sin(t), 0.011 + (0.198 + lift) * a * cos(t), z);
}
grid(
  hairRoot,
  96,
  10,
  (u, v) => circlet((u - 0.5) * 3.8, (v - 0.5) * 0.071, 0.0018 * sin(pi * v)).toArray(),
  '27263d',
  '绀色发箍'
);
for (let d of [-1, 1])
  path(
    hairRoot,
    Array.from({ length: 49 }, (_, i) => circlet((i / 48 - 0.5) * 3.8, 0.0355 * d)),
    0.00155,
    ink,
    '发箍滚边',
    72
  );
for (let i = -5; i <= 5; i++)
  for (let r of [0.011, 0.019, 0.027]) {
    let center = 0.32 * i;
    let line = Array.from({ length: 17 }, (_, j) => {
      let t = (pi * j) / 16;
      return circlet(center + (r * cos(t)) / 0.19, 0.021 - r * sin(t), 0.0035);
    });
    path(hairRoot, line, 0.00225, 'fff8e8', '青海波纹', 24);
  }
for (let s of [-1, 1]) {
  let ear = group(sculpt, '精灵耳', [s * 0.146, -0.057, 0.009]);
  ear.rotation.x = 0.14;
  ear.rotation.z = s * 0.12;
  ball(ear, [s * 0.01, -0.007, 0], [0.022, 0.032, 0.018], skin, '耳垂');
  taper(
    ear,
    [
      [0, -0.011, 0],
      [0.027 * s, 0.003, 0],
      [0.063 * s, 0.016, -0.016],
    ],
    [0.019, 0.018, 0],
    skin,
    '耳尖',
    undefined,
    0.7,
    'ac7576'
  );
  taper(
    ear,
    [
      [0.004 * s, -0.007, 0.015],
      [0.024 * s, 0.002, 0.014],
      [0.052 * s, 0.014, -0.006],
    ],
    [0.006, 0.009, 0],
    pink,
    '耳廓'
  );
  path(
    ear,
    [
      [0.003 * s, 0.011, 0.015],
      [0.02 * s, 0.017, 0.013],
      [0.041 * s, 0.016, 0.004],
      [0.058 * s, 0.016, -0.013],
    ],
    0.003,
    skin,
    '耳缘'
  );
}

// Locks start at a common parting and lie close to the frontal bone.
function strand(name, pts, w, color = hair, th = 0.42, line = hairLine) {
  return sweep(
    hairRoot,
    name,
    pts.map((p) => V(...p).multiplyScalar(0.001)),
    w.map((n) => n * 0.001),
    (p, t) => headNormal(p).lerp(Z, 0.13 + 0.66 * S(t)),
    color,
    th,
    line
  );
}
for (let s of [-1, 1]) {
  let P = (pts) => pts.map(([x, y, z]) => [x * s, y, z]);
  let main = s === 1 ? 'd6def0' : 'f0f2fc';
  strand(
    '耳前发束',
    P([
      [62, 163, 67],
      [118, 104, 111],
      [141, 30, 100],
      [143, -41, 85],
      [148, -95, 67],
      [172, -146, 18],
      [208, -183, -10],
      [209, -212, -18],
    ]),
    [4, 21, 27, 25, 26, 18, 8, 0],
    main,
    0.57
  );
  strand(
    '颊边鬓发',
    P([
      [98, 111, 112],
      [120, 43, 132],
      [125, -17, 119],
      [123, -68, 104],
      [131, -102, 86],
      [146, -130, 77],
      [163, -141, 73],
    ]),
    [2, 13, 14, 10, 8, 5, 0],
    main,
    0.5
  );
  strand(
    '鬓发 · 飞尾',
    P([
      [141, 49, 65],
      [158, -23, 57],
      [167, -81, 33],
      [187, -115, -14],
      [221, -145, -47],
      [243, -153, -63],
      [255, -147, -77],
    ]),
    [3, 19, 25, 23, 14, 5, 0],
    s > 0 ? silver : hair,
    0.58
  );
  strand(
    '耳后发梢',
    P([
      [155, 26, -32],
      [169, -37, -41],
      [168, -83, -68],
      [184, -138, -105],
      [207, -186, -121],
      [201, -223, -129],
    ]),
    [3, 21, 27, 20, 11, 0],
    silver,
    0.65
  );
}
strand(
  '左额发',
  [
    [5, 191, 50],
    [56, 170, 88],
    [102, 123, 122],
    [122, 57, 141],
    [138, -21, 131],
    [172, -62, 94],
    [201, -75, 74],
    [219, -73, 63],
  ],
  [3, 21, 30, 32, 28, 19, 10, 0],
  'c7d1eb',
  0.46
);
strand(
  '侧发 · 回钩',
  [
    [37, 164, 94],
    [80, 119, 147],
    [104, 54, 158],
    [112, -4, 158],
    [114, -57, 148],
    [96, -92, 166],
    [73, -99, 175],
    [48, -87, 172],
  ],
  [4, 16, 20, 19, 17, 12, 7, 0],
  'eef1ff',
  0.49
);
strand(
  '右额发 · 上',
  [
    [12, 191, 47],
    [-51, 179, 76],
    [-103, 146, 105],
    [-153, 112, 101],
    [-190, 84, 98],
    [-213, 77, 86],
    [-239, 97, 72],
  ],
  [3, 21, 32, 35, 26, 16, 0],
  hair,
  0.46
);
strand(
  '右额发 · 下',
  [
    [12, 190, 52],
    [-24, 165, 104],
    [-79, 127, 145],
    [-111, 74, 149],
    [-142, 32, 136],
    [-173, -1, 118],
    [-201, -4, 103],
    [-220, 0, 91],
  ],
  [3, 23, 33, 35, 29, 19, 8, 0],
  hair,
  0.48
);
strand(
  '碎发 · 右',
  [
    [1, 189, 65],
    [-24, 150, 122],
    [-48, 90, 176],
    [-63, 40, 179],
    [-78, -3, 171],
    [-91, -38, 153],
  ],
  [3, 25, 35, 31, 22, 0],
  hair,
  0.42
);
strand(
  '碎发 · 左',
  [
    [17, 187, 63],
    [46, 149, 129],
    [54, 88, 172],
    [51, 32, 183],
    [42, -5, 187],
    [32, -34, 184],
  ],
  [3, 21, 27, 25, 17, 0],
  'e6eaf9',
  0.49
);
strand(
  '刘海 · 分缝',
  [
    [13, 190, 51],
    [18, 166, 107],
    [19, 119, 159],
    [15, 66, 191],
    [6, 15, 195],
    [-8, -17, 188],
    [-24, -52, 172],
  ],
  [5, 26, 36, 40, 36, 23, 0],
  hair,
  0.45
);
strand(
  '刘海 · 短锋',
  [
    [18, 182, 77],
    [47, 131, 155],
    [42, 59, 194],
    [21, 5, 195],
    [-5, -39, 175],
  ],
  [1, 12, 16, 8, 0],
  'f8f8ff',
  0.46,
  '9da9c0'
);
strand(
  '碎发 · 内侧',
  [
    [5, 186, 61],
    [-40, 148, 132],
    [-84, 99, 158],
    [-103, 41, 165],
    [-115, -5, 143],
  ],
  [3, 18, 25, 20, 0],
  'e9edf9',
  0.4
);
strand(
  '发尾 · 轻翘',
  [
    [56, 154, 103],
    [105, 116, 139],
    [149, 51, 146],
    [170, -11, 121],
    [188, -54, 104],
  ],
  [0.3, 4, 3, 1, 0],
  'c1cce2',
  0.56,
  '8d9bba'
);
strand(
  '刘海 · 细发',
  [
    [12, 185, 76],
    [0, 142, 148],
    [-14, 88, 195],
    [-26, 29, 199],
    [-37, 3, 185],
    [-51, -25, 166],
  ],
  [1, 7, 8, 7, 5, 0],
  'fbfbff',
  0.47,
  'a6b2d1'
);
for (let s of [-1, 1]) {
  let base = scalp(s * 0.88, 0.717, 0.003);
  sweep(
    sculpt,
    '桃色小角',
    [
      base.clone().add(V(0, -0.014, -0.01)),
      base.clone().add(V(0.006 * s, 0.01, 0.001)),
      base.clone().add(V(0.015 * s, 0.037, 0.008)),
      base.clone().add(V(0.029 * s, s < 0 ? 0.092 : 0.075, 0.002)),
    ],
    [0.024, 0.028, 0.016, 0.0018],
    Z,
    'ffc5ae',
    0.89,
    'a56d73'
  );
}
// Bake a soft fringe shadow on the head's own vertices. No face or reference image is used.
function fringeShadow() {
  const w = 400,
    h = 360,
    depth = new Float32Array(w * h),
    dirX = 0.19,
    dirY = 0.38;
  function project(p, i) {
    let z = p.getZ(i);
    return [w * 0.5 + (p.getX(i) - dirX * z) * 850, h * 0.59 + (p.getY(i) - dirY * z) * 850, z];
  }
  for (let o of hairRoot.children) {
    if (!o.name.match(/额发|鬓发|回钩|刘海|碎发|耳前/) || o.name.includes('发线')) continue;
    let geo = o.geometry,
      idx = geo.index.array,
      p = geo.attributes.position;
    let verts = Array.from({ length: p.count }, (_, i) => project(p, i));
    for (let i = 0; i < idx.length; i += 3) {
      let [a, b, c] = [verts[idx[i]], verts[idx[i + 1]], verts[idx[i + 2]]],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        ex = c[0] - a[0],
        ey = c[1] - a[1],
        det = dx * ey - dy * ex;
      if (abs(det) < 1e-5) continue;
      let x0 = max(0, Math.floor(min(a[0], b[0], c[0]))),
        x1 = min(w - 1, max(a[0], b[0], c[0]));
      let y0 = max(0, Math.floor(min(a[1], b[1], c[1]))),
        y1 = min(h - 1, max(a[1], b[1], c[1]));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          let u = ((x - a[0]) * ey - (y - a[1]) * ex) / det,
            v = (dx * (y - a[1]) - dy * (x - a[0])) / det;
          if (u >= 0 && v >= 0 && u + v <= 1)
            depth[y * w + x] = max(depth[y * w + x], a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]));
        }
    }
  }
  let p = chin.geometry.attributes.position,
    col = chin.geometry.attributes.color;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = project(p, i),
      d = 0;
    if (z < 0.03 || x < 3 || y < 3 || x > w - 4 || y > h - 4) continue;
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++)
        if (depth[(Math.round(y) + k) * w + Math.round(x) + j] > z + 0.001) d += 0.04;
    d *= S((z - 0.03) / 0.075);
    col.setXYZ(
      i,
      col.getX(i) * (1 - 0.082 * d),
      col.getY(i) * (1 - 0.237 * d),
      col.getZ(i) * (1 - 0.218 * d)
    );
  }
}
strand(
  '银丝 · 外弧',
  [
    [45, 181, 64],
    [95, 153, 111],
    [137, 99, 134],
    [177, 31, 118],
    [185, -32, 105],
    [196, -61, 91],
  ],
  [0.5, 3, 5, 4, 1.6, 0],
  'b6c7e4',
  0.65,
  '6ec9d6'
);
strand(
  '额前 · 细丝',
  [
    [17, 183, 94],
    [35, 147, 149],
    [40, 93, 192],
    [32, 28, 205],
    [19, -12, 193],
    [-4, -54, 176],
  ],
  [0.6, 4, 5, 7, 5, 0],
  'f4f5ff',
  0.5,
  'a9b4cc'
);
strand(
  '右侧 · 贴颊',
  [
    [-78, 123, 118],
    [-103, 72, 143],
    [-119, 15, 138],
    [-122, -31, 125],
    [-125, -64, 112],
    [-140, -84, 89],
    [-155, -98, 85],
  ],
  [3, 14, 15, 11, 6, 4, 0],
  'dce2f3',
  0.6
);
strand(
  '颊边 · 内影',
  [
    [107, 35, 115],
    [122, -12, 117],
    [119, -54, 117],
    [110, -91, 124],
    [107, -119, 105],
    [92, -146, 86],
  ],
  [5, 12, 12, 8, 5, 0],
  'abb7d0',
  0.56
);
strand(
  '角旁 · 碎发',
  [
    [-42, 159, 122],
    [-65, 108, 156],
    [-75, 63, 184],
    [-90, 10, 169],
    [-104, -10, 152],
  ],
  [1, 6, 9, 7, 0],
  hair,
  0.42,
  'b6bed4'
);
strand(
  '呆毛',
  [
    [-6, 223, 51],
    [4, 232, 58],
    [20, 232, 66],
    [31, 220, 74],
    [29, 202, 79],
    [20, 185, 77],
  ],
  [0.1, 3, 5, 6, 4, 2],
  silver,
  0.58,
  '78849d'
);
// Fit each lock and its drawn contour to the same cross section as the face.
// Preserve the direction of each vertex from the centre of its skull ring.
function fitForelocks() {
  for (const o of hairRoot.children) {
    if (
      !o.isMesh ||
      !/额发|贴颊|鬓发|回钩|刘海|碎发|耳前|贴合发底|颊边|额前|角旁|银丝/.test(o.name)
    )
      continue;
    const geo = o.geometry,
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (y < -0.15 || y > 0.188 || z < -0.01) continue;
      const [, w, r, mid] = section(y),
        dz = z - mid,
        L = Math.hypot(x, dz);
      if (L < 0.025 || dz < 0) continue;
      // The nose, brow and cheek make the front of a ring non-elliptical.
      let a = 0,
        b = 1.67;
      for (let t = 0; t < 12; t++) {
        let m = 0.5 * (a + b);
        if (x * m >= w || x * m <= -w || mid + m * dz > skull(x * m, y)) b = m;
        else a = m;
      }
      const margin = 0.0037 + (o.name === '贴合发底' ? 0 : 0.0015);
      const d = b * L + margin - L,
        offset = 0.5 * (d + Math.hypot(d, 0.0037));
      const f = 1 + (offset * S((y + 0.15) / 0.03) * S((0.188 - y) / 0.011)) / L;
      p.setXYZ(i, x * f, y, mid + dz * f);
    }
    geo.computeVertexNormals();
  }
}
fitForelocks();
fringeShadow();
let bow = group(sculpt, '双色织结', [0.011, -0.011, -0.023]);
bow.rotation.y = -0.095;
bow.rotation.z = -0.143;
function ribbon(p, w, c, n, th = 0.37) {
  return taper(
    bow,
    p.map((a) => pos(...a)),
    w.map((x) => x * F),
    c,
    n,
    Z.toArray(),
    th,
    ink
  );
}
ribbon(
  [
    [426, 84, 0.016],
    [403, 66, 0.007],
    [380, 44, 0.002],
    [362, 19, 0],
    [356, 4, -0.004],
  ],
  [12, 33, 27, 12, 1],
  '148786',
  '青结'
);
ribbon(
  [
    [428, 88, 0.015],
    [458, 80, 0.006],
    [493, 60, 0.004],
    [520, 23, -0.002],
    [524, 5, -0.013],
  ],
  [11, 31, 39, 16, 1],
  'd82754',
  '红结'
);
ribbon(
  [
    [430, 92, 0.019],
    [471, 92, 0.028],
    [494, 99, 0.034],
    [502, 118, 0.015],
  ],
  [1, 19, 16, 1],
  '720e35',
  '红褶'
);
ribbon(
  [
    [425, 91, 0.024],
    [398, 80, 0.033],
    [378, 58, 0.026],
    [358, 18, 0.017],
  ],
  [1, 15, 9, 1],
  '044f51',
  '青褶'
);
ball(bow, pos(429, 88, 0.04), [0.029, 0.023, 0.02], wine);
ribbon(
  [
    [452, 126, 0.032],
    [490, 146, 0.051],
    [514, 165, 0.055],
    [540, 194, 0.046],
    [549, 207, 0.037],
  ],
  [3, 10, 13, 13, 12],
  lagoon,
  '青签',
  0.22
);
ribbon(
  [
    [461, 126, 0.021],
    [505, 132, 0.059],
    [538, 136, 0.081],
    [565, 135, 0.054],
    [581, 134, 0.04],
  ],
  [4, 5, 6, 7, 9],
  ruby,
  '绯绳',
  0.29
);
for (let i = 0; i < 6; i++)
  bar(
    bow,
    pos(535 + i * 6, 131, 0.088 - i * 0.0055),
    pos(541 + i * 6, 140, 0.088 - i * 0.0055),
    0.002,
    cream,
    '金线'
  );
for (let i = 0; i < 4; i++)
  bar(
    bow,
    pos(507 + i * 9, 166 + i * 9, 0.063 - i * 0.003),
    pos(518 + i * 9, 156 + i * 9, 0.063 - i * 0.003),
    0.0028,
    i === 3 ? gold : mint,
    '御守'
  );
for (let i = 0; i < 12; i++) {
  let g = group(head, '风中发束 ' + (i + 1), [
    ((i % 5) - 2) * 0.046,
    0.076 - (i % 3) * 0.031,
    -0.113,
  ]);
  tresses.push(g);
  let l = 0.996 + 0.128 * sin(i * 2.3),
    y = -0.47 + 0.115 * sin(i * 1.7),
    z = -0.34 * l - (i % 4) * 0.023,
    x = -l;
  taper(
    g,
    [
      [0, 0, 0],
      [-0.15, -0.074, -0.067],
      [x * 0.49, y * 0.49, z * 0.53],
      [x * 0.802, y * 0.775 + 0.088 * cos(i), z * 0.813],
      [x, y + 0.166 * sin(i + 1.5), z],
      [x - 0.053, y + 0.197 * sin(i + 1.84) - 0.113, z - 0.048],
      [x + 0.063, y + 0.159 * sin(i + 2.1) - 0.164, z + 0.024],
    ],
    [0.056, 0.074, 0.059, 0.045, 0.027, 0.011, 0],
    i % 3 == 1 ? hair : i % 2 ? silver : 'a8b4cd',
    '银丝',
    [-0.33, 0, 1],
    0.52,
    '737e9c'
  );
}
