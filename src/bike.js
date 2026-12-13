'use strict';
// 车架、轮组与传动。车轮和曲柄的动画由 ride.js 调度。
const ride = group(scene, '01 | 太刀虾与单车'),
  tilt = group(ride, '重心'),
  bike = group(tilt, '薄荷汽水 · 700C'),
  wheels = [],
  pedals = [];
const R = 0.345,
  bb = [-0.075, 0.302, 0],
  seat = [-0.213, 0.88, 0],
  front = [0.544, R, 0],
  rear = [-0.556, R, 0];
for (let j = 0; j < 2; j++) {
  let w = group(bike, j ? '前轮' : '后轮', j ? front : rear);
  wheels.push(w);
  for (let [a, r, c] of [
    [0.328, 0.017, black],
    [0.31, 0.012, ink],
    [0.301, 0.005, steel],
    [0.316, 0.006, 'be8152'],
  ])
    ring(w, [0, 0, 0], a, r, c, '轮组', 112);
  for (let s of [-1, 1]) {
    ring(w, [0, 0, 0.014 * s], 0.319, 0.0025, 'ffcf93', '胎侧金线', 96);
    ring(w, [0, 0, 0.011 * s], 0.307, 0.0018, aqua, '轮圈', 96);
    for (let i = 0; i < 14; i++) {
      let t = ((i + s * 0.25) * tau) / 14,
        h = t + (i % 2 ? 0.65 : -0.65);
      bar(
        w,
        [0.024 * cos(h), 0.024 * sin(h), s * 0.038],
        [0.303 * cos(t), 0.303 * sin(t), s * 0.003],
        0.00175,
        i % 2 ? '6a7893' : '94abc7',
        '交叉辐条'
      );
    }
    for (let m = 0; m < 3; m++)
      for (let i = 0; i < 3; i++) {
        let a = (tau * m) / 3 + i * 0.038;
        box(
          w,
          [0.311 * cos(a), 0.311 * sin(a), s * 0.012],
          [0.009, 0.006, 0.001],
          i ? cream : red,
          '轮标'
        ).rotation.z = a + 0.35;
      }
    bar(w, [0, 0, s * 0.027], [0, 0, s * 0.044], 0.029, lagoon, '花鼓');
  }
  bar(w, [0, 0, -0.076], [0, 0, 0.076], 0.017, steel, '快拆轴');
  ring(w, [0, 0, 0.047], 0.072, 0.0055, steel, '碟刹');
  for (let i = 0; i < 8; i++) {
    let a = (i * pi) / 4;
    bar(
      w,
      [0.02 * cos(a + 0.36), 0.02 * sin(a + 0.36), 0.047],
      [0.07 * cos(a), 0.07 * sin(a), 0.047],
      0.0042,
      '72849c',
      '刹车盘'
    );
  }
  ball(w, [0, 0, 0.077], [0.012, 0.012, 0.006], gold);
}
const lug = [0.365, 0.786, 0],
  fork = [0.412, 0.658, 0];
