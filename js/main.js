import { runIntro } from './intro.js';
import { drawMower, roundRect } from './mower2d.js';

// =====================================================================
//  BEDRIJFSGEGEVENS: vul hier de echte gegevens van De Grasbaas in.
//  Lege velden worden niet getoond.
// =====================================================================
const SITE = {
  name: 'De Grasbaas',
  email: 'info@degrasbaas.nl', // TODO: controleren
  phone: '', // bv. '06 12 34 56 78'
  whatsapp: '', // bv. '31612345678'
  region: '', // bv. 'Werkgebied: regio Utrecht en omstreken'
  kvk: '', // bv. '12345678'
};

// Indicatieve specificaties; actuele gegevens: husqvarna.com
const MODELS = [
  { id: '305', name: 'Automower® 305', line: 'Compact en voordelig. Ideaal voor de kleinere tuin.', area: 600, slope: 40, nav: 'Draad', wireless: false, awd: false },
  { id: '310m2', name: 'Automower® 310 Mark II', line: 'De betrouwbare allrounder, met app-bediening.', area: 1000, slope: 40, nav: 'Draad', wireless: false, awd: false },
  { id: '310e', name: 'Automower® 310E NERA', line: 'Instap in draadloos maaien met EPOS™-ondersteuning.', area: 1000, slope: 40, nav: 'Draad of EPOS™', wireless: true, awd: false },
  { id: '415x', name: 'Automower® 415X', line: 'Premium uitvoering met koplampen en slimme navigatie.', area: 1500, slope: 40, nav: 'Draad', wireless: false, awd: false },
  { id: '320', name: 'Automower® 320 NERA', line: 'Draadloos voor middelgrote tuinen met meerdere zones.', area: 2200, slope: 40, nav: 'Draad of EPOS™', wireless: true, awd: false },
  { id: '430x', name: 'Automower® 430X NERA', line: 'Voor grote, complexe tuinen. Radar-objectdetectie.', area: 3200, slope: 50, nav: 'Draad of EPOS™', wireless: true, awd: false, tag: 'Populair' },
  { id: '450x', name: 'Automower® 450X NERA', line: 'Het vlaggenschip voor de grootste gazons.', area: 5000, slope: 50, nav: 'Draad of EPOS™', wireless: true, awd: false },
  { id: '435x', name: 'Automower® 435X AWD NERA', line: 'Vierwielaandrijving voor steile hellingen en taluds.', area: 3500, slope: 70, nav: 'Draad of EPOS™', wireless: true, awd: true, tag: 'AWD' },
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const nf = new Intl.NumberFormat('nl-NL');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- 3D
let showcase = null;
let heroIn = 0;
let heroStart = 0;

async function init3D() {
  const canvas = $('#gl');
  try {
    const { createShowcase } = await import('./scene3d.js');
    showcase = createShowcase(canvas);
  } catch (err) {
    console.warn('3D niet beschikbaar', err);
    canvas.style.background = 'radial-gradient(ellipse at 50% 70%, #1d4a14, #000 70%)';
  }
}
const ready3D = init3D();

// ---------------------------------------------------------------- intro
runIntro({
  onDone: async () => {
    await ready3D;
    showcase && showcase.start();
    heroStart = performance.now();
  },
});

// ---------------------------------------------------------------- nav
const nav = $('#nav');
const burger = $('.nav-burger');
burger.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  burger.setAttribute('aria-expanded', String(open));
});
$$('.nav-links a').forEach((a) => a.addEventListener('click', () => {
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
}));
const lightEls = $$('.section.light, .footer');

// ---------------------------------------------------------------- showcase stages
const sc = $('#showcase');
const stages = $$('.stage', sc);
const dots = $$('.showcase-progress span');
const hint = $('.scroll-hint');

