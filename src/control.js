'use strict';
const $ = (q) => document.querySelector(q),
  ctx = $('#fx').getContext('2d'),
  go = $('#go'),
  slots = [...document.querySelectorAll('[data-n]')],
  duration = RIDE_CONFIG.effortSeconds;
// 骑行时间会受倍速影响，环境时间保留真实的节奏。
let time = 0,
  egg = -1,
  rate = 1,
  last = 0,
  playing = true,
  manual = false,
  mode = 'normal';

const rideMusic = $('#track'),
  boostMusic = $('#stinger'),
  musicButton = $('#sound');
let sound = false,
  userMuted = false,
  requestId = 0;
const stamp = ['夏日', '花信', '花火'],
  places = $('#choices'),
  picker = $('#pick');
function openPlaces(show) {
  places.hidden = !show;
  picker.setAttribute('aria-expanded', String(show));
}
function pickTheme(i) {
  theme = i;
  tintScene(i);
  document.body.dataset.theme = i;
  $('#pick span').textContent = backgrounds[i].name;
  $('header i').textContent = stamp[i];
  picker.title = '切换背景 (B) · ' + backgrounds[i].name;
  for (let b of places.children) b.setAttribute('aria-pressed', +b.dataset.theme === i);
  openPlaces(false);
}
backgrounds.forEach(({ name, file }, i) => {
  let b = document.createElement('button'),
    pic = new Image(),
    label = document.createElement('b');
  pic.src = file;
  pic.alt = '';
  label.textContent = name;
  b.type = 'button';
  b.dataset.theme = i;
  b.append(pic, label);
  b.onclick = () => {
    pickTheme(i);
    picker.focus({ preventScroll: true });
  };
  places.append(b);
});
picker.onclick = () => openPlaces(places.hidden);
document.addEventListener('pointerdown', (evt) => {
  if (!evt.target.closest('#places')) openPlaces(false);
});
$('#places').addEventListener('focusout', (evt) => {
  if (!evt.currentTarget.contains(evt.relatedTarget)) openPlaces(false);
});
pickTheme(0);
function showSong() {
  let name = egg >= 0 ? RIDE_CONFIG.boostSong : RIDE_CONFIG.rideSong;
  musicButton.setAttribute('aria-pressed', sound);
  musicButton.title = (sound ? '关闭' : '开启') + '音乐 (M) · ' + name;
  $('#sound span').textContent = sound ? name : '开启音乐';
  $('#volume').setAttribute('d', sound ? 'M17 8q4 4 0 8m3-11q6 7 0 14' : 'm17 10 5 5m0-5-5 5');
}
function syncSong() {
  let active = egg >= 0 ? boostMusic : rideMusic,
    other = egg >= 0 ? rideMusic : boostMusic;
  let id = ++requestId;
  other.pause();
  showSong();
  if (!sound || !playing) {
    active.pause();
    return;
  }
  active.volume = 0.64;
  active.playbackRate = 1;
  if (active.paused) {
    if (active === boostMusic && active.readyState > 0 && abs(active.currentTime - egg) > 0.25)
      active.currentTime = egg;
    active.play().catch(() => {
      if (id === requestId) {
        sound = false;
        showSong();
      }
    });
  }
}
function toggleSong() {
  sound = !sound;
  userMuted = !sound;
  syncSong();
}
musicButton.onclick = toggleSong;
function tryPlay() {
  if (!userMuted && !sound && playing) {
    sound = true;
    syncSong();
  }
}
document.addEventListener('click', (e) => {
  if (!musicButton.contains(e.target)) tryPlay();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    rideMusic.pause();
    boostMusic.pause();
  } else {
    last = 0;
    syncSong();
  }
});
function controls() {
  syncSong();
  document.body.classList.toggle('egg', egg >= 0);
  $('#normal').setAttribute('aria-pressed', mode === 'normal' && egg < 0);
  for (let b of slots)
    b.setAttribute('aria-pressed', mode !== 'normal' && egg < 0 && +b.dataset.n === rate);
  go.setAttribute('aria-pressed', egg >= 0);
  go.disabled = egg >= 0;
  $('#play').setAttribute('aria-label', playing ? '暂停' : '播放');
  $('#symbol').setAttribute('d', playing ? 'M6 4h4v16H6zm8 0h4v16h-4z' : 'M6 4v16l13-8Z');
}
function select(b) {
  mode = b ? 'speed' : 'normal';
  rate = b ? +b.dataset.n : 1;
  playing = true;
  egg = -1;
  controls();
}
for (let b of slots) b.onclick = () => select(b);
$('#normal').onclick = () => select();
go.onclick = () => {
  if (egg >= 0) return;
  egg = 0;
  boostMusic.currentTime = 0;
  playing = true;
  controls();
};
$('#play').onclick = () => {
  playing = !playing;
  controls();
};
$('#cam').onclick = () => {
  if (egg >= 0) return;
  view = (view + 1) % 4;
  $('#cam span').textContent = ['沿海追拍', '人物近景', '侧面全景', '单车特写'][view];
};
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') {
    e.preventDefault();
    $('#play').click();
  } else if (e.key.toLowerCase() === 'c') $('#cam').click();
  else if (e.key.toLowerCase() === 'f') $('#full').click();
  else if (e.key.toLowerCase() === 'm') {
    toggleSong();
    return;
  } else if (e.key.toLowerCase() === 'b') pickTheme((theme + 1) % 3);
  else if (e.key.toLowerCase() === 'h') document.body.classList.toggle('clean');
  else if (e.key === 'Escape') {
    if (!places.hidden) openPlaces(false);
    else if (egg >= 0) {
      egg = -1;
      controls();
    }
  } else return;
  tryPlay();
};
function word(s, x, y, sz, fg = '#fff', bg = '#102446', lw = 0.14, ang = 0) {
  let c = ctx;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.font = 'italic 1000 ' + sz + 'px "Microsoft YaHei",sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = sz * lw;
  c.strokeStyle = bg;
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeText(s, 0, 0);
  c.fillText(s, 0, 0);
  c.restore();
}
function fx(t, e, dist, clock = t + Math.max(0, e)) {
  let c = ctx,
    w = innerWidth,
    h = innerHeight,
    b = min(2, devicePixelRatio),
    k = min(w / 1280, h / 740);
  if (c.canvas.width !== Math.round(w * b) || c.canvas.height !== Math.round(h * b)) {
    c.canvas.width = Math.round(w * b);
    c.canvas.height = Math.round(h * b);
  }
  c.setTransform(b, 0, 0, b, 0, 0);
  c.clearRect(0, 0, w, h);
  nearAtmosphere(c, w, h, clock, t * speed);
  if (e < 0) return;
  go.style.setProperty('--p', (e / duration) * 100 + '%');
  let z = min(h / 750, w / 870),
    n = Math.floor(e * 4.3),
    sh = S(e * 3) * S((3.45 - e) * 2.3);
  if (sh > 0) {
    c.save();
    c.translate(w * 0.5, h * 0.48);
    c.scale(w, h);
    c.fillStyle = 'rgba(255,255,249,' + 0.63 * sh + ')';
    for (let i = 0; i < 83; i++) {
      let a = i * 2.4,
        r = 0.36 + 0.104 * sin(17 * i + Math.floor(e * 13) * 5),
        cs = cos(a),
        sn = sin(a);
      c.beginPath();
      c.moveTo(cs * r, sn * r);
      c.lineTo(0.8 * cs, 0.8 * sn);
      c.lineTo(0.8 * cs - 0.008 * sn, 0.8 * sn + 0.008 * cs);
      c.fill();
    }
    c.restore();
    word(
      'ぐ ぐ ぐ っ',
      w * 0.245,
      h * 0.27,
      43 * z,
      '#ffe973',
      '#2e123a',
      0.14,
      -0.23 + 0.027 * sin(e * 50)
    );
  }
  for (let i = max(0, n - 4); i <= n; i++) {
    let u = (e - i / 4.3) / 1.09;
    if (u > 1) continue;
    let m = i % 2 ? 1 : -1,
      sz = (32 + (i % 3) * 6) * z * (0.5 + 0.5 * S(u * 13) + 0.24 * sin(min(1, u * 4) * pi));
    let x = w / 2 + m * min(w * 0.39, (220 + (i % 4) * 39 + 107 * sh + u * 94) * z),
      y = h * (0.52 + 0.052 * sin(i * 7.54) - 0.35 * u);
    if (e > 5.86) {
      const endFade = S((e - 5.86) / 0.36);
      x = mix(x, (m > 0 ? 0.876 : 0.113) * w + sin(i * 2.3) * 42 * z, endFade);
      y = mix(y, h * (0.7 - 0.154 * u + 0.035 * sin(i * 5.3)), endFade);
    } else if (e < 3.36 && m < 0) x -= 0.067 * w;
    c.save();
    c.globalAlpha = S((1 - u) * 4);
    word('+1', x, y, sz, '#fff58c', '#702239', 0.2, m * 0.16);
    word('+1', x, y - 2 * z, sz, '#fff38b', '#ed412b', 0.08, m * 0.16);
    c.restore();
  }
  word('努力值  +' + (n + 1), w * 0.5, h * 0.072, 25 * z, '#fff5a2', '#0b3054', 0.22);
  if (e < 3.35)
    word(
      e < 1.46 ? '这次……' : '我可是认真的啊！！',
      w * 0.5,
      h * 0.75,
      39 * z,
      '#fff',
      '#15233c',
      0.18,
      -0.034
    );
  else if (e < 6.22) {
    let p = turtle.position
        .clone()
        .add(V(0.04, 0.2, 0))
        .project(camera),
      tx = (w * (1 - p.x)) / 2,
      ty = (h * (1 - p.y)) / 2,
      x = max(114 * z, tx - 112 * z),
      y = ty - 66 * z;
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    c.fillStyle = '#fffdf1';
    c.strokeStyle = '#16263b';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(-110, -38, 220, 78, 30);
    c.stroke();
    c.fill();
    c.beginPath();
    c.moveTo(49, 36);
    c.lineTo(98, 58);
    c.lineTo(80, 36);
    c.stroke();
    c.fill();
    word(RIDE_CONFIG.turtleLine, 5, 5, 25, '#17283c', '#17283c', 0.014);
    c.restore();
  } else {
    let x = w * 0.76,
      y = h * 0.419;
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    c.rotate(-0.077);
    c.fillStyle = '#102749ed';
    c.beginPath();
    c.roundRect(-163, -73, 326, 148, 10);
    c.fill();
    word('实际前进', 0, -41, 22, '#bdfff4');
    word(RIDE_CONFIG.effortCm + ' cm', 0, 15, 68, '#ffea78');
    c.restore();
    word(RIDE_CONFIG.reaction, w * 0.235, h * 0.337, 40 * z, '#fff', '#12223c', 0.17, -0.092);
  }
}
function render(t, e = -1, clock = t + Math.max(e, 0)) {
  let d = draw(t, e, t * speed, t * tau * 1.1 + 0.16, clock);
  fx(t, e, d, clock);
}
function animate(ts) {
  requestAnimationFrame(animate);
  let dt = last ? min(0.1, (ts - last) * 0.001) : 0;
  last = ts;
  if (manual || document.hidden) return;
  if (playing) {
    ambientTime += dt;
    if (egg < 0) time += dt * rate;
    else {
      egg += dt;
      if (egg > duration - 0.38) boostMusic.volume = 0.64 * sat((duration - egg) / 0.38);
      if (egg >= duration) {
        egg = -1;
        controls();
      }
    }
  }
  render(time, egg, ambientTime);
}
controls();
requestAnimationFrame(animate);
readyScenes.then(() => {
  if (!manual) render(time, egg, ambientTime);
});
