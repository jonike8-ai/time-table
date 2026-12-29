// Живой фон и атмосферные частицы. Эффект выбирается по названию темы сегодняшнего дня.
(() => {
  const FX = {
    anime:   {match: /anime|аниме/i,        colors: ['#7b62b3', '#a3425a', '#4b5fa8'], count: 28},
    cinema:  {match: /полнометр|фильм|кино/i, colors: ['#3f6fa8', '#2f8a86', '#6b5b8a'], count: 55},
    show:    {match: /шоу/i,                colors: ['#c07a3e', '#b04f7a', '#6b5b8a'], count: 45},
    horror:  {match: /ужас|хоррор/i,        colors: ['#8f1f2b', '#2f5a43', '#3b2a52'], count: 12},
    cartoon: {match: /мульт/i,              colors: ['#2f9a9a', '#c99a3a', '#7a6bc0'], count: 22},
    other:   {match: /(?!)/,                colors: ['#7b62b3', '#3f6fa8', '#c07a3e'], count: 30}
  };
  const BY_DAY = ['anime', 'anime', 'cinema', 'show', 'horror', 'cartoon', 'anime'];
  // Для проверки: добавьте к адресу ?fx=horror (anime, cinema, show, cartoon, other)
  const forced = new URLSearchParams(location.search).get('fx');

  document.head.append(Object.assign(document.createElement('style'), {textContent: `
  #ambient,#particles{position:fixed;inset:0;z-index:-1;pointer-events:none}
  #ambient{overflow:hidden;transition:filter .8s}
  #particles{width:100%;height:100%}
  #ambient i{position:absolute;width:110vmax;height:110vmax;border-radius:50%;opacity:.75;
    background:radial-gradient(circle,var(--c) 0%,transparent 62%)}
  #ambient i:nth-child(1){left:-55vmax;top:-55vmax;animation:drift1 19s ease-in-out infinite alternate}
  #ambient i:nth-child(2){right:-60vmax;top:-10vmax;animation:drift2 23s ease-in-out infinite alternate}
  #ambient i:nth-child(3){left:-30vmax;bottom:-65vmax;animation:drift3 29s ease-in-out infinite alternate}
  #ambient.pulse{filter:brightness(1.35) saturate(1.4)}
  @keyframes drift1{to{transform:translate(30vmax,25vmax) scale(1.25)}}
  @keyframes drift2{to{transform:translate(-35vmax,20vmax) scale(.8)}}
  @keyframes drift3{to{transform:translate(25vmax,-30vmax) scale(1.2)}}`}));

  const box = document.createElement('div');
  box.id = 'ambient';
  for (let i = 0; i < 3; i++) box.append(document.createElement('i'));
  const canvas = document.createElement('canvas');
  canvas.id = 'particles';
  box.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(box, canvas);
  const c = canvas.getContext('2d');
  let W, H, name, items = [];

  function resize() {
    const k = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * k; canvas.height = H * k;
    c.setTransform(k, 0, 0, k, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const one = a => a[Math.floor(Math.random() * a.length)];
  const make = () => ({x: rnd(0, W), y: rnd(0, H), s: rnd(.6, 1.4), v: rnd(.6, 1.4), p: rnd(0, 6.28),
    color: one(['#ffd45e', '#ff6f91', '#5ed3ff', '#8dec8a', '#c59bff'])});
  const oval = (x, y, rx, ry, angle, fill) => {
    c.beginPath(); c.ellipse(x, y, rx, ry, angle, 0, 7); c.fillStyle = fill; c.fill();
  };
  const glow = (x, y, r, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'transparent');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // t в секундах, dt: сколько прошло с прошлого кадра
  const DRAW = {
    anime(o, t, dt) { // лепестки сакуры
      o.y += 35 * o.v * dt; o.x += (Math.sin(t + o.p) * 25 + 12) * dt;
      const a = t * o.v + o.p;
      c.save(); c.translate(o.x, o.y); c.rotate(a); c.scale(o.s, o.s * (.45 + .55 * Math.abs(Math.cos(a))));
      c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-10, 2, -7, -10, -2, -7);
      c.lineTo(0, -5); c.lineTo(2, -7); c.bezierCurveTo(7, -10, 10, 2, 0, 9);
      c.fillStyle = '#ffc2d4cc'; c.fill(); c.restore();
    },
    cinema(o, t, dt) { // пылинки в луче проектора
      o.x += Math.sin(t * .4 + o.p) * 9 * dt; o.y += Math.cos(t * .3 + o.p) * 7 * dt - 3 * dt;
      const inBeam = Math.abs(o.y - o.x * H / W * .9) < H * .22;
      oval(o.x, o.y, 1.8 * o.s, 1.8 * o.s, 0, `rgba(255,240,200,${(inBeam ? .8 : .2) * (.6 + .4 * Math.sin(t * 2 + o.p))})`);
    },
    show(o, t, dt) { // конфетти
      o.y += 65 * o.v * dt; o.x += Math.sin(t * 2 + o.p) * 30 * dt;
      c.save(); c.translate(o.x, o.y); c.rotate(o.p + t * o.v);
      c.fillStyle = o.color; c.fillRect(-4, -6 * Math.cos(t * 4 * o.v + o.p), 8, 12 * Math.cos(t * 4 * o.v + o.p)); c.restore();
    },
    horror(o, t, dt) { // туман внизу
      o.x += 18 * o.v * dt;
      if (o.x > W + 160) o.x = -160;
      glow(o.x, H - 40 - (o.p * 30) % 160, 150 * o.s, 'rgba(190,210,200,.17)');
    },
    cartoon(o, t, dt) { // мыльные пузыри
      o.y -= 30 * o.v * dt; o.x += Math.sin(t + o.p) * 18 * dt;
      const r = 13 * o.s;
      c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.fillStyle = '#ffffff18'; c.fill();
      c.lineWidth = 1.5; c.strokeStyle = o.color; c.stroke();
      oval(o.x - r * .35, o.y - r * .4, r * .25, r * .15, -.7, '#ffffffcc');
    },
    other(o, t, dt) { // светлячки
      o.x += Math.sin(t * .7 + o.p) * 20 * dt; o.y += Math.cos(t * .5 + o.p) * 20 * dt;
      glow(o.x, o.y, 9 * o.s, `rgba(255,230,130,${.4 + .4 * Math.sin(t * 2 * o.v + o.p)})`);
    }
  };

  // Крупные детали поверх основных частиц
  let eyes = null;
  function extra(t) {
    if (name === 'cinema') {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, `rgba(255,236,190,${.22 + Math.random() * .04})`); g.addColorStop(1, 'transparent');
      c.beginPath(); c.moveTo(0, 0); c.lineTo(W, H * .65); c.lineTo(W * .6, H); c.closePath(); c.fillStyle = g; c.fill();
    }
    if (name === 'horror') {
      // пара глаз то появляется, то исчезает; вверху и внизу, где меньше карточек
      if (!eyes || t - eyes.born > 4) eyes = {born: t + rnd(1, 4), x: rnd(20, W - 40), y: one([rnd(20, 80), rnd(H * .7, H * .92)])};
      const age = t - eyes.born;
      if (age > 0 && Math.abs(age - 2) > .09) {
        const a = Math.min(1, age, 4 - age);
        for (const dx of [0, 18]) { glow(eyes.x + dx, eyes.y, 11, `rgba(255,40,40,${a * .7})`); oval(eyes.x + dx, eyes.y, 3.5, 2, 0, `rgba(255,190,120,${a})`); }
      }
      for (let i = 0; i < 3; i++) { // летучие мыши
        const x = ((t * (50 + i * 18) + i * 260) % (W + 200)) - 100, y = 60 + i * 90 + Math.sin(t * 2 + i) * 25;
        const f = Math.sin(t * 12 + i) * 7;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 9, y - 9 - f, x - 20, y - f); c.quadraticCurveTo(x - 10, y, x, y + 6);
        c.quadraticCurveTo(x + 10, y, x + 20, y - f); c.quadraticCurveTo(x + 9, y - 9 - f, x, y); c.fillStyle = '#150d12cc'; c.fill();
      }
    }
  }

  function choose() {
    if (forced && FX[forced]) return forced;
    const day = (new Date().getDay() + 6) % 7;
    const theme = typeof S !== 'undefined' && S.themes.find(x => x.day === day + 1);
    if (!theme) return BY_DAY[day];
    return Object.keys(FX).find(k => FX[k].match.test(theme.label)) || 'other';
  }
  function update() {
    const next = choose();
    if (next === name) return;
    name = next; eyes = null;
    box.querySelectorAll('i').forEach((b, i) => b.style.setProperty('--c', FX[name].colors[i]));
    items = Array.from({length: FX[name].count}, make);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0;
  function frame(ms) {
    const t = ms / 1000, dt = Math.min(t - last, .05);
    last = t;
    c.clearRect(0, 0, W, H);
    for (const o of items) {
      DRAW[name](o, t, dt);
      // улетевшие частицы возвращаются с другой стороны
      if (name !== 'horror') {
        if (o.y > H + 20) { o.y = -20; o.x = rnd(0, W); }
        if (o.y < -20) { o.y = H + 20; o.x = rnd(0, W); }
        if (o.x > W + 20) o.x = -20;
        if (o.x < -20) o.x = W + 20;
      }
    }
    extra(t);
    requestAnimationFrame(frame);
  }
  update();
  setInterval(update, 3000); // подхватывает тему после загрузки и переименования
  if (!still) requestAnimationFrame(frame);

  // Короткая вспышка, когда что-то происходит
  let timer;
  window.ambientPulse = () => {
    box.classList.add('pulse');
    clearTimeout(timer);
    timer = setTimeout(() => box.classList.remove('pulse'), 1200);
  };
})();
