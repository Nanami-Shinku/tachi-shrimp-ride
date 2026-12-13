'use strict';
// 脸部轮廓、眼睑和四套表情。各组共用同一头部局部坐标系。
const body = group(tilt, '太刀虾 · 躯干'),
  head = group(tilt, '太刀虾 · 神态'),
  tresses = [];
const sculpt = group(head, '太刀虾 · 造型'),
  F = 0.00191;
function pos(x, y, z) {
  return [(395 - x) * F, (192 - y) * F, z];
}
const pure = (h) => new T.MeshBasicMaterial({ color: '#' + h, side: T.DoubleSide });
// Skull sections give the half-width, sagittal radius and centre in scene units.
const crownY = 0.196,
  jawY = -0.18;
const sections = [
  [crownY, 0, 0, -0.012],
  [0.194, 0.023, 0.026, -0.012],
  [0.184, 0.059, 0.065, -0.012],
  [0.156, 0.111, 0.12, -0.012],
  [0.116, 0.143, 0.153, -0.01],
  [0.066, 0.162, 0.17, -0.007],
  [0.021, 0.164, 0.174, -0.004],
  [-0.023, 0.158, 0.165, -0.002],
  [-0.057, 0.151, 0.163, 0.001],
  [-0.085, 0.14, 0.153, 0.007],
  [-0.113, 0.121, 0.131, 0.023],
  [-0.141, 0.082, 0.101, 0.048],
  [-0.163, 0.044, 0.064, 0.077],
  [-0.175, 0.019, 0.035, 0.095],
  [jawY, 0, 0, 0.107],
];
function section(y) {
  let i = 0;
  while (i < sections.length - 2 && y < sections[i + 1][0]) i++;
  const prev = sections[max(0, i - 1)],
    a = sections[i],
    b = sections[i + 1],
    next = sections[min(i + 2, sections.length - 1)];
  const h = b[0] - a[0],
    t = sat((y - a[0]) / h);
  // Interpolate squared radii using real ring heights so the crown and chin round off smoothly.
  return a.map((v, j) => {
    const radius = j === 1 || j === 2,
      get = (p) => (radius ? p[j] * p[j] : p[j]),
      A = get(a),
      B = get(b);
    const m0 = (h * (B - get(prev))) / (b[0] - prev[0]),
      m1 = (h * (get(next) - A)) / (next[0] - a[0]);
    const value = mix(A, B, S(t)) + t * (1 - t) * ((1 - t) * m0 - t * m1);
    return radius ? sqrt(max(0, value)) : value;
  });
}
const G = (u, v) => Math.exp(-u * u - v * v),
  eyeX = 0.064,
  eyeY = -0.0565,
  eyeZ = 0.125,
  eyeRx = 0.059,
  eyeRy = 0.046,
  eyeRz = 0.031,
  eyeYaw = 0.365;
const ec = cos(eyeYaw),
  es = sin(eyeYaw),
  ex2 = (ec * eyeRx) ** 2 + (es * eyeRz) ** 2,
  ez = (eyeRx * eyeRz) / sqrt(ex2),
  slope = (ec * es * (eyeRz ** 2 - eyeRx ** 2)) / ex2;
