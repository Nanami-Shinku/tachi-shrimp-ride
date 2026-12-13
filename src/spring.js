// The frame is in screen coordinates, behind the mirrored 3D pass.
function drawSakura(c, w, h, horizon, seconds, distance) {
  if (!(w > 0 && h > 0 && horizon > 0)) return;
  const { sin, cos, min, max, PI } = Math,
    tau = PI * 2,
    wrap = (x, n) => x - n * Math.floor(x / n);
  const smooth = (x) => ((x = min(1, max(0, x))), x * x * (3 - 2 * x));
  const cycle = (seconds * tau) / 15,
    travel = distance / (0.345 * tau * 1.6 * 1.1 * 15);
  let stock = drawSakura.sprites;
  if (!stock) {
    let seed = 91923;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const any = (list) => list[Math.floor(rand() * list.length)];
    const surface = (width, height) => {
      const a =
        typeof OffscreenCanvas === 'function'
          ? new OffscreenCanvas(width, height)
          : c.canvas.ownerDocument.createElement('canvas');
      a.width = width;
      a.height = height;
      return a.getContext('2d');
    };
    // Little uneven, split-tip petals in four depths of light.
    const petal = new Path2D(
      'M0 0 C-2 0 -9 -6 -6 -11 Q-4 -15 -1 -14 L0 -11 Q3 -17 6 -12 C10 -7 4 -1 0 0Z'
    );
    const palette = [
      ['#b56892', '#d886ae', '#a45986'],
      ['#e88fae', '#f9bbcb', '#d7799d'],
      ['#ffbfd0', '#ffe1e2', '#ed8fab'],
      ['#ffe1e7', '#fff6ee', '#ffb6ca'],
    ];
    const flowers = palette.map(([base, light, shade]) =>
      Array.from({ length: 4 }, (_, i) => {
        const q = surface(52, 52);
        q.translate(26, 26);
        q.scale(1.45, 1.45 - i * 0.208);
        q.rotate(rand() * tau);
        for (let j = 0; j < 5; j++) {
          q.rotate(tau / 5);
          q.fillStyle = shade;
          q.fill(petal);
          q.save();
          q.scale(0.87, 0.92);
          q.translate(0.3, -1.4);
          q.fillStyle = j === 0 || j === 3 ? light : base;
          q.fill(petal);
          q.restore();
        }
        q.fillStyle = '#d56084';
        q.beginPath();
        q.arc(0, 0, 2.8, 0, tau);
        q.fill();
        q.strokeStyle = '#ffdfa5';
        q.lineWidth = 0.55;
        q.fillStyle = '#fff6bb';
        for (let j = 0; j < 7; j++) {
          q.rotate(tau / 7);
          const r = 3 + rand() * 3;
          q.beginPath();
          q.moveTo(0, 0);
          q.lineTo(0, r);
          q.stroke();
          q.fillRect(-0.55, r - 0.5, 1.1, 1.1);
        }
        return q.canvas;
      })
    );
    function branch(v) {
      const q = surface(964, 404);
      q.translate(32, 22);
      const stems = [],
        clouds = [],
        tips = [];
      function shoot(points, width) {
        for (let i = 1; i < points.length; i++) {
          const [x, y] = points[i - 1],
            [u, b] = points[i];
          const a = width * (1 - (i - 1) / points.length) ** 1.4;
          const angle = Math.atan2(b - y, u - x),
            nx = sin(angle),
            ny = -cos(angle);
          stems.push([x, y, u, b, a, max(1.2, a * (1 - 1.2 / points.length)), nx, ny]);
          if (y < 0 && i === 1) continue;
          const n = Math.ceil(Math.hypot(u - x, b - y) / 33);
          for (let k = 0; k < n; k++) {
            const t = (k + 0.15 + rand() * 0.69) / n,
              px = x + (u - x) * t,
              py = y + (b - y) * t;
            const dy = rand() < 0.68 ? -1 : 1,
              l = (20 + rand() * 48) * (i === points.length - 1 ? 0.68 : 1);
            const dir = angle + (1.05 + rand() * 0.48) * dy,
              xx = px + l * cos(dir),
              yy = py + l * sin(dir);
            stems.push([px, py, xx, yy, 1.1 + rand() * 2, 0.72, sin(dir), -cos(dir)]);
            tips.push([xx, yy, dir]);
            if (rand() < 0.78 && xx > 14 && xx < 888) clouds.push([xx, yy, 15 + rand() * 26]);
          }
        }
      }
      const drift = (v - 1) * 20;
      shoot(
        [
          [284, -74],
          [310, 1],
          [339, 47],
          [418, 72],
          [484, 124],
          [574, 131],
          [644, 112],
          [715, 140 + drift],
          [818, 146 + drift],
        ],
        26
      );
      shoot(
        [
          [334, 39],
          [263, 80],
          [220, 141],
          [154, 155],
          [101, 222],
          [56, 235],
        ],
        16
      );
      shoot(
        [
          [216, 144],
          [196, 209],
          [174, 259],
          [164, 294 + drift],
        ],
        6
      );
      shoot(
        [
          [290, -40],
          [212, 18],
          [115, 35],
          [63, 69],
          [20, 63],
        ],
        15
      );
      shoot(
        [
          [417, 71],
          [483, 28],
          [576, 16],
          [659, 38],
          [733, 5],
        ],
        10
      );
      shoot(
        [
          [480, 122],
          [521, 173],
          [593, 201 + drift],
          [640, 252 + drift],
        ],
        6
      );
      shoot(
        [
          [268, 74],
          [300, 108],
          [349, 168],
          [363, 226 - drift],
        ],
        7
      );
      if (v === 2)
        shoot(
          [
            [579, 130],
            [688, 185],
            [722, 187],
            [764, 229],
          ],
          6
        );
      function flower(x, y, r, light) {
        const img = any(flowers[light]);
        q.drawImage(img, x - r, y - r, r * 2, r * 2);
      }
      // Paint the shaded, recessed blossom clusters first.
      for (const [x, y, r] of clouds) {
        for (let k = 0; k < 14; k++) {
          const a = rand() * tau,
            d = sqrtRand() * r * 1.29;
          flower(x + d * cos(a), y + 0.69 * d * sin(a), 9 + rand() * 15, rand() < 0.43 ? 0 : 1);
        }
      }
      function sqrtRand() {
        return Math.sqrt(rand());
      }
      q.lineCap = 'round';
      for (const [x, y, u, b, r, s, nx, ny] of stems) {
        q.fillStyle = r > 7 ? '#53394e' : '#78435a';
        q.beginPath();
        q.moveTo(x + nx * r * 0.5, y + ny * r * 0.5);
        q.lineTo(u + nx * s * 0.5, b + ny * s * 0.5);
        q.lineTo(u - nx * s * 0.5, b - ny * s * 0.5);
        q.lineTo(x - nx * r * 0.5, y - ny * r * 0.5);
        q.closePath();
        q.fill();
        if (r > 4) {
          q.beginPath();
          q.arc(x, y, r * 0.5, 0, tau);
          q.fill();
          q.lineWidth = r * 0.18;
          q.strokeStyle = '#905468';
          q.beginPath();
          q.moveTo(x + nx * r * 0.2, y + ny * r * 0.2);
          q.lineTo(u + nx * s * 0.25, b + ny * s * 0.25);
          q.stroke();
        }
      }
      for (const [x, y, a] of tips) {
        q.save();
        q.translate(x, y);
        q.rotate(a);
        q.scale(1, 0.56);
        q.fillStyle = any(['#94667a', '#a28178', '#8f8474', '#b9b673', '#638c77']);
        q.beginPath();
        q.moveTo(0, 0);
        q.quadraticCurveTo(14, -12, 28, -4);
        q.quadraticCurveTo(12, 4, 0, 0);
        q.fill();
        q.restore();
        flower(x, y, 4 + rand() * 6, 2);
      }
      for (const [x, y, r] of clouds) {
        const shade = rand() * 0.52;
        for (let k = 0; k < 21; k++) {
          const a = rand() * tau,
            d = sqrtRand() * r,
            rx = d * cos(a),
            ry = d * sin(a) * 0.78;
          const light =
            1 +
            Math.min(
              2,
              Math.max(0, Math.floor(1.03 + rand() * 1.22 - shade + (rx * 0.38 - ry) / r))
            );
          flower(x + rx, y + ry, 6 + rand() * 10, light);
        }
        for (let k = 0; k < 4; k++)
          flower(
            x + r * (rand() - 0.45),
            y + r * (rand() - 0.58),
            10 + rand() * 13,
            rand() < 0.54 ? 2 : 3
          );
      }
      return q.canvas;
    }
    const boughs = [branch(0), branch(1), branch(2)];
    const flakes = Array.from({ length: 112 }, (_, i) => ({
      x: rand(),
      y: rand(),
      r: 0.0028 + 0.0051 * rand(),
      tone: any(['#ffcee0', '#fff2ee', '#ff9cb8', '#ffe1ee']),
      phase: rand() * tau,
      freq: (i % 3) + 2,
      depth: (i % 2) + 1,
    }));
    stock = drawSakura.sprites = { boughs, flakes, petal };
  }
  c.save();
  const scale = min(h, horizon / 0.43, w * 1.28),
    ratio = w / h;
  // Every layer wraps beyond both edges. Taper the arch above the rider.
  function canopy(n, layer) {
    const unit = scale * (layer ? 0.00062 : 0.00083);
    const spacing = layer ? 0.71 * w : 0.91 * w;
    const period = n * spacing;
    const start = wrap(travel, 1) * period;
    for (let i = 0; i < n; i++) {
      let r = i / n;
      const sign = layer ? (i % 2 ? -1 : 1) : i % 4 === 1 ? 1 : -1;
      const anchor = (layer ? 0.315 : 0.041) * w;
      const x = wrap(anchor + i * spacing + start + period * 0.32, period) - period * 0.32;
      const s = unit * (0.96 + 0.06 * cos(i * 2.8 + layer));
      const pad = s * 690;
      if (x < -pad || x > w + pad) continue;
      const center = 1 - smooth((Math.abs(x / w - 0.5) - 0.06) / 0.39);
      const lift = (layer ? 145 : 57) + (layer ? 132 : 181) * center + 21 * sin(i * 1.41);
      const phase = cycle * (3 + (i % 2)) + r * tau;
      c.save();
      c.translate(x, -s * lift);
      c.scale(sign * s, s);
      c.rotate(0.012 * sin(phase) + 0.006 * sin(cycle * 7 + i));
      c.globalAlpha *= layer ? 0.71 : 1;
      c.drawImage(stock.boughs[(i + layer) % 3], -337, -8);
      c.restore();
    }
  }
  canopy(4, 1);
  canopy(ratio < 0.82 ? 6 : 4, 0);
  const cap = min(stock.flakes.length, Math.round(51 + 24 * min(2, ratio)));
  const bottom = horizon + 0.32 * h;
  for (let i = 0; i < cap; i++) {
    const p = stock.flakes[i],
      t = cycle * p.freq + p.phase;
    const x =
      wrap((p.x + travel * (1 + p.depth) + seconds / 15) * (w + 0.12 * h), w + 0.12 * h) -
      0.06 * h +
      0.029 * scale * sin(t);
    const descent = wrap(p.y + (seconds * p.freq) / 15, 1) * bottom;
    const y = descent + 0.017 * scale * sin(t * 2 + p.phase);
    const r = p.r * scale;
    const opacity =
      (0.68 + 0.19 * sin(t * 2)) *
      smooth((bottom - descent) / (0.14 * h)) *
      smooth(descent / (0.082 * h));
    if (opacity < 0.02) continue;
    c.save();
    c.translate(x, y);
    c.rotate(t * 2 + 0.8 * sin(t));
    c.scale((r / 7) * (0.28 + 0.74 * Math.abs(cos(t * 3))), r / 9);
    c.globalAlpha *= opacity;
    c.fillStyle = p.tone;
    c.fill(stock.petal);
    c.restore();
  }
  c.restore();
}