function updateShowcase() {
  const r = sc.getBoundingClientRect();
  const p = clamp01(-r.top / (r.height - innerHeight));
  showcase && showcase.setProgress(p);

  // hero entree na het intro
  if (heroStart) heroIn = clamp01((performance.now() - heroStart) / 1100);
  const heroEase = 1 - Math.pow(1 - heroIn, 3);

  stages.forEach((st, i) => {
    const from = +st.dataset.from;
    const to = +st.dataset.to;
    const fade = 0.05;
    let o = i === 0 ? 1 : clamp01((p - from) / fade);
    o = Math.min(o, clamp01((to - p) / fade));
    let y = (1 - o) * (p < from + fade ? 30 : -30);
    if (i === 0) {
      o *= heroEase;
      y += (1 - heroEase) * 40;
    }
    st.style.opacity = o.toFixed(3);
    st.style.transform = `translateY(${y.toFixed(1)}px)`;
    st.style.filter = o < 1 ? `blur(${((1 - o) * 8).toFixed(1)}px)` : '';
    st.classList.toggle('is-on', o > 0.5);
  });
  const active = p < 0.19 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
  dots.forEach((d, i) => d.classList.toggle('is-on', i === active));
  hint.style.opacity = p > 0.03 ? 0 : heroEase;
}

// ---------------------------------------------------------------- statement words
const statement = $('.reveal-words');
statement.innerHTML = statement.textContent
  .trim()
  .split(/\s+/)
  .map((w) => `<span class="w">${w}</span>`)
  .join(' ');
const words = $$('.w', statement);
function updateWords() {
  const r = statement.getBoundingClientRect();
  const p = clamp01((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
  const n = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle('on', i < n));
}

// ---------------------------------------------------------------- process
const proc = $('#werkwijze');
const track = $('.process-track');
const pbar = $('.process-bar span');
function updateProcess() {
  const r = proc.getBoundingClientRect();
  const p = clamp01(-r.top / (r.height - innerHeight));
  const max = Math.max(0, track.scrollWidth - innerWidth);
  track.style.transform = `translate3d(${(-max * p).toFixed(1)}px,0,0)`;
  pbar.style.transform = `scaleX(${p.toFixed(4)})`;
}

// ---------------------------------------------------------------- frame loop (scroll-gestuurd)
function frame() {
  updateShowcase();
  updateWords();
  updateProcess();
  const y = (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 52) / 2;
  nav.classList.toggle('on-light', !nav.classList.contains('open') && lightEls.some((el) => {
    const b = el.getBoundingClientRect();
    return b.top <= y && b.bottom >= y;
  }));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------- reveal + counters
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }),
  { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
);
$$('.reveal').forEach((el) => io.observe(el));

const countIO = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target;
    const end = +el.dataset.count;
    const fmt = (v) => (el.dataset.format === 'nl' ? nf.format(v) : String(v));
    if (reduceMotion || end === 0) return (el.textContent = fmt(end));
    const t0 = performance.now();
    const dur = 1600;
    const step = (now) => {
      const t = clamp01((now - t0) / dur);
      el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - t, 4))));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }),
  { threshold: 0.6 }
);
$$('[data-count]').forEach((el) => countIO.observe(el));

// ---------------------------------------------------------------- mini-gazon tekenen
function drawLawn(ctx, w, h, opts = {}) {
  const lanes = opts.lanes || 6;
  const lh = h / lanes;
  for (let i = 0; i < lanes; i++) {
    ctx.fillStyle = i % 2 ? '#5aa43f' : '#76bd52';
    ctx.fillRect(0, i * lh, w, lh + 1);
  }
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7);
  g.addColorStop(0, 'rgba(255,255,255,0.08)');
  g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- modellen
const rail = $('#model-rail');
rail.innerHTML = MODELS.map(
  (m) => `
  <article class="model" data-types="${[m.wireless ? 'draadloos' : '', m.nav.includes('Draad') ? 'draad' : '', m.slope >= 50 ? 'awd' : ''].join(' ')}">
    ${m.tag ? `<span class="tag">${m.tag}</span>` : ''}
    <canvas width="560" height="350" data-model="${m.id}" aria-hidden="true"></canvas>
    <h3>${m.name}</h3>
    <p class="m-line">${m.line}</p>
    <ul>
      <li><span>Gazon tot</span><b>${nf.format(m.area)} m²</b></li>
      <li><span>Helling tot</span><b>${m.slope}%</b></li>
      <li><span>Navigatie</span><b>${m.nav}</b></li>
    </ul>
    <a class="btn btn-sm btn-primary" href="#contact" data-pick="${m.name}">Advies over dit model</a>
  </article>`
).join('');

