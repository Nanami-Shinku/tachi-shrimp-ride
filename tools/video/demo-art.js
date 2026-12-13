// Serialized by Playwright and run in the animation page, with its global rendering API.
module.exports = async function installDemoArt({ cfg, records, data }) {
  const { fps, duration: count, start, end } = cfg,
    W = 1920,
    H = 1080;
  const panels = await Promise.all(
    data.map(async (b) => {
      if (!b) return null;
      let p = new Image();
      p.src = b;
      await p.decode();
      return p;
    })
  );
  const out = document.createElement('canvas'),
    c = out.getContext('2d', { alpha: false });
  out.width = W;
  out.height = H;
  const mini = document.createElement('canvas'),
    cc = mini.getContext('2d', { alpha: false });
  const at = (b) => Math.round((60 * fps * b) / cfg.bpm) + (b > cfg.boostBeat ? end - start : 0);
  const sky = '#8effef',
    sun = '#ffec83',
    ink = '#0b2746',
    scarlet = '#ff384e',
    white = '#fffdf7';
  const face = 'Microsoft YaHei',
    kai = 'KaiTi',
    num = 'Arial';
  function box(x, y, w, h, r, fill, line, wide = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = wide;
      c.stroke();
    }
  }
  function seg(pts, color, width, seal = false) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    if (seal) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    } else {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
  }
  function txt(
    str,
    x,
    y,
    sz,
    fg = white,
    heavy = 800,
    align = 'left',
    font = face,
    outline = 0,
    col = ink,
    style = ''
  ) {
    c.save();
    c.font = style + ' ' + heavy + ' ' + sz + 'px "' + font + '",sans-serif';
    c.lineJoin = 'round';
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (outline) {
      c.lineWidth = outline;
      c.strokeStyle = col;
      c.strokeText(str, x, y);
    }
    c.fillStyle = fg;
    c.fillText(str, x, y);
    c.restore();
  }
  function soft(a = 0.5, blur = 12, dy = 4) {
    c.shadowColor = 'rgba(0,24,55,' + a + ')';
    c.shadowBlur = blur;
    c.shadowOffsetY = dy;
  }
  function off() {
    c.shadowColor = 'transparent';
    c.shadowOffsetY = 0;
    c.shadowBlur = 0;
  }
  function glow(x, y, r, clr) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    let grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, clr);
    grad.addColorStop(1, 'transparent');
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function glint(x, y, r, color = white) {
    c.save();
    c.translate(x, y);
    c.rotate(0.19);
    c.scale(r, r);
    c.beginPath();
    c.moveTo(0, -1.33);
    for (let k = 0; k < 4; k++) {
      c.quadraticCurveTo(0.075, -0.07, 1.33, 0);
      c.rotate(pi / 2);
    }
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  function gridWave(x, y, w, color) {
    for (let i = 0; i < 2; i++) {
      c.beginPath();
      c.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        let d = w / 4;
        c.bezierCurveTo(x + d * 0.35, y - 16, x + 0.61 * d, y + 16, x + d, y);
        x += d;
      }
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.stroke();
      x -= w;
      y += 12;
    }
  }
  function accent(s, x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.transform(1, 0, -0.095, 1, 0, 0);
    soft(0.34, 15, 12);
    txt(s, 0, 7, size, ink, 'bold', 'left', kai, 16, ink);
    off();
    txt(s, 0, 0, size, color, 'bold', 'left', kai, 10, ink);
    txt(s, 0, 0, size, color, 'bold', 'left', kai, 2.4, color);
    c.restore();
  }
  function headTitle(f) {
    let b = f / at(1);
    c.save();
    let grad = c.createLinearGradient(0, 0, 1050, 60);
    grad.addColorStop(0, '#083e82a6');
    grad.addColorStop(0.5, '#004e9864');
    grad.addColorStop(1, '#13487d00');
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);
    c.translate(102, 236);
    c.rotate(-0.055);
    let dt = S(f / 16);
    c.save();
    c.translate(-33 * (1 - dt), 0);
    box(0, -62, 349, 60, 10, ink);
    txt('吉星派对', 19, -30, 33, sky);
    txt('×', 172, -30, 29, white, 700, 'center', num);
    txt('3D 同人', 204, -30, 32, white);
    gridWave(380, -35, 148, white);
    c.restore();
    c.save();
    c.translate(-38 * (1 - dt), -21 * (1 - dt));
    accent('太刀虾', -4, 115, 208, white);
    c.restore();
    let k = S((f - 6) / 17);
    c.save();
    c.translate(-43 * (1 - k), 22 * (1 - k));
    accent('海边蹬单车', -3, 308, 162, sun);
    c.restore();
    c.save();
    let q = S((f - 23) / 14);
    c.globalAlpha = q;
    c.translate(8, 469);
    c.scale(0.92 + q * 0.08, 0.87 + 0.13 * q);
    c.transform(1, 0, -0.12, 1, 0, 0);
    soft(0.33, 15, 8);
    box(0, -46, 675, 101, 17, scarlet, '#fff7ea', 5);
    off();
    seg(
      [
        [63, -31],
        [36, 7],
        [58, 7],
        [46, 37],
        [91, -6],
        [66, -6],
        [83, -31],
      ],
      sun,
      1,
      true
    );
    txt('全力蹬，能有多快？', 105, 5, 62, white, 900, 'left', face, 1.6, white);
    c.restore();
    glint(663, 95, 20 + 5 * sin(3.2 * b), sun);
    glint(702, 54, 9 + 3 * cos(b));
    glint(861, 327, 13 + 4 * sin(3 * b));
    c.restore();
  }
  function equalizer(x, y, t, k = 1) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    for (let i = 0; i < 5; i++) {
      let h = 6 + 22 * (0.5 + 0.5 * sin(t * 9.1 + i * 0.96)) * (0.7 + 0.3 * sin(t * 6 - i));
      box(i * 7, -h / 2, 4.7, h, 2, i === 2 ? sun : sky);
    }
    c.restore();
  }
  function songCredit(s, x, y, t, a = 1) {
    c.save();
    c.globalAlpha *= a;
    let width = s.length * 29 + 109;
    box(x, y, width, 56, 29, '#091f3eda', '#c5f5ff70', 1.3);
    equalizer(x + 23, y + 28, t);
    txt(s, x + 71, y + 29, 28, white, 700);
    c.restore();
  }
  // Each entry is anchored to a real change in the application's navigation state.
  const labels = [
    [8, 12.8, 'M', '音乐开关', '沿海追拍'],
    [12.8, 16, 'B', '切换背景', '去看樱花吧！'],
    [16, 19.75, 'B', '切换背景', '樱花海湾'],
    [19.75, 23.35, 'C', '切换镜头', '人物近景'],
    [23.35, 26, '空格', '暂停 / 继续', '定格这一帧'],
    [26, 28, '空格', '暂停 / 继续', '继续出发！'],
    [28, 30, 'C', '切换镜头', '侧面全景'],
    [30, 33, '', '四档倍速', '1×', 'speed'],
    [33, 36, '', '四档倍速', '1.5×', 'speed'],
    [36, 39, '', '四档倍速', '2×', 'speed'],
    [39, 42, '', '四档倍速', '3×', 'speed'],
    [42, 43.75, '', '正常骑行', '回到原速'],
    [43.75, 47.95, 'C', '切换镜头', '单车特写'],
    [47.95, 50.42, 'B', '切换背景', '花火夜港'],
    [50.42, 53, 'F', '全屏切换', '全屏看烟花'],
    [53, 55.45, 'H', '隐藏界面', ''],
    [58, 60, 'H', '恢复界面', ''],
    [60, 62.8, '', '回到 2×', '再快一点？'],
    [62.8, 66, '', '隐藏彩蛋', '试试全力蹬！', 'boost'],
    [66.01, 70, '', '原曲续播', '自动回到 2×'],
    [70, 74, '', '正常骑行', '还是慢慢骑吧'],
  ];
  function label(f) {
    if (f >= start && f < end) return;
    let item = labels.find((v) => f >= at(v[0]) && f < at(v[1]));
    if (!item) return;
    let [lo, hi, key, top, name, type] = item,
      dl = f - at(lo),
      dh = at(hi) - f,
      alpha = S(dl / 6) * S(dh / 6),
      first = 1 - S(dl / 11);
    c.save();
    c.globalAlpha = alpha;
    c.translate(70 - first * 28, 68);
    let ew = key === '空格' ? 94 : 57,
      tw = top.length * 30 + (key ? ew + 49 : 53);
    let col = type === 'boost' ? sun : sky;
    soft(0.19, 8, 4);
    box(0, 0, tw, 62, 15, type === 'boost' ? '#c9203b' : '#0d2949ed', '#fff8ed77', 1.65);
    off();
    if (key) {
      box(6, 6, ew, 50, 10, col);
      txt(
        key,
        6 + ew / 2,
        33,
        key.length > 1 ? 27 : 34,
        ink,
        900,
        'center',
        key.length > 1 ? face : num
      );
      txt(top, ew + 23, 33, 29, white);
    } else {
      box(16, 17, 6, 28, 3, col);
      txt(top, 35, 33, 29, white);
    }
    if (type === 'speed') {
      let pop = 1 + 0.135 * sin(pi * sat(dl / 16));
      c.save();
      c.translate(11, 137);
      c.scale(pop, pop);
      soft(0.35, 12, 6);
      txt(name, 0, 0, 133, sun, 900, 'left', num, 13, ink, 'italic');
      c.restore();
      soft(0.42, 10, 4);
      txt('音乐保持原速', 4, 240, 35, white, 800, 'left', face, 6, ink);
    } else if (name) {
      c.translate(1, 116);
      c.transform(1, 0, -0.05, 1, 0, 0);
      soft(0.42, 15, 5);
      txt(name, 0, 0, 62, type === 'boost' ? sun : white, 900, 'left', face, 8, ink);
      off();
      txt(
        name,
        0,
        0,
        62,
        type === 'boost' ? sun : white,
        900,
        'left',
        face,
        1,
        type === 'boost' ? sun : white
      );
    }
    c.restore();
  }

  function stateAt(f) {
    let idx = 0;
    while (idx < records.length - 1 && records[idx + 1].frame <= f) idx++;
    let t = 0,
      clock = 0;
    for (let i = 0; i <= idx; i++) {
      let o = records[i],
        dt = ((i === idx ? f : records[i + 1].frame) - o.frame) / fps;
      if (o.playing) {
        clock += dt;
        if (o.egg < 0) t += dt * o.rate;
      }
    }
    return { idx, t: t + 0.405, clock, r: records[idx] };
  }
  function rectFor(frame, id) {
    let j = records.findIndex((x) => x.frame === frame);
    if (j < 0) j = stateAt(frame).idx;
    return records[j].rects[id] || records[max(0, j - 1)].rects[id];
  }
  function halo(rect, intensity, color = sun, fill = false) {
    if (!rect || intensity <= 0) return;
    let [x, y, w, h] = rect;
    c.save();
    c.globalAlpha *= intensity;
    soft(0.22, 12, 2);
    box(x - 4, y - 4, w + 8, h + 8, h * 0.49, fill ? '#ffee990c' : null, color, 4);
    c.restore();
  }
  function cursor(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(-0.14);
    c.lineJoin = 'round';
    c.lineWidth = 4;
    c.strokeStyle = ink;
    c.fillStyle = white;
    soft(0.5, 7, 4);
    c.beginPath();
    c.moveTo(0, 0);
    for (let [a, b] of [
      [6, 40],
      [16, 30],
      [24, 46],
      [33, 42],
      [25, 26],
      [40, 25],
    ])
      c.lineTo(a, b);
    c.closePath();
    c.fill();
    off();
    c.stroke();
    c.restore();
  }
  function pointers(f, r) {
    // Combine clicks in the same panel into one cursor move.
    let cues = [
      ['sound', 9.45, 0],
      ['pick', 14, 1],
      ['sakura', 16, 1],
      ['cam', 20, 1],
      ['s1', 30, 1],
      ['s15', 33, 1],
      ['s2', 36, 1],
      ['s3', 39, 1],
      ['normal', 42, 1],
      ['full', 50, 1],
      ['s2', 60, 1],
      ['go', 66, 1],
      ['normal', 70, 1],
    ];
    let prevPoint = null,
      point = null;
    for (let j = 0; j < cues.length; j++) {
      let [id, b, click] = cues[j],
        ff = at(b),
        gap = f - ff,
        rect = rectFor(ff, id);
      if (!rect) continue;
      let [x, y, w, h] = rect,
        x0 = x + w * 0.66,
        y0 = y + h * 0.69;
      if (gap >= 0 && gap < 26 && click) {
        let p = gap / 26;
        c.save();
        c.globalAlpha = (1 - p) * 0.93;
        c.strokeStyle = white;
        c.lineWidth = 3.2 * (1 - p) + 1;
        c.beginPath();
        c.arc(x0, y0, 8 + 54 * (1 - (1 - p) ** 2), 0, tau);
        c.stroke();
        c.restore();
      }
      if (id === 'sound' && gap > -23 && gap < 70)
        halo(rect, S((gap + 23) / 11) * S((70 - gap) / 12), sky);
      if (gap > -28 && gap < (id === 'sakura' ? 0 : 25) && click)
        halo(rect, S((gap + 28) / 17) * S((25 - gap) / 15), sun, true);
      if (id === 'go' && f >= at(63) && f < start) halo(rect, 0.66 + 0.29 * cos(f * 0.23), sun);
      let last = prevPoint;
      prevPoint = [x0, y0, ff];
      if (id === 'sakura' && gap > 0) continue;
      if (!click || gap > 48 || gap < -39) continue;
      let u = S((gap + 39) / 31),
        next = cues[j + 1],
        near = last && ff - last[2] < 96;
      let ox = near ? last[0] : x0 + (y0 > 550 ? 70 : -70),
        oy = near ? last[1] : y0 + 95;
      let fade = near ? 1 : S((gap + 39) / 8);
      if (!next || at(next[1]) - ff > 96) fade *= S((42 - gap) / 14);
      if (gap > 0 && next && at(next[1]) - f <= 39) continue;
      point = [
        mix(ox, x0, u),
        mix(oy, y0, u) - 19 * sin(u * pi),
        1.04 - 0.23 * Math.exp(-((gap / 4) ** 2)),
        fade,
      ];
    }
    if (point) {
      c.save();
      c.globalAlpha = point[3];
      cursor(...point);
      c.restore();
    }
    let highlights = [
      [24, 'play'],
      [26, 'play'],
      [28, 'cam'],
      [43, 'cam'],
      [47, 'cam'],
      [48, 'pick'],
      [67, 's2'],
      [71, 'pick'],
    ];
    for (let [b, id] of highlights) {
      let gap = f - at(b);
      if (gap >= -2 && gap < 38) halo(r.rects[id], S((gap + 3) / 6) * S((38 - gap) / 14), sky);
    }
  }
  function tutorial(f, v) {
    let { r, idx } = v;
    if (f >= start && f < end) {
      const e = (f - start) / fps;
      let a = S(e / 0.15) * S((3.25 - e) / 0.25);
      if (a > 0.001) songCredit(cfg.boostTitle, 1602, 65, e, a);
      if (e < 2.95) {
        c.save();
        c.globalAlpha = a;
        box(65, 62, 253, 59, 14, '#0d2949ed');
        box(72, 68, 76, 46, 9, sky);
        txt('Esc', 110, 93, 27, ink, 800, 'center', num);
        txt('提前返回', 161, 93, 30);
        c.restore();
      }
      return;
    }
    if (r.clean) {
      label(f);
      return;
    }
    let k = S((f - at(8) + 1) / 12) * S((at(53) - f) / 8);
    if (f >= at(58)) k = S((f - at(58) + 1) / 8);
    if (f >= end) k = S((f - end) / 9);
    if (f > at(73)) k *= S((count - f) / 18);
    if (k > 0.01) {
      c.save();
      c.globalAlpha = k;
      let g = c.createLinearGradient(0, 803, 0, 1080);
      g.addColorStop(0, '#051a3900');
      g.addColorStop(1, '#071c4699');
      c.fillStyle = g;
      c.fillRect(0, 803, 1920, 277);
      c.drawImage(panels[idx], 0, 0, W, H);
      if (f >= end && f < at(70))
        halo(r.rects.sound, 0.8 * S((f - end) / 8) * S((at(70) - f) / 14), sky);
      pointers(f, r);
      c.restore();
    }
    label(f);
  }
  function flash(f) {
    // Camera stop, then play. Hold the same simulation time during the pause.
    if (f >= at(24) && f < at(26)) {
      let p = sat((f - at(24)) / 13);
      c.save();
      c.globalAlpha = 1 - p;
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.restore();
      c.save();
      c.lineCap = 'round';
      let cx = 920,
        cy = 388,
        d = 231 + 70 * (1 - p) ** 2;
      for (let x of [-1, 1])
        for (let y of [-1, 1]) {
          seg(
            [
              [cx + (d - 42) * x, cy + d * y],
              [cx + d * x, cy + d * y],
              [cx + d * x, cy + (d - 42) * y],
            ],
            '#ffffffdb',
            6
          );
        }
      c.restore();
    }
    for (let b of [16, 48, 71]) {
      let delta = f - at(b);
      if (delta >= 0 && delta < 13) {
        c.save();
        c.fillStyle = b === 48 ? '#c1a5ff' : '#fff6ed';
        c.globalAlpha = 0.3 * (1 - delta / 13) ** 2;
        c.fillRect(0, 0, W, H);
        c.restore();
      }
    }

    if (f > count - 23) {
      c.save();
      c.globalAlpha = S((f - count + 23) / 23);
      c.fillStyle = '#071831';
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  }
  function compose(f, intro) {
    let v = stateAt(f),
      { idx, t, clock, r } = v,
      e = f >= start && f < end ? (f - start) / fps : -1;
    if (theme !== r.theme) pickTheme(r.theme);
    view = intro ? 1 : r.view;
    camera.clearViewOffset();
    camera.fov = 27;
    let d = pose(t, e, t * speed, t * tau * 1.1 + 0.16);
    lens(t, e);
    if (intro) {
      let p = sat(f / at(8));
      camera.fov = 23.65 - 1.38 * p + 0.78 * (1 - S(f / 22));
      camera.setViewOffset(W, H, 410 + 36 * S(p), -52, W, H);
    } else if (f >= at(13) && f < at(17.1)) {
      let shift = S((f - at(13)) / 23) * S((at(17.1) - f) / 27);
      camera.setViewOffset(W, H, -179 * shift, 0, W, H);
    } else if (view === 3) {
      camera.setViewOffset(W, H, 0, 43, W, H);
    } else if (f >= at(50) && f < at(58)) {
      camera.fov = 27 - 1.72 * S((f - at(50)) / 22) * S((at(58) - f) / 39);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderScenery(t, e, clock);
    renderer.render(scene, camera);
    fx(t, e, d, clock);
    c.drawImage(seaCanvas, 0, 0, W, H);
    c.save();
    c.translate(W, 0);
    c.scale(-1, 1);
    c.drawImage(renderer.domElement, 0, 0, W, H);
    c.restore();
    c.drawImage(ctx.canvas, 0, 0, W, H);
    if (intro) {
      headTitle(f);
      songCredit(cfg.rideTitle, 93, 940, f / fps, S(f / 15));
    } else tutorial(Math.max(at(8) + 12, f), v);
  }
  const previous = document.createElement('canvas');
  previous.width = W;
  previous.height = H;
  const prior = previous.getContext('2d', { alpha: false });
  window.movie = (f, w) => {
    if (Math.abs(f - at(8)) <= 14) {
      compose(f, true);
      prior.drawImage(out, 0, 0);
      compose(f, false);
      const x = mix(-128, 2330, S((f - at(8) + 14) / 28));
      c.save();
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(W + 450, 0);
      c.lineTo(W + 450, H);
      c.lineTo(x - 270, H);
      c.closePath();
      c.clip();
      c.drawImage(previous, 0, 0);
      c.restore();
      c.save();
      c.translate(x, 0);
      c.transform(1, 0, -0.25, 1, 0, 0);
      for (const [d, w, hue] of [
        [-56, 90, '#70eadf'],
        [-11, 71, '#f4ffff'],
        [-86, 12, '#fff'],
      ]) {
        c.fillStyle = hue;
        c.fillRect(d, 0, w, H);
      }
      c.restore();
    } else compose(f, f < at(8));
    flash(f);
    if (w === W) return out.toDataURL('image/jpeg', 0.976).split(',')[1];
    mini.width = w;
    mini.height = (w * 9) / 16;
    cc.imageSmoothingQuality = 'high';
    cc.drawImage(out, 0, 0, mini.width, mini.height);
    return mini.toDataURL('image/jpeg', 0.94).split(',')[1];
  };
};
