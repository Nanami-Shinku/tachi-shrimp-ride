'use strict';
// 道路、乌龟、骑行动作及相机。坐标使用米，时间使用秒。
const road = group(scene, '02 | 沿海公路'),
  segments = [],
  turtle = group(scene, '03 | 借过，赶时间'),
  feet = [];
const flat = (h, opacity = 1) =>
  new T.MeshBasicMaterial({
    color: '#' + h,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
let asphalt = paint('海堤沥青', 768, 768, (c, w, h) => {
  let a = c.createImageData(w, h);
  for (let i = 0; i < a.data.length; i += 4) {
    let j = Math.random() * 21;
    a.data.set([90 + j, 104 + j, 136 + j, 255], i);
  }
  c.putImageData(a, 0, 0);
});
asphalt.map.wrapS = asphalt.map.wrapT = T.RepeatWrapping;
asphalt.map.repeat.set(14, 4);
let floor = mesh(road, new T.PlaneGeometry(48, 12), asphalt, [0, 0, 1.2], '公路');
floor.rotation.x = -pi / 2;
box(road, [0, 0.001, -1.36], [46, 0.002, 0.09], cream);
box(road, [0, 0.001, 0.86], [46, 0.002, 0.028], cream);
box(road, [0, 0.05, -1.82], [46, 0.1, 0.39], steel, '堤岸');
for (let h of [0.219, 0.415])
  bar(road, [-22, h, -1.83], [22, h, -1.83], h > 0.3 ? 0.028 : 0.016, 'd9f0ff', '栏杆');
for (let i = 0; i < 14; i++) {
  let g = group(road, '海堤');
  segments.push(g);
  box(g, [0, 0.25, -1.83], [0.06, 0.398, 0.068], steel);
  box(g, [0, 0.16, -1.83], [0.111, 0.12, 0.107], '8398b5');
  box(g, [0, 0.319, -1.793], [0.046, 0.079, 0.01], 'ff9943');
  box(g, [0, 0.001, 1.28], [0.94, 0.002, 0.068], cream);
  box(g, [0, 0.002, -1.05], [0.014, 0.001, 0.642], flat('47506b', 0.42)).rotation.y = 0.77;
}
function shade(g, x, z, rx, rz, op) {
  let m = flat('202553', op);
  m.side = T.DoubleSide;
  let o = mesh(g, new T.CircleGeometry(1, 56), m, [x, 0.006, z], '落影');
  o.rotation.x = -pi / 2;
  o.scale.set(rx, rz, 1);
  return o;
}
shade(ride, 0.08, 0.02, 0.92, 0.141, 0.29);
shade(ride, 0.203, 0.114, 0.714, 0.12, 0.26);
for (let x of [-0.556, 0.544]) shade(ride, x, 0, 0.176, 0.052, 0.66);
shade(turtle, 0, 0, 0.185, 0.09, 0.39);
ball(turtle, [0, 0.092, 0], [0.14, 0.093, 0.11], '36735c', '龟壳');
ball(turtle, [0, 0.065, 0], [0.15, 0.048, 0.118], 'ffe48c', '肚子');
for (let i = 0; i < 7; i++) {
  let a = (tau * i) / 7;
  ball(
    turtle,
    [0.096 * cos(a), 0.142, 0.074 * sin(a)],
    [0.047, 0.028, 0.039],
    i % 2 ? '80b651' : '609e55',
    '甲纹'
  );
}
ball(turtle, [0, 0.17, 0], [0.07, 0.026, 0.055], '98c356');
ball(turtle, [0.147, 0.11, 0], [0.074, 0.064, 0.066], 'a2d864', '龟龟');
for (let s of [-1, 1]) {
  ball(turtle, [0.169, 0.12, 0.059 * s], [0.009, 0.014, 0.007], black);
  ball(turtle, [0.151, 0.099, 0.062 * s], [0.013, 0.006, 0.003], pink);
  for (let k of [-1, 1])
    feet.push(ball(turtle, [k * 0.088, 0.04, s * 0.078], [0.044, 0.04, 0.032], '8dbe56'));
}
path(
  turtle,
  [
    [0.2, 0.096, 0.043],
    [0.219, 0.092, 0],
    [0.2, 0.096, -0.043],
  ],
  0.0021,
  ink
);
let startLine = box(scene, [0.544, 0.003, 0.009], [0.018, 0.004, 0.68], 'ffdd4f', '起跑线');
function along(o, p, q, L) {
  o.position.copy(p);
  o.quaternion.setFromUnitVectors(Y, q.clone().sub(p).normalize());
  o.scale.y = p.distanceTo(q) / L;
}
const speed = R * tau * 1.6 * 1.1;
// t 是累计骑行时间。e 为彩蛋经过的时间，负值表示正常骑行。
function pose(t, e = -1, base = 0, phase = 0) {
  let egg = e >= 0,
    time = egg ? e : t,
    wave = sin(time * tau * 2.45),
    eff = egg ? S(e * 2) * S((6.26 - e) * 2) : 0,
    progress = egg
      ? (RIDE_CONFIG.effortCm / 100) * min(1, (Math.floor(e) + S(((e % 1) - 0.24) * 3)) / 6)
      : 0;
  let d = egg ? base + progress : t * speed,
    a = egg ? phase + progress / (1.6 * R) + 0.035 * wave * eff : t * tau * 1.1 + 0.16;
  ride.position.x = progress;
  tilt.rotation.x = 0.013 * sin(a) + eff * 0.023 * wave;
  for (let w of wheels) w.rotation.z = -d / R;
  crank.rotation.z = -a;
  for (let i = 0; i < segments.length; i++)
    segments[i].position.x = ((i * 3.2 - (egg ? base : d) + 224000) % 44.8) - 22.4;
  asphalt.map.offset.x = ((egg ? base : d) * 14) / 48;
  let dip = 0.008 * cos(2 * a),
    hip = V(-0.193 + eff * 0.031, 0.977 + dip + eff * (0.025 + 0.014 * wave), -0.013 * sin(a));
  body.position.copy(hip);
  body.rotation.z = -0.52 - 0.018 * cos(a * 2) - eff * (0.23 + 0.06 * wave);
  body.rotation.x = 0.019 * sin(a);
  body.rotation.y = 0.032 * sin(a);
  let nod = body.localToWorld(V(0.028, 0.477, 0));
  tilt.worldToLocal(nod);
  head.position
    .copy(nod)
    .add(V(0.061 + 0.026 * eff, 0.143 - 0.045 * eff + 0.004 * sin(time * 3.6), 0.005));
  head.rotation.order = 'ZXY';
  head.rotation.set(
    0.086 + 0.015 * cos(a * 2) + eff * (0.033 + 0.023 * wave) + (egg && e > 6.2 ? 0.067 : 0),
    0.714 + 0.085 * sin(t * 1.15) - 0.176 * eff,
    0.157 + 0.019 * sin(time * 3) + eff * 0.018 * wave
  );
  let expr = egg
    ? e > 6.18
      ? 3
      : eff > 0.36
        ? 2
        : 0
    : (t + 0.68) % 3.61 < 0.118 || (t + 0.46) % 7.22 < 0.084
      ? 1
      : 0;
  expressions.forEach((o, i) => (o.visible = i === expr));

  for (let [i, h] of tresses.entries()) {
    h.rotation.x = 0.069 * sin(time * 4.3 - i * 0.82) + 0.066 * sin(time * 6.2 + i);
    h.rotation.z = -0.263 - 0.184 * eff + 0.054 * cos(time * 5.2 + i * 0.7);
    h.rotation.y = 0.39 - head.rotation.y + 0.1 * sin(i * 3.16 + 1.4) + 0.058 * sin(time * 3.4 + i);
  }
  for (let [i, { u, l, f, s }] of legs.entries()) {
    let p = V(bb[0] + s * 0.159 * cos(a), bb[1] - s * 0.159 * sin(a), 0.125 * s);
    pedals[i].position.copy(p);
    f.position.copy(p);
    f.rotation.z = -0.127 * s * cos(a) - 0.044;
    pedals[i].rotation.z = f.rotation.z;
    let ankle = V(-0.092, 0.087, 0).applyQuaternion(f.quaternion).add(p),
      top = hip.clone().add(V(0, -0.006, 0.094 * s)),
      dir = ankle.clone().sub(top),
      dist = dir.length(),
      r = sqrt(max(0.0001, 0.414 ** 2 - dist * dist * 0.25));
    let knee = top
      .clone()
      .lerp(ankle, 0.5)
      .addScaledVector(V(-dir.y, dir.x, 0).normalize(), r);
    knee.z += 0.014 * s;
    along(u, top, knee, 0.413);
    along(l, knee, ankle, 0.414);
  }
  for (let ob of hems) {
    ob.position.copy(hip);
    let h = ob.morphTargetInfluences;
    for (let i = 0; i < 2; i++) {
      let dir = legs[i].l.position.clone().sub(legs[i].u.position);
      h[i] = sat(1.105 + (1.07 * dir.y) / dir.x);
    }
    h[2] = 0.5 + 0.5 * sin(time * 5.5);
    h[3] = sat((-body.rotation.z - 0.52) / 0.34);
  }
  for (let { s, upper, lower, sleeve, hand, panel } of arms) {
    let shoulder = tilt.worldToLocal(body.localToWorld(V(0.002, 0.389, 0.15 * s))),
      wrist = hand.position.clone().add(V(-0.027, 0.01, 0));
    let elbow = shoulder
      .clone()
      .lerp(wrist, 0.48)
      .add(V(-0.051, -0.065 + 0.019 * eff * wave, s * (0.097 + 0.009 * cos(a))));
    along(upper, shoulder, elbow, 0.264);
    along(lower, elbow, wrist, 0.257);
    along(sleeve, elbow.clone().lerp(shoulder, 0.21), elbow.clone().lerp(wrist, 0.53), 0.22);
    panel.position.copy(elbow).add(V(0.082, -0.012, 0.116 * s));
    panel.rotation.z = -0.092 + 0.031 * sin(time * 5 + s) + 0.095 * wave * eff;
  }
  turtle.visible = startLine.visible = egg;
  turtle.position.set(-0.89 + e * 0.285, egg ? 0.004 * sin(12 * e) : 0, 0.38);
  feet.forEach((o, i) => {
    o.rotation.z = 0.62 * sin(e * 10 + i * 3);
    o.position.y = 0.041 + 0.01 * sin(e * 10 + i * 3);
  });
  return progress;
}
let view = 0;
function lens(t, e = -1) {
  let ratio = camera.aspect,
    egg = e >= 0,
    zoom = egg ? S(e * 1.45) * S((3.57 - e) * 2) : 0;
  let angle = egg
      ? 0.27 - 0.2 * S((e - 2.8) * 1.65)
      : [0.351 + 0.084 * sin(t * 0.54), 0.492, 0.105, 0.39][view],
    h = egg ? 2.58 - 1.377 * zoom : [2.596, 1.341, 2.625, 1.26][view],
    y = egg ? 0.898 + 0.47 * zoom : [0.901, 1.392, 0.901, 0.447][view],
    x = egg ? 0.116 + 0.06 * zoom : [0.066, 0.082, 0.07, 0.008][view];
  let D = (h / (2 * Math.tan((camera.fov * pi) / 360))) * max(1, 1.05 / ratio);
  camera.position.set(
    x + sin(angle) * D,
    y + D * (egg ? 0.105 : view === 1 ? 0.024 : 0.108),
    cos(angle) * D
  );
  camera.lookAt(x, y, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function size() {
  camera.aspect = innerWidth / innerHeight;
  renderer.setPixelRatio(min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
size();
window.onresize = size;
function draw(t, e = -1, base = 0, phase = 0, clock = t + Math.max(e, 0)) {
  let dist = pose(t, e, base, phase);
  lens(t, e);
  if (typeof renderScenery === 'function') renderScenery(t, e, clock);
  renderer.render(scene, camera);
  return dist;
}
draw(0);