function frame(a, b, r, c = aqua) {
  bar(bike, a, b, r, c, '车架');
  for (let [f, h, m] of [
    [0.04, 0.066, lagoon],
    [0.07, 0.081, gold],
    [0.818, 0.84, cream],
    [0.85, 0.93, lagoon],
    [0.93, 0.955, gold],
  ])
    bar(bike, vec(a).lerp(vec(b), f), vec(a).lerp(vec(b), h), r * 1.035, m, '烤漆饰带');
}
frame(bb, [-0.189, 0.782, 0], 0.022);
frame([-0.18, 0.743, 0], lug, 0.021);
frame(bb, fork, 0.03);
frame(fork, lug, 0.033, lagoon);
bar(bike, [-0.185, 0.76, 0], seat, 0.016, black, '座杆');
bar(bike, lug, [0.336, 0.886, 0], 0.017, steel);
bar(bike, [0.34, 0.869, 0], [0.486, 0.918, 0], 0.02, ink);
bar(bike, [0.338, 0.852, 0], [0.33, 0.887, 0], 0.024, ruby);
ball(bike, seat, [0.141, 0.024, 0.074], black, '车座');
ball(bike, [-0.213, 0.893, 0], [0.134, 0.016, 0.073], '73394a');
for (let s of [-1, 1]) {
  let d = [rear[0], R, s * 0.061];
  bar(bike, [-0.182, 0.75, s * 0.01], d, 0.011, aqua);
  bar(bike, d, [-0.075, 0.302, s * 0.033], 0.014, lagoon);
  path(
    bike,
    [
      [0.412, 0.66, 0],
      [0.454, 0.571, 0.045 * s],
      [0.51, 0.399, 0.059 * s],
      [0.544, R, 0.062 * s],
    ],
    0.018,
    aqua,
    '前叉'
  );
  bar(bike, [0.492, 0.455, 0.058 * s], [0.509, 0.401, 0.058 * s], 0.0187, lagoon);
  path(
    bike,
    [
      [0.48, 0.918, 0],
      [0.49, 0.927, 0.15 * s],
      [0.555, 0.95, 0.216 * s],
      [0.598, 0.92, 0.231 * s],
      [0.612, 0.836, 0.23 * s],
      [0.555, 0.794, 0.226 * s],
      [0.458, 0.79, 0.226 * s],
    ],
    0.014,
    ink,
    '弯把'
  );
  bar(bike, [0.46, 0.79, 0.226 * s], [0.476, 0.79, 0.226 * s], 0.016, gold);
  path(
    bike,
    [
      [0.488, 0.928, 0.17 * s],
      [0.53, 0.955, 0.209 * s],
      [0.57, 0.983, 0.22 * s],
      [0.567, 0.993, 0.22 * s],
    ],
    0.022,
    black,
    '手变'
  );
  path(
    bike,
    [
      [0.593, 0.974, 0.224 * s],
      [0.64, 0.928, 0.225 * s],
      [0.655, 0.852, 0.23 * s],
    ],
    0.006,
    steel,
    '刹把'
  );
  path(
    bike,
    [
      [0.575, 0.97, 0.23 * s],
      [0.623, 0.91, 0.177 * s],
      [0.48, 0.774, 0.09 * s],
      [0.36, 0.756, 0.02 * s],
    ],
    0.003,
    ink,
    '刹车线'
  );
}
let label = paint('SHRIMP', 512, 58, (c, w, h) => {
  c.fillStyle = '#15bcb7';
  c.fillRect(0, 0, w, h);
  c.font = 'italic 900 52px Arial';
  c.textAlign = 'center';
  c.fillStyle = '#133452';
  c.translate(512, 0);
  c.scale(-1, 1);
  c.fillText('S H R I M P    0 7', 256, 48);
});
mesh(bike, new T.PlaneGeometry(0.313, 0.035), label, [0.158, 0.473, 0.0304], '车标').rotation.z =
  0.63;
const crank = group(bike, '曲柄', bb);
for (let [x, y, r, z, g] of [
  [0, 0, 0.099, 0.074, crank],
  [-0.556, R, 0.062, 0.074, bike],
]) {
  ring(g, [x, y, z], r, 0.0065, black, '齿盘');
  ring(g, [x, y, z], r * 0.86, 0.004, steel);
  for (let i = 0; i < 6; i++) {
    let a = (i * pi) / 3;
    bar(g, [x, y, z], [x + r * cos(a), y + r * sin(a), z], 0.009, ink);
    ball(g, [x + r * 0.72 * cos(a), y + r * 0.72 * sin(a), z + 0.009], [0.005, 0.005, 0.004], gold);
  }
  for (let i = 0; i < 32; i++) {
    let a = (i * tau) / 32;
    box(g, [x + r * cos(a), y + r * sin(a), z], [0.02, 0.007, 0.008], steel).rotation.z = a;
  }
}
for (let s of [-1, 1]) {
  let p = [-0.556, R + s * 0.063, 0.074],
    q = [-0.075, 0.302 + 0.1 * s, 0.074];
  bar(bike, p, q, 0.0045, black, '链条');
  for (let i = 0; i < 30; i++)
    bar(
      bike,
      vec(p).lerp(vec(q), i / 30),
      vec(p).lerp(vec(q), (i + 0.48) / 30),
      0.005,
      '9d8a78',
      '链节'
    );
  bar(crank, [0, 0, 0.085 * s], [s * 0.159, 0, 0.085 * s], 0.012, ink, '曲柄臂');
  bar(crank, [0.159 * s, 0, 0.077 * s], [0.159 * s, 0, 0.151 * s], 0.009, steel);
  pedals.push(box(bike, [0, 0, 0.124 * s], [0.088, 0.015, 0.087], black, '踏板'));
}
bar(crank, [0, 0, -0.1], [0, 0, 0.1], 0.022, lagoon, '中轴');