function globeZ(t, h) {
  const r = (t * t) / ex2 + (h / eyeRy) ** 2;
  return (
    eyeZ +
    t * slope +
    ez * (r < 0.55 ? sqrt(1 - r) : sqrt(0.45) - 0.74536 * (r - 0.55) - 0.11 * (r - 0.55) ** 2)
  );
}
// Each eye is cut into the face on the surface of a rotated ellipsoid.
// These curves are in the local frame of an eye, from tear duct to temple.
const aperture = 0.041;
function upper(t) {
  let u = (t + aperture) / (2 * aperture);
  return 0.0009 + 0.009 * S(u / 0.27) + 0.0076 * S((u - 0.28) / 0.72);
}
function lower(t) {
  let u = (t + aperture) / (2 * aperture);
  return 0.0009 - 0.0227 * (1 - (1 - sat(u / 0.427)) ** 2) + 0.0393 * S((u - 0.69) / 0.31);
}
function eyeClearance(t, h) {
  let atCorner = aperture - abs(t);
  return min(atCorner, h - lower(t), upper(t) - h);
}
function skull(x, y) {
  let [, w, r, z] = section(y),
    ax = abs(x),
    q = ax / w,
    b = sqrt(max(0, 1 - q * q)),
    t = ax - eyeX,
    h = y - eyeY;
  let f = z + r * b;
  // brow ridge, temporal hollow, malar fat, socket, maxilla and mandibular arch
  f +=
    (0.005 * G(t / 0.055, (y + 0.014) / 0.021) -
      0.003 * G((ax - 0.134) / 0.03, (y + 0.032) / 0.046) +
      0.01 * G((ax - 0.078) / 0.047, (y + 0.084) / 0.032) -
      0.007 * G(t / 0.053, h / 0.032) +
      0.007 * G(x / 0.066, (y + 0.13) / 0.03) +
      0.007 * G(x / 0.042, (y + 0.16) / 0.02)) *
    b;
  // nasal bridge, tip, wings, nostril crease
  f +=
    0.0062 * G(x / 0.019, (y + 0.054) / 0.042) +
    0.012 * G(x / 0.014, (y + 0.08) / 0.015) +
    0.0025 * G((ax - 0.01) / 0.008, (y + 0.085) / 0.01) -
    0.0008 * G((ax - 0.008) / 0.004, (y + 0.089) / 0.005);
  let line = y + 0.116 - 0.0012 * cos(x * 114);
  f +=
    0.0024 * G((ax - 0.006) / 0.009, (line - 0.003) / 0.0036) +
    0.0034 * G(x / 0.015, (line + 0.0045) / 0.0045) -
    0.0016 * G(x / 0.019, line / 0.0022) -
    0.0008 * G(x / 0.004, (y + 0.11) / 0.009);
  let inside = eyeClearance(t, h);
  let globe = globeZ(t, h),
    lid = globe + 0.0026 - 0.0054 * S((inside + 0.001) / 0.0035);
  let rim = 1 - S((-inside - 0.001) / 0.022);
  let margin = 0.011 * G(t / 0.069, h / 0.055),
    orbital = globe + 0.0023,
    socket = 0.5 * (f + orbital + Math.hypot(f - orbital, margin));
  return mix(f, mix(socket, lid, rim), S(b / 0.43));
}
const derm = pure('ffede4');
derm.vertexColors = true;
const cranialU = 256,
  cranialV = 188;
