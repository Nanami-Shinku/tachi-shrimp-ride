// All shell ages are derived from the clock. Seeking, pausing and exporting
// an individual frame require no particle history or mutable random state.
function drawHanabi(c, w, h, horizon, seconds, distance) {
  if (!(w > 0 && h > 0 && horizon > 0)) return;
  const tau = Math.PI * 2,
    sky = horizon,
    d = Math.min(sky, w * 0.41);
  const smooth = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
  const cycle = 15,
    time = ((seconds % cycle) + cycle) % cycle;
  const drift = 0.019 * Math.atan((distance || 0) / 95);
  const px = Math.min(2, Math.max(0.68, h / 900));
  // Time, horizontal position, altitude on the sky, radius, palette, droop.
  // Shells on opposite sides take turns, with a short staggered finale.
  const score = [
    [0.49, 0.238, 0.42, 0.293, 1, 0.13],
    [1.28, 0.876, 0.52, 0.156, 2, 0.1],
    [2.02, 0.743, 0.359, 0.275, 3, 0.18],
    [2.91, 0.13, 0.44, 0.264, 0, 0.16],
    [3.16, 0.248, 0.58, 0.133, 4, 0.1],
    [4.11, 0.807, 0.397, 0.313, 1, 0.125],
    [5.02, 0.205, 0.352, 0.275, 2, 0.27],
    [5.96, 0.711, 0.478, 0.183, 0, 0.13],
    [6.35, 0.876, 0.411, 0.235, 4, 0.107],
    [7.06, 0.145, 0.519, 0.168, 3, 0.13],
    [7.48, 0.263, 0.357, 0.268, 0, 0.159],
    [8.49, 0.785, 0.347, 0.292, 2, 0.245],
    [9.48, 0.194, 0.392, 0.302, 3, 0.115],
    [10.32, 0.872, 0.535, 0.165, 0, 0.09],
    [10.69, 0.731, 0.401, 0.245, 1, 0.136],
    [11.75, 0.145, 0.425, 0.254, 4, 0.12],
    [12.64, 0.848, 0.408, 0.248, 3, 0.14],
    [13.2, 0.264, 0.475, 0.173, 2, 0.105],
    [14.05, 0.131, 0.467, 0.236, 1, 0.16],
    [14.24, 0.775, 0.378, 0.323, 0, 0.13],
    [14.79, 0.898, 0.547, 0.132, 2, 0.091],
  ];
  const colors = [
    ['#ff4574', '#ffab52', '#ffdf8a'],
    ['#42d6ff', '#9575ff', '#fff3b3'],
    ['#ffaf46', '#ff7337', '#fff6ab'],
    ['#ba66ff', '#ff6197', '#65deff'],
    ['#57ffcb', '#51baff', '#ffe581'],
  ];
  c.save();
  const opacity = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  function fill(path, color, alpha) {
    if (alpha <= 0.001) return;
    c.globalAlpha = opacity * Math.min(1, alpha);
    c.fillStyle = color;
    c.fill(path);
  }
  function stroke(path, color, width, alpha) {
    if (alpha <= 0.001) return;
    c.globalAlpha = opacity * Math.min(1, alpha);
    c.lineWidth = width * px;
    c.strokeStyle = color;
    c.stroke(path);
  }
  function haze(x, y, radius, color, alpha) {
    if (alpha < 0.004 || radius < 0.1) return;
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(0.39, color + '70');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.globalAlpha = opacity * Math.min(1, alpha);
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  function star(path, x, y, r) {
    path.moveTo(x - r, y);
    path.lineTo(x - 0.14 * r, y - 0.13 * r);
    path.lineTo(x, y - r * 1.32);
    path.lineTo(x + 0.14 * r, y - 0.13 * r);
    path.lineTo(x + r, y);
    path.lineTo(x + 0.14 * r, y + 0.13 * r);
    path.lineTo(x, y + r * 1.32);
    path.lineTo(x - 0.14 * r, y + 0.13 * r);
    path.closePath();
  }
  for (let id = 0; id < score.length; id++) {
    const [when, sx, sy, size, tint, gravity] = score[id];
    const flight = 0.62 + size * 0.62,
      life = 1.38 + size * 1.81;
    const t = ((time - when + cycle + flight) % cycle) - flight;
    if (t >= life) continue;
    const x = (sx + drift) * w,
      y = sy * sky,
      R = size * d;
    const palette = colors[tint],
      gold = '#ffac48';
    let seed = (id + 67) * 123347;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    // Rising rocket. The propellant trace outlives the ignition flash.
    if (t < 0.33) {
      const trail = new Path2D(),
        grains = new Path2D();
      const strength = smooth((t + flight) / 0.19) * smooth((0.33 - t) / 0.33);
      let X = x,
        Y = y;
      for (let j = 0; j <= 24; j++) {
        const f = Math.max(0, (-t + j * 0.018) / flight);
        if (f > 1) break;
        const u =
          x + R * f * (0.13 * Math.sin(id * 5) - 0.075 * f) + d * 0.002 * Math.sin(f * 14) * f;
        const v = y + (0.815 * sky - y) * f * (0.57 + 0.43 * f);
        if (j === 0) {
          X = u;
          Y = v;
          trail.moveTo(u, v);
        } else if (j < 13) trail.lineTo(u, v);
        if (j > 3) grains.rect(u + (random() - 0.5) * j * px * 0.29, v, px, px * 1.45);
      }
      stroke(trail, gold, 3.6, 0.1 * strength);
      stroke(trail, '#ffe299', 0.86, 0.68 * strength);
      fill(grains, gold, 0.58 * strength);
      if (t < 0) {
        haze(X, Y, px * 12, gold, 0.76 * strength);
        haze(X, Y, px * 3.1, '#fffaeb', strength);
        continue;
      }
    }
    // Re-seed for the burst so crossing the end of the launch trail never
    // changes the directions or brightness of the burning stars.
    seed = (id + 17) * 513931;
    const age = t / life,
      flash = Math.exp(-13 * t),
      fade = 1 - smooth((age - 0.49) / 0.51);
    const norm = Math.min(1, size / 0.24);
    haze(x, y, R * (0.54 + 0.97 * smooth(t * 2)), palette[0], (0.26 + flash * 0.4) * fade);
    haze(x, y, R * 0.43, '#ff8949', 0.53 * Math.exp(-3.5 * t));
    haze(x, y, R * 0.174, '#fffadd', 0.97 * flash);
    const glints = new Path2D(),
      embers = new Path2D(),
      sparks = new Path2D();
    const rings = size < 0.18 ? 2 : 3;
    for (let k = 0; k < rings; k++) {
      const count = Math.round([68, 39, 20][k] * (0.58 + 0.42 * norm));
      const tails = new Path2D(),
        tips = new Path2D(),
        dots = new Path2D();
      const color = palette[k],
        radius = R * [1, 0.71, 0.4][k];
      const rot = random() * tau;
      for (let i = 0; i < count; i++) {
        const theta = rot + (tau * (i + 0.36 * random())) / count;
        const velocity = radius * (0.913 + 0.15 * random());
        const dx = velocity * Math.cos(theta),
          dy = velocity * Math.sin(theta);
        const wind = R * (0.024 + 0.033 * random()),
          weight = R * gravity * (0.83 + 0.33 * random());
        const start = t - 0.034 * random() - k * 0.023;
        const stop = life * (0.67 + 0.33 * random()) * (1 - k * 0.098);
        const phase = random() * tau,
          twinkle = 0.5 + 0.5 * Math.sin(t * 19 + phase);
        const flicker = random(),
          width = (0.67 + 0.69 * random()) * px;
        if (start <= 0 || start >= stop) continue;
        const f = 1 - smooth((start / stop - 0.61) / 0.39);
        const exp = Math.exp(-2.34 * start),
          growth = 1 - exp;
        const u = x + dx * growth + wind * start * start,
          v = y + dy * growth + weight * start * start;
        // Only colour the sky; the skyline below is kept clean.
        if (v > sky * 0.763 || flicker > f + 0.09 * twinkle) continue;
        const trailAge = Math.min(
          start,
          (0.22 + (tint === 2 ? 0.56 : 0.35) * growth) * (0.85 + 0.29 * flicker) * f
        );
        let prevX = u,
          prevY = v;
        for (let j = 1; j <= 5; j++) {
          const a = start - trailAge * j * 0.2,
            r = 1 - Math.exp(-2.34 * a);
          const ux = x + dx * r + wind * a * a,
            vy = y + dy * r + weight * a * a;
          if (j === 1) tips.moveTo(u, v);
          if (j < 3) tips.lineTo(ux, vy);
          else {
            if (j === 3) tails.moveTo(prevX, prevY);
            tails.lineTo(ux, vy);
          }
          if (j > 2 && Math.sin(phase * 7 + j * 2.24 + t * 9) > 0.15) {
            const a1 = width * 0.86;
            embers.rect(ux + px * Math.sin(phase + j) * j * 0.31, vy, a1, a1);
          }
          prevX = ux;
          prevY = vy;
        }
        const l = width * (0.69 + 0.47 * twinkle) * f;
        dots.moveTo(u + l * 1.23, v);
        dots.arc(u, v, l * 1.23, 0, tau);
        sparks.rect(u - l * 0.53, v - l * 0.53, l * 1.06, l * 1.06);
        if (twinkle > 0.79 && i % 4 === 0)
          star(glints, u, v, l * (2.3 + (4.8 * (twinkle - 0.79)) / 0.21));
      }
      const a = fade * norm * (1 - 0.17 * k) * smooth(t * 13);
      stroke(tails, gold, 0.9, 0.58 * a);
      stroke(tips, color, 4.6, 0.088 * a);
      stroke(tips, color, 1.44, 0.76 * a);
      stroke(tips, '#ffe7a1', 0.62, 0.59 * a);
      stroke(dots, color, 4.6, 0.091 * a);
      fill(dots, color, 0.97 * a);
    }
    star(glints, x, y, R * (0.16 * flash + 0.031 * Math.exp(-3.8 * t)));
    fill(embers, gold, 0.83 * fade);
    fill(sparks, '#fffae4', 0.99 * fade);
    fill(glints, '#fff8dc', 0.88 * fade);
    // Short broken reflections on the ripples. Separate random sequence so
    // individual streaks only shimmer in place and never jump between frames.
    seed = 311937 * (id + 9);
    const water = new Path2D(),
      ripple = new Path2D();
    for (let i = 0; i < 48; i++) {
      const f = random(),
        wave = Math.sin(t * 6 + random() * tau);
      const len = R * (0.02 + 0.126 * random()) * (1 - f * 0.48) * (0.82 + 0.18 * wave);
      const X = x + R * ((random() - 0.5) * (0.18 + f * 0.56) + 0.03 * wave);
      const Y = sky + d * (0.012 + f * 0.342 + 0.004 * Math.sin(i * 2 + t * 3));
      (i % 5 === 0 ? ripple : water).rect(X - len / 2, Y, len, px * (0.48 + random()));
    }
    const reflection = norm * fade * (0.68 + 0.32 * flash);
    fill(water, palette[0], 0.6 * reflection);
    fill(ripple, '#ffe4a6', 0.63 * reflection);
  }
  c.restore();
}
