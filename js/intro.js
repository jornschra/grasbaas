// Openingsanimatie: een robotmaaier rijdt in banen over het scherm en
// maait het gras in strepen. Daarna schuift het intro omhoog weg.
import { drawMower } from './mower2d.js';

const rand = (a, b) => a + Math.random() * (b - a);

export function runIntro({ onDone }) {
  const root = document.getElementById('intro');
  const canvas = document.getElementById('intro-canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    root.classList.add('is-mowed', 'is-leaving');
    document.documentElement.classList.remove('intro-lock');
    const done = () => {
      root.remove();
      onDone && onDone();
    };
    root.addEventListener('transitionend', (e) => e.target === root && done(), { once: true });
    setTimeout(() => root.isConnected && done(), 1600);
  };

  if (!root || !canvas || reduce) {
    root && root.remove();
    document.documentElement.classList.remove('intro-lock');
    onDone && onDone();
    return;
  }

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';

  // ---- Baanindeling ----
  const lanes = W < H ? 4 : 3;
  const laneH = H / lanes;
  const L = laneH / 0.82; // lengte maaier
  const cut = laneH * 1.06; // maaibreedte

  // ---- Texturen ----
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    return [c, x];
  };

  // Hoog, ongemaaid gras
  const [tall, tx] = mk();
  tx.fillStyle = '#2f6b22';
  tx.fillRect(0, 0, W, H);
  const n1 = Math.round((W * H) / 70);
  const tallCols = ['#2a5f1d', '#3c7f2a', '#44892f', '#356f25', '#4f9637', '#24541a'];
  tx.lineCap = 'round';
  for (let i = 0; i < n1; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const len = rand(7, 18);
    const a = -Math.PI / 2 + rand(-0.9, 0.9);
    tx.strokeStyle = tallCols[(Math.random() * tallCols.length) | 0];
    tx.lineWidth = rand(1, 2.2);
    tx.beginPath();
    tx.moveTo(x, y);
    tx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + rand(-3, 3), y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
    tx.stroke();
  }
  // Vignet
  const vg = tx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.45)');
  tx.fillStyle = vg;
  tx.fillRect(0, 0, W, H);

  // Gemaaid gras: strepen per baan
  const [mown, mx] = mk();
  for (let i = 0; i < lanes; i++) {
    const light = i % 2 === 0;
    const g = mx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, light ? '#69b04a' : '#4f9a37');
    g.addColorStop(1, light ? '#7cc157' : '#5aa43f');
    mx.fillStyle = g;
    mx.fillRect(0, i * laneH - 1, W, laneH + 2);
  }
  const n2 = Math.round((W * H) / 55);
  for (let i = 0; i < n2; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const lane = Math.floor(y / laneH);
    const light = lane % 2 === 0;
    mx.fillStyle = light
      ? `rgba(${rand(150, 200) | 0},${rand(215, 240) | 0},${rand(120, 150) | 0},${rand(0.18, 0.4)})`
      : `rgba(${rand(40, 70) | 0},${rand(110, 140) | 0},${rand(30, 50) | 0},${rand(0.2, 0.45)})`;
    const dir = lane % 2 === 0 ? 1 : -1;
    mx.fillRect(x, y, rand(2, 4) * dir, rand(0.8, 1.6));
  }
  mx.fillStyle = vg;
  mx.fillRect(0, 0, W, H);

  // Samengesteld canvas dat alleen maar groeit
  const [comp, cx] = mk();
  cx.drawImage(tall, 0, 0, W, H);
  cx.strokeStyle = cx.createPattern(mown, 'no-repeat');
  // patroon staat in device pixels; compenseer de scale
  cx.strokeStyle.setTransform && cx.strokeStyle.setTransform(new DOMMatrix().scale(1 / dpr, 1 / dpr));
  cx.lineWidth = cut;
  cx.lineCap = 'round';
  cx.lineJoin = 'round';

  // ---- Route ----
  const pts = [];
  const push = (x, y) => pts.push({ x, y });
  const step = 6;
  const left = -L * 0.75;
  const right = W + L * 0.75;
  for (let i = 0; i < lanes; i++) {
    const y = (i + 0.5) * laneH;
    const ltr = i % 2 === 0;
    const x0 = i === 0 ? -L : ltr ? left : right;
    const x1 = i === lanes - 1 ? (ltr ? W + L : -L) : ltr ? right : left;
    const len = Math.abs(x1 - x0);
    const n = Math.ceil(len / step);
    for (let k = 0; k <= n; k++) push(x0 + ((x1 - x0) * k) / n, y);
    if (i < lanes - 1) {
      // U-bocht buiten beeld
      const r = laneH / 2;
      const cy = y + r;
      const steps = Math.ceil((Math.PI * r) / step);
      for (let k = 1; k < steps; k++) {
        const a = -Math.PI / 2 + (Math.PI * k) / steps;
        push(ltr ? x1 + Math.cos(a) * r : x1 - Math.cos(a) * r, cy + Math.sin(a) * r);
      }
    }
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = cum[cum.length - 1];
  const duration = Math.min(5200, Math.max(3600, total / 1.15));

  const at = (d) => {
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi - 1) {
      const m = (lo + hi) >> 1;
      if (cum[m] <= d) lo = m;
      else hi = m;
    }
    const seg = cum[hi] - cum[lo] || 1;
    const t = (d - cum[lo]) / seg;
    const a = pts[lo];
    const b = pts[hi];
    return { i: lo, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(b.y - a.y, b.x - a.x) };
  };

  // ---- Grasafval ----
  const bits = [];
  const spawn = (p) => {
    for (let k = 0; k < 4; k++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const lx = rand(-0.35, -0.1) * L;
      const ly = side * 0.43 * L;
      const c = Math.cos(p.ang);
      const s = Math.sin(p.ang);
      const sp = rand(60, 220);
      const va = p.ang + side * Math.PI / 2 + rand(-0.6, 0.3) * side;
      bits.push({
        x: p.x + lx * c - ly * s,
        y: p.y + lx * s + ly * c,
        vx: Math.cos(va) * sp,
        vy: Math.sin(va) * sp,
        r: rand(0, Math.PI),
        vr: rand(-8, 8),
        life: 0,
        max: rand(0.35, 0.8),
        w: rand(2, 5),
        col: Math.random() < 0.5 ? '#9fd977' : '#7cc157',
      });
    }
  };

  let start = 0;
  let last = 0;
  let lastIdx = 0;
  let wheel = 0;
  const ease = (t) => {
    const s = t * t * (3 - 2 * t);
    return t * 0.62 + s * 0.38;
  };

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const frame = (now) => {
    if (finished) return;
    if (!start) start = last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = Math.min(1, (now - start) / duration);
    const d = ease(t) * total;
    const p = at(d);

    // Nieuw stuk baan maaien
    if (p.i > lastIdx || t === 1) {
      cx.beginPath();
      cx.moveTo(pts[lastIdx].x, pts[lastIdx].y);
      for (let k = lastIdx + 1; k <= p.i; k++) cx.lineTo(pts[k].x, pts[k].y);
      cx.lineTo(p.x, p.y);
      cx.stroke();
      lastIdx = p.i;
    }

    ctx.drawImage(comp, 0, 0, W, H);

    if (p.x > -L * 0.5 && p.x < W + L * 0.5) spawn(p);
    for (let k = bits.length - 1; k >= 0; k--) {
      const b = bits[k];
      b.life += dt;
      if (b.life > b.max) {
        bits.splice(k, 1);
        continue;
      }
      const damp = Math.pow(0.04, dt);
      b.vx *= damp;
      b.vy *= damp;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
      ctx.save();
      ctx.globalAlpha = 1 - b.life / b.max;
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.fillStyle = b.col;
      ctx.fillRect(-b.w / 2, -0.8, b.w, 1.6);
      ctx.restore();
    }

    wheel += dt * 2.2;
    drawMower(ctx, p.x, p.y, p.ang, L, { wheel, led: 0.6 + 0.4 * Math.sin(now / 90) });

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      root.classList.add('is-mowed');
      setTimeout(finish, 1500);
    }
  };
  requestAnimationFrame(frame);

  root.querySelector('.intro-skip')?.addEventListener('click', finish);
  addEventListener('keydown', (e) => (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && finish(), { once: true });
  root.addEventListener('wheel', finish, { passive: true, once: true });
}