function headSurface() {
  let vertices = [],
    triangles = [];
  // The front and rear share the same rings. A single vertex closes each pole.
  for (let j = 0; j <= cranialV; j++) {
    let y = mix(jawY, crownY, j / cranialV),
      [, w, r, z] = section(y);
    if (j === 0 || j === cranialV) {
      vertices.push(0, y, z);
      continue;
    }
    for (let i = 0; i < cranialU; i++) {
      let a = tau * (i / cranialU - 0.5),
        x = w * sin(a),
        front = cos(a);
      let back = max(0, -front),
        baseRise = 0.032 * S((-y - 0.001) / 0.105) * S((y + 0.18) / 0.081);
      let py = y + baseRise * back * back;
      let pz = front > 1e-6 ? skull(x, y) : z + r * front;
      vertices.push(x, py, pz);
    }
  }
  for (let j = 0; j < cranialV; j++)
    for (let i = 0; i < cranialU; i++) {
      let a = headIndex(i, j),
        b = headIndex(i + 1, j),
        c = headIndex(i, j + 1),
        d = headIndex(i + 1, j + 1);
      if (a !== b) triangles.push(a, b, c);
      if (c !== d) triangles.push(c, b, d);
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return mesh(sculpt, g, derm, undefined, '连续头网格 · 眉弓 眼眶 鼻翼 唇峰 下颌');
}
function headIndex(i, j) {
  return j === 0
    ? 0
    : j === cranialV
      ? 1 + (j - 1) * cranialU
      : 1 + (j - 1) * cranialU + (i % cranialU);
}
let chin = headSurface();
let col = [];
for (let n = 0; n < chin.geometry.attributes.position.count; n++) {
  let p = chin.geometry.attributes.position,
    x = p.getX(n),
    y = p.getY(n),
    ax = abs(x),
    z = p.getZ(n),
    b = G((ax - 0.082) / 0.038, (y + 0.084) / 0.019) * S(z / 0.113),
    lip = G(x / 0.018, (y + 0.116) / 0.005),
    a =
      0.33 * (1 - S((z + 0.02) / 0.16)) +
      0.19 * G((ax - eyeX) / 0.046, (y + 0.032) / 0.011) +
      0.132 * G(x / 0.014, (y + 0.084) / 0.007) +
      0.2 * (1 - S((y + 0.178) / 0.022)) +
      0.07 * G(x / 0.122, (y - 0.006) / 0.034);
  let ridge = G(x / 0.007, (y + 0.074) / 0.009);
  a -= 0.067 * ridge;

  col.push(
    1 - a * 0.28,
    1 - 0.265 * b - a * 0.77 - 0.136 * lip,
    1 - 0.202 * b - a * 0.54 - 0.096 * lip
  );
}
chin.geometry.setAttribute('color', new T.Float32BufferAttribute(col, 3));
const lash = pure('3b2733'),
  rose = pure('ac5559'),
  shell = pure('fffaf4'),
  catchlight = pure('ffffff'),
  expressions = Array.from({ length: 4 }, (_, i) =>
    group(sculpt, ['朱瞳', '眨眼', '使劲', '呆住'][i])
  );
function contour(g, pts, r, c, n) {
  path(
    g,
    pts.map(([x, y]) => [x, y, skull(x, y) + 0.0011]),
    r,
    c,
    n
  );
}
for (let s of [-1, 1]) {
  let normal = expressions[0];
  let center = V(s * eyeX, eyeY, eyeZ);
  for (let e of [0, 3])
    ball(expressions[e], center, [eyeRx, eyeRy, eyeRz], shell, '巩膜 · 球体').rotation.y =
      s * eyeYaw;
  // Slightly squared irises, with the upper and lower parts behind the eyelids.
  const gaze = -0.015;
  function iris(g, rx, ry, c, name, d, ox = 0, oy = 0, n = 2) {
    let signed = (v) => Math.sign(v) * pow(abs(v), 2 / n);
    return grid(
      g,
      64,
      20,
      (u, v) => {
        let y = oy + ry * signed(sin(u * tau)) * v;
        let x = gaze + ox + rx * signed(cos(u * tau)) * v * (1 + 6 * y) + 0.022 * y;
        return [center.x + x, center.y + y, globeZ(x * s, y) + d];
      },
      c,
      name
    );
  }
  iris(normal, 0.0155, 0.0241, lash, '角膜缘', 0.00022, 0, -0.0012, 2.6);
  const jewel = pure('ffffff');
  jewel.vertexColors = true;
  let rubyEye = iris(normal, 0.0127, 0.0224, jewel, '朱砂虹膜', 0.00054, 0, -0.0009, 2.45),
    colors = [],
    p = rubyEye.geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
    let x = (p.getX(j) - center.x - gaze) / 0.015,
      y = (p.getY(j) - center.y) / 0.018;
    let irisTint = new T.Color('#331e2b')
      .lerp(new T.Color('#803133'), S((0.68 - y) / 0.56))
      .lerp(new T.Color('#c91421'), S((-0.005 - y - 0.16 * x * x) / 0.13))
      .lerp(new T.Color('#fe5143'), S((-y - 0.18) / 0.68));
    irisTint.lerp(new T.Color('#d29aaa'), S((-y - 0.639 - 0.33 * x * x) / 0.14) * 0.75);
    colors.push(...irisTint.toArray());
  }
  rubyEye.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  iris(normal, 0.0047, 0.0098, pure('492332'), '瞳孔', 0.00093, 0, 0.003);
  iris(normal, 0.0021, 0.0057, pure('fdede7'), '纵向映光', 0.00122, -0.0007, -0.0009);
  iris(normal, 0.0031, 0.0031, catchlight, '主高光', 0.00145, 0.0127, 0.0036);
  iris(normal, 0.0016, 0.0014, pure('fea7a2'), '小映光', 0.00146, -0.009, 0.0048);
  iris(expressions[3], 0.004, 0.005, lash, '惊讶', 0.0007, -gaze, 0);
  let P = (t, y) => [s * (eyeX + t), eyeY + y];
  // Cast shadow immediately under the top lid, shaped around the cornea.
  grid(
    normal,
    52,
    5,
    (u, v) => {
      let t = mix(-0.04, 0.04, u),
        h = upper(t) - (0.0059 + 0.0033 * (1 - u)) * v;
      return [s * (eyeX + t), eyeY + h, globeZ(t, h) + 0.00008];
    },
    pure('d9dbe6'),
    '眼睑投影'
  );
  function pen(g, points, widths, material, n, depth = 0.0023) {
    let c = new T.CatmullRomCurve3(points.map(([x, y]) => V(x, y, 0)));
    grid(
      g,
      38,
      4,
      (u, v) => {
        let p = c.getPoint(u),
          t = c.getTangent(u),
          i = min(widths.length - 2, Math.floor(u * (widths.length - 1))),
          r = mix(widths[i], widths[i + 1], u * (widths.length - 1) - i) * (v - 0.5);
        let x = p.x - t.y * r,
          y = p.y + t.x * r;
        return [x, y, skull(x, y) + depth];
      },
      material,
      n
    );
  }
  const liner = pure('ffffff');
  liner.vertexColors = true;
  const wing = grid(
    normal,
    80,
    12,
    (u, v) => {
      let t = mix(-0.042, 0.052, u),
        a = upper(t);
      let k = S((u - 0.632) / 0.136);
      let base = mix(a - 0.0025 * sin(pi * u), -0.0138 + 0.0313 * sat((u - 0.683) / 0.317), k);
      let cap = a + 0.0088 * S(u / 0.28) * (1 - S((u - 0.47) / 0.53));
      let h = mix(base, cap, v),
        [x, y] = P(t, h);
      return [x, y, max(skull(x, y) + 0.0022, globeZ(t, h) + 0.002)];
    },
    liner,
    '折角眼线'
  );
  let hues = [];
  for (let j = 0; j <= 12; j++)
    for (let i = 0; i <= 80; i++) {
      let tint = new T.Color('#412f34').lerp(
        new T.Color('#ad7770'),
        S((i - 47) / 27) * (1 - (0.55 * j) / 12)
      );
      hues.push(...tint.toArray());
    }
  wing.geometry.setAttribute('color', new T.Float32BufferAttribute(hues, 3));
  pen(
    normal,
    [P(0.021, -0.0186), P(0.029, -0.006), P(0.04, 0.007), P(0.052, 0.0166)],
    [0.0001, 0.004, 0.0038, 0.0001],
    pure('86575a'),
    '眼尾',
    0.0021
  );
  pen(
    normal,
    [P(0.013, 0.0145), P(0.026, 0.0175), P(0.043, 0.0259)],
    [0.002, 0.0059, 0],
    lash,
    '睫尖',
    0.0036
  );
  pen(
    normal,
    [P(-0.029, 0.023), P(-0.007, 0.017), P(0.021, 0.0182), P(0.046, 0.0171)],
    [0, 0.0064, 0.0059, 0],
    lash,
    '上睫毛',
    0.0032
  );
  pen(
    normal,
    [P(-0.012, 0.0173), P(0.001, 0.0169), P(0.016, 0.0165)],
    [0.0002, 0.0053, 0.0001],
    pure('a31a2d'),
    '绯色睫线',
    0.0039
  );
  pen(
    normal,
    [P(-0.017, -0.0174), P(0.006, -0.0204), P(0.019, -0.019), P(0.026, -0.013)],
    [0.0001, 0.00072, 0.001, 0],
    pure('ae7375'),
    '下眼睑'
  );
  pen(
    normal,
    [P(-0.023, 0.025), P(-0.006, 0.026), P(0.019, 0.022)],
    [0, 0.00155, 0],
    pure('df9488'),
    '眼褶'
  );
  pen(
    sculpt,
    [P(-0.034, 0.044), P(-0.009, 0.05), P(0.014, 0.054), P(0.035, 0.052)],
    [0.0002, 0.0047, 0.0055, 0.0001],
    pure('99909a'),
    '眉',
    0.0015
  );
  for (let i = 0; i < 4; i++)
    contour(
      sculpt,
      [P(0.004 + 0.007 * i, -0.029), P(0.011 + 0.007 * i, -0.022)],
      0.00043,
      pure('f1aaa2'),
      '腮红'
    );
  for (let i of [1, 2]) {
    let g = expressions[i];
    grid(
      g,
      38,
      20,
      (u, v) => {
        let t = mix(-0.044, 0.044, u),
          [x, y] = P(t, (v - 0.5) * 0.046);
        return [x, y, skull(x, y) + 0.00035];
      },
      pure('ffe8dd'),
      '闭合眼皮'
    );
    function closed(fn) {
      path(
        g,
        Array.from({ length: 31 }, (_, j) => {
          let t = (j - 15) * 0.00218,
            [x, y] = P(t, fn(t));
          return [x, y, skull(x, y) + 0.002];
        }),
        0.003,
        lash,
        '闭眼'
      );
    }
    if (i === 1) closed((t) => -0.006 + 7 * t * t);
    else for (let h of [1, -1]) closed((t) => h * (t + 0.032) * 0.278);
  }
}
// Small, tapered lip and the shadow under the nose follow the same surface as the jaw.
function feature(g, x0, x1, y, curve, width, c, n) {
  grid(
    g,
    32,
    4,
    (u, v) => {
      let x = mix(x0, x1, u),
        h = y + curve(u) + (v - 0.5) * width * pow(sin(u * pi), 0.68);
      return [x, h, skull(x, h) + 0.0007];
    },
    pure(c),
    n
  );
}
feature(sculpt, 0.004, 0.009, -0.078, (t) => -0.0065 * t, 0.0033, 'ecac9e', '鼻底');
for (let i of [0, 1])
  feature(
    expressions[i],
    -0.0072,
    0.0071,
    -0.119,
    (t) => 0.0054 * t + 0.0006 * sin(t * pi),
    0.00235,
    '844743',
    '唇线'
  );
function mouth(g, w, h, c, z) {
  grid(
    g,
    32,
    6,
    (u, v) => {
      let x = w * v * cos(u * tau),
        y = -0.116 + h * v * sin(u * tau);
      return [x, y, skull(x, y) + z];
    },
    c,
    '嘴型'
  );
}
mouth(expressions[2], 0.021, 0.01, rose, 0.001);
mouth(expressions[2], 0.018, 0.0068, shell, 0.002);
mouth(expressions[3], 0.007, 0.008, rose, 0.001);