const modelCanvases = $$('canvas[data-model]', rail).map((c, i) => ({ c, ctx: c.getContext('2d'), i, hover: 0, t: Math.random() * 10 }));
$$('.model', rail).forEach((card, i) => {
  card.addEventListener('pointerenter', () => (modelCanvases[i].hover = 1));
  card.addEventListener('pointerleave', () => (modelCanvases[i].hover = 0));
});
function paintModel(m, dt) {
  const { c, ctx } = m;
  m.t += dt * (0.3 + m.hover * 1.2);
  const w = c.width;
  const h = c.height;
  drawLawn(ctx, w, h, { lanes: 5 });
  const x = w / 2 + Math.cos(m.t) * w * 0.12;
  const y = h / 2 + Math.sin(m.t * 2) * h * 0.06;
  const ang = Math.atan2(Math.cos(m.t * 2) * h * 0.12, -Math.sin(m.t) * w * 0.12);
  const model = MODELS[m.i];
  const size = h * (0.5 + Math.min(model.area, 5000) / 5000 * 0.18);
  drawMower(ctx, x, y, ang, size, { wheel: m.t, accent: model.awd ? '#ff8a2a' : '#ff6a13' });
}
let railVisible = false;
new IntersectionObserver(([e]) => (railVisible = e.isIntersecting)).observe(rail);
let lastT = performance.now();
function railLoop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (railVisible) modelCanvases.forEach((m) => paintModel(m, reduceMotion ? 0 : dt));
  requestAnimationFrame(railLoop);
}
modelCanvases.forEach((m) => paintModel(m, 0));
requestAnimationFrame(railLoop);

$$('[data-rail]').forEach((b) => b.addEventListener('click', () => {
  const card = $('.model:not(.is-hidden)', rail);
  rail.scrollBy({ left: (card ? card.offsetWidth + 20 : 360) * +b.dataset.rail, behavior: 'smooth' });
}));
$$('.chip').forEach((chip) => chip.addEventListener('click', () => {
  $$('.chip').forEach((c) => {
    c.classList.toggle('is-active', c === chip);
    c.setAttribute('aria-selected', String(c === chip));
  });
  const f = chip.dataset.filter;
  $$('.model', rail).forEach((card) => card.classList.toggle('is-hidden', f !== 'all' && !card.dataset.types.includes(f)));
  rail.scrollTo({ left: 0 });
}));
rail.addEventListener('click', (e) => {
  const pick = e.target.closest('[data-pick]');
  if (pick) prefillMessage(`Ik heb interesse in de ${pick.dataset.pick}.`);
});

// ---------------------------------------------------------------- keuzehulp
const state = { area: 800, slope: 20, complex: 1, wireless: false };
const inArea = $('#in-area');
const outArea = $('#out-area');
inArea.addEventListener('input', () => {
  state.area = +inArea.value;
  advise();
});
$$('.seg').forEach((seg) => seg.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('button', seg).forEach((x) => x.classList.toggle('is-active', x === b));
  state[seg.dataset.name] = +b.dataset.v;
  advise();
}));
$('#in-wireless').addEventListener('change', (e) => {
  state.wireless = e.target.checked;
  advise();
});

