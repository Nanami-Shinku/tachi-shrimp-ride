'use strict';
// WebGL 场景、赛璐璐材质和共用的曲面建模函数。

const T = THREE,
  pi = Math.PI,
  tau = pi * 2,
  { sin, cos, sqrt, abs, pow, max, min } = Math,
  V = (...a) => new T.Vector3(...a),
  vec = (p) => (p.isVector3 ? p : V(...p)),
  mix = (a, b, t) => a + (b - a) * t,
  sat = (t) => Math.max(0, Math.min(1, t)),
  S = (t) => ((t = sat(t)), t * t * (3 - 2 * t)),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(27, 16 / 9, 0.025, 70);
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('#world'),
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
function put(g, o, p, n) {
  g.add(o);
  o.position.copy(vec(p));
  o.name = n;
  return o;
}
function group(g, n, p = [0, 0, 0]) {
  return put(g, new T.Group(), p, n);
}
const ink = '27223f',
  black = '15172a',
  mid = '363453',
  blue = '22213e',
  aqua = '15bcb7',
  mint = '75f5e2',
  lagoon = '086d79',
  cream = 'fff2cd',
  gold = 'e7a85a',
  steel = 'bacde3',
  ruby = 'dc164b',
  red = 'fa3151',
  wine = '770e3c',
  hair = 'f4f5ff',
  silver = 'b9c5e2',
  lilac = '8b99c1',
  skin = 'ffe2d6',
  pink = 'fbaca6',
  snow = 'fffafa',
  mats = {};
function mat(c) {
  if (c.isMaterial) return c;
  if (mats[c]) return mats[c];
  const m = new T.MeshBasicMaterial({ color: '#' + c, side: T.DoubleSide });
  m.name = c;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'varying vec3 vN;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vN=normalize(normalMatrix*normal);'
      );
    sh.fragmentShader =
      'varying vec3 vN;\n' +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        [
          'vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);',
          'float l=.5+.5*dot(N,normalize(vec3(-.58,.81,.36)));',
          'vec3 light=mix(vec3(.48,.51,.70),vec3(.82,.86,.98),smoothstep(.35,.39,l));',
          'light=mix(light,vec3(1.08,1.025,1.),smoothstep(.61,.65,l));',
          'outgoingLight=outgoingLight*light+vec3(.052,.038,.026)*smoothstep(.90,.99,l);',
          'outgoingLight+=vec3(.11,.105,.087)*pow(1.-abs(N.z),4.)*smoothstep(.44,.84,l);',
          'outgoingLight*=mix(vec3(.34,.34,.49),vec3(1.),smoothstep(.025,.16,abs(N.z)));',
          '#include <opaque_fragment>',
        ].join('\n')
      );
  };
  return (mats[c] = m);
}
function paint(name, w, h, draw) {
  let cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  let tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  let m = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
  m.name = name;
  return m;
}
function mesh(g, geo, c, p = [0, 0, 0], n = '细节') {
  return put(g, new T.Mesh(geo, mat(c)), p, n);
}
const sphere = new T.SphereGeometry(1, 24, 16),
  cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 12);
function ball(g, p, r, c, n) {
  let o = mesh(g, sphere, c, p, n);
  o.scale.set(...r);
  return o;
}
function box(g, p, r, c, n) {
  let o = mesh(g, cube, c, p, n);
  o.scale.set(...r);
  return o;
}
const Y = V(0, 1, 0),
  Z = V(0, 0, 1);
function link(o, a, b, r) {
  a = vec(a);
  b = vec(b);
  o.position.lerpVectors(a, b, 0.5);
  o.scale.set(r, a.distanceTo(b), r);
  o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
  return o;
}
function bar(g, a, b, r, c, n) {
  return link(mesh(g, rod, c, undefined, n), a, b, r);
}
function path(g, ps, r, c, n, k = 0) {
  return mesh(
    g,
    new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(vec)), k || ps.length * 4, r, 8, false),
    c,
    undefined,
    n
  );
}
function ring(g, p, R, r, c, n, segments = 72) {
  return mesh(g, new T.TorusGeometry(R, r, 10, segments), c, p, n);
}
function grid(g, u, v, f, c, n, rev = false) {
  let pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= v; j++)
    for (let i = 0; i <= u; i++) {
      let a = j * (u + 1) + i,
        b = a + u + 1;
      pos.push(...f(i / u, j / v));
      uv.push(i / u, j / v);
      if (i < u && j < v)
        idx.push(...(rev ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]));
    }
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(g, geo, c, undefined, n);
}
function loft(g, rows, c, n, seg = 36, fn) {
  return grid(
    g,
    seg,
    rows.length - 1,
    (u, v) => {
      let [y, x, z = x, h = 0, l = 0] = rows[Math.round(v * (rows.length - 1))],
        a = (u - 0.5) * tau;
      return fn ? fn(a, y, x, z, h, l, v) : [h + x * sin(a), y, l + z * cos(a)];
    },
    c,
    n
  );
}
function taper(g, points, widths, c, n, normal = [0, 0, 1], th = 0.38, edge = false) {
  let curve = new T.CatmullRomCurve3(points.map(vec)),
    k = points.length * 4,
    axis = vec(normal),
    rows = [];
  for (let i = 0; i <= k; i++) {
    let t = i / k,
      j = min(widths.length - 2, Math.floor(t * (widths.length - 1))),
      w = mix(widths[j], widths[j + 1], t * (widths.length - 1) - j),
      a = curve.getTangent(t),
      u = axis.clone().cross(a).normalize(),
      v = a.clone().cross(u);
    rows.push([curve.getPoint(t), u, v, max(0.00018, w)]);
  }
  let o = grid(
    g,
    12,
    k,
    (s, t) => {
      let [p, u, v, w] = rows[Math.round(k * t)];
      return p
        .clone()
        .addScaledVector(u, w * cos(tau * s))
        .addScaledVector(v, w * th * sin(tau * s))
        .toArray();
    },
    c,
    n
  );
  if (edge)
    for (let i of [-1, 1])
      path(
        g,
        rows
          .filter((_, j) => j % 2 === 0)
          .map(([p, u, v, w]) => p.clone().addScaledVector(u, w * i)),
        0.00085,
        edge,
        n + ' · 边线',
        k
      );
  return o;
}