let advice = null;
function advise() {
  const fill = ((state.area - 100) / (5000 - 100)) * 100;
  inArea.style.setProperty('--fill', fill + '%');
  outArea.textContent = `${nf.format(state.area)} m²`;
  const need = state.area * [1, 1, 1.15, 1.3][state.complex];
  const fits = (m) => m.area >= need && m.slope >= state.slope && (!state.wireless || m.wireless);
  let pick = MODELS.filter(fits).sort((a, b) => a.area - b.area)[0];
  let count = 1;
  if (!pick) {
    // Te groot voor één maaier: combineer de grootste passende
    const pool = MODELS.filter((m) => m.slope >= state.slope && (!state.wireless || m.wireless)).sort((a, b) => b.area - a.area);
    pick = pool[0];
    count = Math.ceil(need / pick.area);
  }
  const why = [];
  if (count > 1) why.push(`Voor ${nf.format(state.area)} m² adviseren we ${count} maaiers die samenwerken.`);
  else why.push(`Ruim voldoende capaciteit voor ${nf.format(state.area)} m²${state.complex > 1 ? ', ook met obstakels en zones' : ''}.`);
  if (state.slope >= 70) why.push('Vierwielaandrijving voor uw steile helling.');
  else if (state.slope >= 50) why.push('Krachtig genoeg voor heuvelachtig terrein.');
  if (state.wireless) why.push('Draadloos te installeren met EPOS™.');

  const name = (count > 1 ? `${count}× ` : '') + pick.name;
  const h3 = $('#res-name');
  if (h3.textContent !== name) {
    h3.style.opacity = 0;
    setTimeout(() => {
      h3.textContent = name;
      h3.style.opacity = 1;
    }, 150);
  }
  $('#res-why').textContent = why.join(' ');
  $('#res-area').textContent = `${nf.format(pick.area * count)} m²`;
  $('#res-slope').textContent = `${pick.slope}%`;
  $('#res-nav').textContent = state.wireless ? 'EPOS™' : pick.wireless ? 'Draad / EPOS™' : 'Draad';
  advice = { pick, count };
}
advise();
$('#res-cta').addEventListener('click', () => {
  if (!advice) return;
  prefillMessage(
    `Keuzehulp: ${nf.format(state.area)} m², helling tot ${state.slope}%, ${['', 'eenvoudige tuin', 'enkele obstakels', 'meerdere zones'][state.complex]}${state.wireless ? ', liefst draadloos' : ''}. Advies: ${advice.count > 1 ? advice.count + '× ' : ''}${advice.pick.name}.`,
    state.area
  );
});

// animatie in de keuzehulp: maaier rijdt banen over een gazon dat met het oppervlak meeschaalt
const ac = $('#advisor-canvas');
const actx = ac.getContext('2d');
let aT = 0;
let aScale = 0.4;
let aVisible = false;
new IntersectionObserver(([e]) => (aVisible = e.isIntersecting)).observe(ac);
function advisorLoop(now) {
  requestAnimationFrame(advisorLoop);
  if (!aVisible) return;
  const W = ac.width;
  const H = ac.height;
  aT += reduceMotion ? 0 : 1 / 60;
  const target = 0.32 + Math.sqrt(state.area / 5000) * 0.66;
  aScale += (target - aScale) * 0.08;
  actx.fillStyle = '#0e1a0d';
  actx.fillRect(0, 0, W, H);
  // raster
  actx.strokeStyle = 'rgba(255,255,255,0.04)';
  actx.lineWidth = 1;
  for (let x = 0; x < W; x += 20) { actx.beginPath(); actx.moveTo(x + 0.5, 0); actx.lineTo(x + 0.5, H); actx.stroke(); }
  for (let y = 0; y < H; y += 20) { actx.beginPath(); actx.moveTo(0, y + 0.5); actx.lineTo(W, y + 0.5); actx.stroke(); }

  const lw = W * 0.9 * aScale;
  const lh = H * 0.86 * aScale;
  const lx = (W - lw) / 2;
  const ly = (H - lh) / 2;
  actx.save();
  roundRect(actx, lx, ly, lw, lh, 18);
  actx.clip();
  actx.translate(lx, ly);
  drawLawn(actx, lw, lh, { lanes: Math.max(3, Math.round(lh / 34)) });
  // hellingsschaduw
  if (state.slope >= 50) {
    const g = actx.createLinearGradient(0, 0, lw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${state.slope >= 70 ? 0.4 : 0.22})`);
    actx.fillStyle = g;
    actx.fillRect(0, 0, lw, lh);
  }
  // obstakels
  const obs = [[0.75, 0.3], [0.25, 0.7], [0.55, 0.62]].slice(0, state.complex - 1 + (state.complex > 1 ? 1 : 0));
  for (const [ox, oy] of obs) {
    actx.fillStyle = '#2d6b20';
    actx.beginPath();
    actx.arc(ox * lw, oy * lh, Math.min(lw, lh) * 0.1, 0, Math.PI * 2);
    actx.fill();
    actx.strokeStyle = 'rgba(255,162,92,0.9)';
    actx.setLineDash([4, 4]);
    actx.lineWidth = 1.5;
    actx.stroke();
    actx.setLineDash([]);
  }
  // maaier(s)
  const n = advice ? Math.min(advice.count, 3) : 1;
  for (let k = 0; k < n; k++) {
    const sz = 34;
    const pad = sz * 0.6;
    const t = aT * 0.25 + k * 0.37;
    const lanesN = Math.max(2, Math.floor((lh - pad) / (sz * 0.8)));
    const total = lanesN * 2;
    const f = (t % 1) * total;
    const lane = Math.floor(f / 2);
    const dir = lane % 2 === 0 ? 1 : -1;
    const local = (f % 2) / 2;
    const yy = pad + lane * ((lh - 2 * pad) / Math.max(1, lanesN - 1));
    const xx = dir > 0 ? pad + local * (lw - 2 * pad) : lw - pad - local * (lw - 2 * pad);
    drawMower(actx, xx, yy, dir > 0 ? 0 : Math.PI, sz, { wheel: aT });
  }
  actx.restore();
  // rand: draad of draadloos
  actx.save();
  roundRect(actx, lx + 6, ly + 6, lw - 12, lh - 12, 14);
  actx.strokeStyle = state.wireless ? 'rgba(125,255,155,0.9)' : 'rgba(255,106,19,0.95)';
  actx.lineWidth = 2;
  if (state.wireless) {
    actx.setLineDash([7, 6]);
    actx.lineDashOffset = -aT * 20;
  }
  actx.stroke();
  actx.restore();
  // label
  actx.font = '600 13px Inter, system-ui, sans-serif';
  actx.fillStyle = 'rgba(255,255,255,0.75)';
  actx.fillText(`${nf.format(state.area)} m²  ·  ${state.wireless ? 'virtuele grens (EPOS™)' : 'begrenzingsdraad'}`, 14, H - 14);
}
requestAnimationFrame(advisorLoop);

// ---------------------------------------------------------------- contact
const icons = {
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.8A8 8 0 1 1 21 12Z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
};
const items = [];
if (SITE.phone) items.push(`<li><span class="ci">${icons.phone}</span><a href="tel:${SITE.phone.replace(/[^+\d]/g, '')}">${SITE.phone}</a></li>`);
if (SITE.whatsapp) items.push(`<li><span class="ci">${icons.chat}</span><a href="https://wa.me/${SITE.whatsapp}" rel="noopener">WhatsApp ons</a></li>`);
if (SITE.email) items.push(`<li><span class="ci">${icons.mail}</span><a href="mailto:${SITE.email}">${SITE.email}</a></li>`);
if (SITE.region) items.push(`<li><span class="ci">${icons.pin}</span><span>${SITE.region}</span></li>`);
$('#contact-list').innerHTML = items.join('');
$('#footer-legal').textContent = `© ${new Date().getFullYear()} ${SITE.name}${SITE.kvk ? ` · KvK ${SITE.kvk}` : ''}`;

const form = $('#contact-form');
function prefillMessage(text, area) {
  const ta = form.elements.bericht;
  ta.value = text;
  if (area) form.elements.oppervlak.value = area;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const note = $('#form-note');
  let ok = true;
  for (const name of ['naam', 'email']) {
    const el = form.elements[name];
    const valid = el.value.trim() && (name !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
    el.closest('.input').classList.toggle('invalid', !valid);
    if (!valid) ok = false;
  }
  if (!ok) {
    note.className = 'form-note err';
    note.textContent = 'Vul uw naam en een geldig e-mailadres in.';
    return;
  }
  const d = Object.fromEntries(new FormData(form));
  const body = [
    `Naam: ${d.naam}`,
    `E-mail: ${d.email}`,
    d.telefoon && `Telefoon: ${d.telefoon}`,
    d.postcode && `Postcode: ${d.postcode}`,
    d.oppervlak && `Gazon: ${d.oppervlak} m²`,
    '',
    d.bericht,
  ].filter((x) => x !== undefined && x !== '').join('\n');
  location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Adviesaanvraag robotmaaier')}&body=${encodeURIComponent(body)}`;
  note.className = 'form-note ok';
  note.textContent = 'Uw mailprogramma wordt geopend met de aanvraag. Bedankt!';
});
