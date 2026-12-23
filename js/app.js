(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const done = a => a.finished.catch(() => {});
const EASE = 'cubic-bezier(.16,1,.3,1)', EASE_IN = 'cubic-bezier(.55,0,1,.45)', BACK = 'cubic-bezier(.34,1.56,.64,1)';
const PROJECTS = window.PROJECTS || [];
const isTouch = matchMedia('(hover:none)').matches;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

const hero = $('.hero'), stage = $('#stage'), paint = $('#paint'), logosEl = $('#logos'), hintTxt = $('#hintTxt');
const W = () => hero.clientWidth, H = () => hero.clientHeight, small = () => W() < 760;

/* ---------------- nav ---------------- */
const nav = $('#nav');
addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > 40), { passive:true });

/* ---------------- pointer (hero-local) ---------------- */
const P = { x:-1e4, y:-1e4, vx:0, vy:0, t:0, in:false };
let lastMove = performance.now();
hero.addEventListener('pointermove', e => {
  const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
  if (P.in) { const dt = Math.max(8, now - P.t) / 1000; P.vx = P.vx * .5 + (x - P.x) / dt * .5; P.vy = P.vy * .5 + (y - P.y) / dt * .5; }
  P.x = x; P.y = y; P.t = now; P.in = true; lastMove = now;
});
hero.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { P.in = false; P.x = P.y = -1e4; P.vx = P.vy = 0; } });

/* ---------------- tools ---------------- */
const adobe = (bg, fg, t) => `<svg viewBox="0 0 240 234" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="234" rx="42" fill="${bg}"/><text x="120" y="152" text-anchor="middle" font-family="Manrope,Arial,sans-serif" font-weight="700" font-size="112" letter-spacing="-5" fill="${fg}">${t}</text></svg>`;
const TOOLS = [
  { id:'ps', name:'Photoshop',     color:'#31A8FF', svg:adobe('#001E36', '#31A8FF', 'Ps'), tip:'Pick any tool on my toolbar — then paint the wall' },
  { id:'ai', name:'Illustrator',   color:'#FF9A00', svg:adobe('#330000', '#FF9A00', 'Ai'), tip:'Move over me to see the photo — click to recolor' },
  { id:'pr', name:'Premiere Pro',  color:'#EA77FF', svg:adobe('#2A0634', '#EA77FF', 'Pr'), tip:'Grab me and swing — I’m hanging on the playhead' },
  { id:'ae', name:'After Effects', color:'#9999FF', svg:adobe('#00005B', '#9999FF', 'Ae'), tip:'Move your mouse — bend the graph' },
  { id:'hf', name:'Higgsfield',    color:'#CCFF2E', svg:'<img src="assets/me/higgsfield.png" alt="" draggable="false">', tip:'Click — action!' },
  { id:'bl', name:'Blender',       color:'#F5792A', svg:`<svg viewBox="0 0 240 234" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="234" rx="42" fill="#1E1E1E"/><g transform="translate(10 8)"><path d="M48 118l70-50a8 8 0 019 13l-58 42z" fill="#F5792A"/><path d="M62 88h56l-10 12H62a6 6 0 010-12z" fill="#F5792A"/><circle cx="132" cy="124" r="56" fill="#F5792A"/><circle cx="132" cy="124" r="37" fill="#fff"/><circle cx="132" cy="124" r="22" fill="#265787"/></g></svg>`, tip:'Move to orbit the cube — click it' },
];
const tool = id => TOOLS.find(t => t.id === id);
const HOME_TIP = isTouch ? 'Tap a tool — each one opens a scene' : 'Hover a tool, click to open its scene';

/* ================= characters (layered PNG cutouts) ================= */
const META = {};
const loadMeta = n => META[n] !== undefined ? Promise.resolve(META[n])
  : fetch(`assets/who/${n}/meta.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(m => (META[n] = m));
const decode = src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
const preloadWho = async n => { const m = await loadMeta(n); if (m) { const hd = k => decode(`assets/who/${n}/head-${k}.webp`); await Promise.all([decode(`assets/who/${n}/${m.body || 'body'}.webp`), hd(m.default)]); m.heads.forEach(k => k !== m.default && hd(k)); } return m; };   // show him as soon as the resting pose is in; other expressions follow

class Who {
  constructor(name, parent){
    const m = this.m = META[name]; this.name = name;
    const e = this.e = el('div', 'who who--' + name);
    const body = new Image(); body.className = 'body'; body.alt = ''; body.draggable = false; body.src = `assets/who/${name}/${m.body || 'body'}.webp`;
    e.appendChild(body);
    const [L, T, hw, hh] = m.head;
    const hd = this.head = el('div', 'head');
    hd.style.cssText = `left:${L / m.W * 100}%;top:${T / m.H * 100}%;width:${hw / m.W * 100}%;height:${hh / m.H * 100}%;--px:${(m.pivot[0] - L) / hw * 100}%;--py:${(m.pivot[1] - T) / hh * 100}%`;
    this.imgs = {};
    m.heads.forEach(k => { const i = new Image(); i.alt = ''; i.draggable = false; i.src = `assets/who/${name}/head-${k}.webp`; hd.appendChild(i); this.imgs[k] = i; });
    e.appendChild(hd);
    this.expr = null; this.setExpr(m.default);
    Object.assign(this, { hr:0, hv:0, hx:0, hxv:0, hy:0, hyv:0, over:null, overUntil:0, s:1, x:0, y:0, ox:0, oy:0, wpx:0, hpx:0 });
    parent.appendChild(e);
  }
  setExpr(k){ if (!this.imgs[k]) k = this.m.default; if (k === this.expr) return; this.expr = k; for (const [n, i] of Object.entries(this.imgs)) i.classList.toggle('on', n === k); }
  flash(k, ms){ if (this.imgs[k]) { this.over = k; this.overUntil = performance.now() + ms; } }
  size(height){ this.s = height / this.m.H; this.wpx = this.m.W * this.s; this.hpx = height; this.e.style.width = this.wpx + 'px'; this.e.style.height = height + 'px'; }
  place(cx, bottom, height){ this.size(height); this.x = cx - this.wpx / 2; this.y = bottom - height; }
  placeAt(px, py, ax, ay, height){ this.size(height); this.x = px - ax * this.s; this.y = py - ay * this.s; }
  apply(extra = ''){ this.e.style.transform = `translate3d(${(this.x + this.ox).toFixed(1)}px,${(this.y + this.oy).toFixed(1)}px,0) ${extra}`; }
  face(){ const [fx, fy, fw] = this.m.face; return { x:this.x + this.ox + (fx + fw / 2) * this.s, y:this.y + this.oy + (fy + fw / 2) * this.s, r:fw * .8 * this.s }; }
  /* spring the head toward a point, choose the expression */
  look(dt, base){
    const f = this.face(), has = P.in, fw = this.m.face[2] * this.s;
    const dx = has ? P.x - f.x : 0, dy = has ? P.y - f.y : 0;
    const idle = performance.now() - lastMove > 3500, t = performance.now() / 1000;
    let tr = clamp(dx / (W() * .45), -1, 1) * 6, tx = clamp(dx / (W() * .5), -1, 1) * fw * .07, ty = clamp(dy / (H() * .5), -1, 1) * fw * .05;
    if (!has || idle) { tr = Math.sin(t * .5) * 3; tx = Math.sin(t * .5) * fw * .04; ty = Math.sin(t * .37) * fw * .02; }
    const k = 70, c = 11;
    this.hv += ((tr - this.hr) * k - this.hv * c) * dt; this.hr += this.hv * dt;
    this.hxv += ((tx - this.hx) * k - this.hxv * c) * dt; this.hx += this.hxv * dt;
    this.hyv += ((ty - this.hy) * k - this.hyv * c) * dt; this.hy += this.hyv * dt;
    if (!this.m.baked) this.head.style.transform = `translate(${this.hx.toFixed(2)}px,${this.hy.toFixed(2)}px) rotate(${this.hr.toFixed(2)}deg)`;
    this.setExpr(performance.now() < this.overUntil ? this.over : base);
  }
  hit(dir, v){ this.hv += dir * clamp(v * .05, 10, 80); this.hxv += dir * clamp(v * .04, 4, 60); }
}

/* ================= orbiting logos =================
   The tools float on a slow ellipse around Oliver. Hovering one pauses the orbit, grows it and lights it up;
   a click (or Enter) opens that tool's scene. Nothing runs away from the cursor. */
const bodies = TOOLS.map((t, i) => {
  const e = el('button', 'logo', t.svg + `<b>${t.name}</b>`);
  e.type = 'button'; e.setAttribute('aria-label', t.name); e.style.setProperty('--c', t.color);
  logosEl.appendChild(e);
  const b = { t, e, i, x:0, y:0, r:30, ph:rnd(0, 6.28), hov:false, s:1, rot:0 };
  e.addEventListener('pointerenter', () => { b.hov = true; });
  e.addEventListener('pointerleave', () => { b.hov = false; });
  e.addEventListener('focus', () => { b.hov = true; }); e.addEventListener('blur', () => { b.hov = false; });
  e.addEventListener('click', () => go(t.id));
  return b;
});
let orbit = -Math.PI / 2, orbitV = .16, placed = false;
function sizeLogos(){ const s = clamp(Math.min(W(), H()) * .085, 52, 86); bodies.forEach(b => { b.r = s / 2; b.e.style.setProperty('--s', s + 'px'); }); }
function seedLogos(){ placed = false; }
function physics(dt, t){
  const w = W(), h = H(), top = (cur && cur.top ? cur.top() : 74) + 10, bot = h - (small() ? 140 : 96);
  const any = bodies.some(b => b.hov);
  orbitV += ((any ? 0 : .16) - orbitV) * Math.min(1, dt * 5);
  orbit += orbitV * dt;
  const cx = w / 2, cy = (top + bot) / 2 + (small() ? 10 : 20);
  const rx = small() ? w * .4 : Math.min(w * .4, h * .78), ry = Math.max(60, (bot - top) / 2 - bodies[0].r - 6);
  const n = bodies.length, k = Math.min(1, dt * (placed ? 3.5 : 60));
  for (const b of bodies) {
    const a = orbit + b.i / n * Math.PI * 2, sn = Math.sin(a);
    const tx = cx + Math.cos(a) * rx, ty = cy + sn * ry + Math.sin(t * 1.1 + b.ph) * 6;
    b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
    const depth = (sn + 1) / 2;                       // 0 = far side (behind him), 1 = near side
    const e8 = Math.min(1, dt * 9);
    b.s += ((b.hov ? 1.2 : .84 + depth * .16) - b.s) * e8;
    b.rot += ((b.hov ? 0 : Math.sin(t * .8 + b.ph) * 6) - b.rot) * e8;
    b.e.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) rotate(${b.rot.toFixed(1)}deg) scale(${b.s.toFixed(3)})`;
    b.e.style.zIndex = b.hov || depth > .42 ? 6 : 1;
    b.e.style.opacity = b.hov ? 1 : (.72 + depth * .28).toFixed(2);
  }
  placed = true;
}

/* ================= scene engine ================= */
let cur = null, curId = null, busy = false, queued = null;
const SCENES = {};

async function go(id){
  if (busy) { queued = id; return; }
  if (id === curId) { if (cur && cur.poke) cur.poke(); return; }
  busy = true;
  const T = tool(id);
  hero.style.setProperty('--tool', T ? T.color : '#2B4BFF');
  hero.classList.toggle('on-scene', id !== 'home');
  bodies.forEach(b => b.e.classList.toggle('active', b.t.id === id));
  hintTxt.textContent = T ? T.tip : HOME_TIP;
  const ready = Promise.all([...(SCENES[id].need || []).map(preloadWho), id === 'ai' ? aiLoad() : null]);
  const prev = cur, prevId = curId;
  if (prev && prev.leave) await prev.leave(id);
  await ready;
  if (prev) prev.root.remove();
  const root = el('div', 'scene sc-' + id); stage.appendChild(root);
  cur = SCENES[id].make(root); cur.root = root; curId = id;
  if (cur.lay) cur.lay();
  await (cur.enter ? cur.enter(prevId) : null);
  busy = false;
  if (queued) { const q = queued; queued = null; go(q); }
}
$('#back').addEventListener('click', () => go('home'));
addEventListener('keydown', e => { if (e.key === 'Escape' && curId && curId !== 'home' && !document.querySelector('.sx-lb.open')) go('home'); });

const fadeOut = (node, ms = 320) => done(node.animate([{ opacity:1, filter:'blur(0)', scale:'1' }, { opacity:0, filter:'blur(10px)', scale:'.94' }], { duration:ms, easing:EASE_IN, fill:'forwards' }));
const riseIn = (node, ms = 900, delay = 0) => done(node.animate([{ opacity:0, translate:'0 60px', filter:'blur(8px)' }, { opacity:1, translate:'0 0', filter:'blur(0)' }], { duration:ms, delay, easing:EASE, fill:'backwards' }));
const spinOut = node => done(node.animate([{ rotate:'y 0deg' }, { rotate:'y 90deg' }], { duration:300, easing:EASE_IN, fill:'forwards' }));
const spinIn = node => done(node.animate([{ rotate:'y -90deg' }, { rotate:'y 0deg' }], { duration:520, easing:BACK }));
const fallOut = (who) => { who.flash('playful', 2000); return done(who.e.animate([{ translate:'0 0', rotate:'0deg' }, { translate:'0 -36px', rotate:'-4deg', offset:.25 }, { translate:`0 ${H() * 1.2}px`, rotate:'14deg' }], { duration:760, easing:'cubic-bezier(.5,0,.9,.6)', fill:'forwards' })); };

/* ---------------- HOME: sitting with the mug ---------------- */
SCENES.home = { need:['sit'], make(root){
  const who = new Who('sit', root);
  const steam = el('div', 'steam', '<i></i><i></i><i></i>'); who.e.appendChild(steam);
  const hit = el('div', 'hit'); hit.style.cssText = 'left:22%;top:3%;width:56%;height:62%'; who.e.appendChild(hit);
  let squash = 0;
  hit.addEventListener('click', () => { who.flash('playful', 1400); squash = 1; who.hit(Math.random() < .5 ? -1 : 1, 500); });
  hit.addEventListener('pointerenter', () => who.flash('smile', 900));
  let lean = 0;
  return {
    who,
    lay(){ const w = W(), h = H(), ht = Math.min(h * (small() ? .66 : .8), w * (small() ? 1.3 : .9)); who.place(w / 2, h + ht * .03, ht); who.apply(); },
    async enter(from){
      if (from === 'ps') await spinIn(who.e);
      else await riseIn(who.e, from ? 800 : 1200, from ? 0 : 150);
    },
    async leave(to){
      if (to === 'ps') return spinOut(who.e);
      if (to === 'pr') return fallOut(who);
      if (to === 'ai') { who.flash('smile', 600); await aiLoad(); return done(who.e.animate([{ opacity:1 }, { opacity:0 }], { duration:160, fill:'forwards' })); }
      return fadeOut(who.e);
    },
    tick(t, dt){
      const near = P.in && Math.hypot(P.x - W() / 2, P.y - (who.y + who.hpx * .4)) < who.hpx * .42;
      const idle = performance.now() - lastMove > 3500;
      who.look(dt, near ? 'smile' : idle ? 'curious' : 'front');
      lean += ((P.in ? clamp((P.x - W() / 2) / W(), -.5, .5) * 1.6 : 0) - lean) * Math.min(1, dt * 4);
      squash = Math.max(0, squash - dt * 3);
      const sq = Math.sin(squash * Math.PI) * .03 * squash;
      who.apply(`rotate(${lean.toFixed(2)}deg) scale(${(1 + sq).toFixed(4)},${(1 + Math.sin(t * 1.7) * .004 - sq).toFixed(4)})`);
    },
    obstacles(){
      const f = who.face(), w = W();
      return [
        { x:f.x, y:f.y, r:f.r, hit:(v, dir) => { who.flash(v > 900 ? 'playful' : 'curious', 1300); who.hit(dir, v); } },
        { x:w / 2, y:who.y + who.hpx * .48, r:who.wpx * .27 },
        { x:w / 2, y:who.y + who.hpx * .8, r:who.wpx * .43 },
      ];
    },
  };
} };

/* ---------------- PHOTOSHOP: the real toolbar in my hand ---------------- */
const PS_TOOLS = [
  ['move', 'Move Tool', 'V'], ['marq', 'Rectangular Marquee', 'M'], ['lasso', 'Lasso Tool', 'L'], ['qsel', 'Quick Selection', 'W'], ['crop', 'Crop Tool', 'C'], ['frame', 'Frame Tool', 'K'],
  ['drop', 'Eyedropper', 'I'], ['heal', 'Spot Healing Brush', 'J'], ['brush', 'Brush Tool', 'B'], ['stamp', 'Clone Stamp', 'S'], ['hist', 'History Brush', 'Y'], ['eraser', 'Eraser Tool', 'E'],
  ['grad', 'Gradient Tool', 'G'], ['blur', 'Blur Tool', ''], ['smudge', 'Smudge Tool', ''], ['dodge', 'Dodge Tool', 'O'], ['pen', 'Pen Tool', 'P'], ['type', 'Type Tool', 'T'],
  ['psel', 'Path Selection', 'A'], ['rect', 'Rectangle Tool', 'U'], ['hand', 'Hand Tool', 'H'], ['zoom', 'Zoom Tool', 'Z'], ['more', 'Edit Toolbar…', ''], ['swap', 'Swap Colors', 'X'],
];
const ctx = paint.getContext('2d');
let DPR = 1;
function sizePaint(){
  DPR = Math.min(devicePixelRatio || 1, 2);
  const w = W(), h = H(), old = paint.width ? ctx.getImageData(0, 0, paint.width, paint.height) : null;
  paint.width = Math.round(w * DPR); paint.height = Math.round(h * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (old) ctx.putImageData(old, 0, 0);
}
SCENES.ps = { need:['ps'], make(root){
  const who = new Who('ps', root), m = who.m, [bx, , bw] = m.bar;
  const btns = {};
  m.icons.forEach((y, i) => {
    const [k, name, key] = PS_TOOLS[i] || ['more', 'Tool', ''];
    const b = el('button', 'tb'); b.type = 'button';
    b.style.cssText = `left:${(bx + 2) / m.W * 100}%;top:${(y - 20) / m.H * 100}%;width:${(bw - 4) / m.W * 100}%;height:${40 / m.H * 100}%`;
    b.setAttribute('aria-label', name); b.dataset.tip = name + (key ? `  (${key})` : '');
    b.addEventListener('click', e => { e.stopPropagation(); pick(k); });
    b.addEventListener('pointerenter', () => showTip(b));
    b.addEventListener('pointerleave', () => tip.classList.remove('on'));
    who.e.appendChild(b); btns[k] = b;
  });
  const sw = el('i', 'fgsw'), [swx, swy, sws] = m.swatch || [614, 1161, 28];
  sw.style.cssText = `left:${swx / m.W * 100}%;top:${swy / m.H * 100}%;width:${sws / m.W * 100}%;height:${sws / m.H * 100}%`;
  who.e.appendChild(sw);
  const tip = el('div', 'ps-tip'); root.appendChild(tip);
  const ov = el('div', 'ps-ov', `<svg><path class="ants"/><path class="penp"/><g class="anch"></g><line class="gl"/></svg>`); root.appendChild(ov);
  const svg = $('svg', ov), ants = $('.ants', svg), penp = $('.penp', svg), anch = $('.anch', svg), gl = $('.gl', svg);
  let box = null, crop = null;
  const PAL = ['#2B4BFF', '#31A8FF', '#6E86FF', '#EEF0F6', '#FF9A00', '#EA77FF'];
  let fg = '#2B4BFF', toolK = 'brush', down = null, pen = [], zoomed = false, pan = [0, 0], words = 0;
  const WORDS = ['Oliver Wael', 'Creative Director', 'OliMedia', 'Design.', 'Make it bold.'];
  function showTip(b){ const r = b.getBoundingClientRect(), h = hero.getBoundingClientRect(); tip.textContent = b.dataset.tip; tip.style.left = (r.right - h.left + 12) + 'px'; tip.style.top = (r.top - h.top + r.height / 2 - 14) + 'px'; tip.classList.add('on'); }
  function setFg(c){ fg = c; sw.style.background = c; }
  function clearOv(){ ants.setAttribute('d', ''); penp.setAttribute('d', ''); anch.innerHTML = ''; gl.setAttribute('x1', 0); gl.setAttribute('x2', 0); gl.setAttribute('y1', 0); gl.setAttribute('y2', 0); if (box) { box.remove(); box = null; } if (crop) { crop.remove(); crop = null; } }
  function pick(k){
    if (k === 'swap') { setFg(fg === '#EEF0F6' ? '#2B4BFF' : '#EEF0F6'); return; }
    if (k === 'drop') { setFg(PAL[(PAL.indexOf(fg) + 1) % PAL.length]); }
    if (k === 'more') { const opts = ['brush', 'grad', 'type', 'rect', 'pen', 'marq']; k = opts[Math.floor(Math.random() * opts.length)]; }
    if (k === 'zoom') { zoomed = !zoomed; setZoom(W() * .5, H() * .45); }
    if (k !== 'pen') { pen = []; penp.setAttribute('d', ''); anch.innerHTML = ''; }
    toolK = k; Object.entries(btns).forEach(([n, b]) => b.classList.toggle('on', n === k));
    paint.dataset.tool = k; who.flash('smile', 600);
  }
  function setZoom(x, y){
    for (const n of [root, paint]) { n.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; n.style.transformOrigin = `${x}px ${y}px`; n.style.transform = zoomed ? 'scale(1.35)' : ''; }
  }
  const pt = e => { const r = paint.getBoundingClientRect(), s = r.width / W(); return { x:(e.clientX - r.left) / s, y:(e.clientY - r.top) / s }; };
  const STROKE = {
    brush:{ w:12, c:() => fg, glow:true }, qsel:{ w:34, c:() => 'rgba(49,168,255,.25)' }, dodge:{ w:44, c:() => 'rgba(255,255,255,.12)', op:'lighter' },
    eraser:{ w:48, op:'destination-out', c:() => '#000' }, heal:{ w:34, op:'destination-out', c:() => 'rgba(0,0,0,.35)' },
    stamp:{ w:30, c:() => fg, dash:true }, hist:{ w:30, op:'destination-out', c:() => 'rgba(0,0,0,.5)' },
  };
  function seg(a, b){
    const S = STROKE[toolK];
    ctx.save(); ctx.globalCompositeOperation = S.op || 'source-over'; ctx.strokeStyle = S.c(); ctx.lineWidth = S.w; ctx.lineCap = ctx.lineJoin = 'round';
    if (S.glow) { ctx.shadowColor = fg; ctx.shadowBlur = 18; }
    if (S.dash) ctx.setLineDash([2, 10]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
  }
  function smear(a, b, blur){
    ctx.save(); ctx.beginPath(); ctx.arc(b.x, b.y, 34, 0, 7); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = blur ? 'blur(4px)' : 'none';
    ctx.drawImage(paint, blur ? 0 : (b.x - a.x) * DPR * .8, blur ? 0 : (b.y - a.y) * DPR * .8);
    ctx.restore(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  const rectOf = (a, b) => ({ x:Math.min(a.x, b.x), y:Math.min(a.y, b.y), w:Math.abs(b.x - a.x), h:Math.abs(b.y - a.y) });
  const boxEl = (cls, r) => { if (!box) { box = el('div', cls); root.appendChild(box); } box.className = cls; Object.assign(box.style, { left:r.x + 'px', top:r.y + 'px', width:r.w + 'px', height:r.h + 'px' }); };
  const smooth = pts => pts.length < 2 ? '' : pts.reduce((d, p, i) => { if (!i) return `M${p.x},${p.y}`; const a = pts[i - 1], mx = (a.x + p.x) / 2, my = (a.y + p.y) / 2; return d + ` Q${a.x},${a.y} ${mx},${my}`; }, '') + ` L${pts[pts.length - 1].x},${pts[pts.length - 1].y}`;

  function onDown(e){
    if (curId !== 'ps') return;
    e.preventDefault(); try { paint.setPointerCapture(e.pointerId); } catch (_) {}
    const p = pt(e); down = { a:p, last:p, pts:[p], ox:who.ox, oy:who.oy, pan:[...pan] };
    if (toolK !== 'marq' && toolK !== 'crop' && toolK !== 'lasso' && toolK !== 'pen') { if (box && toolK !== 'rect' && toolK !== 'frame') { box.remove(); box = null; } ants.setAttribute('d', ''); }
    if (toolK === 'type') { ctx.save(); ctx.font = `800 ${Math.round(clamp(W() * .045, 28, 72))}px Manrope, sans-serif`; ctx.fillStyle = fg; ctx.shadowColor = fg; ctx.shadowBlur = 24; ctx.textBaseline = 'middle'; ctx.fillText(WORDS[words++ % WORDS.length], p.x, p.y); ctx.restore(); down = null; }
    else if (toolK === 'pen') {
      if (pen.length > 2 && Math.hypot(p.x - pen[0].x, p.y - pen[0].y) < 14) {
        ctx.save(); ctx.beginPath(); new Path2D(); const path = new Path2D(smooth(pen.concat([pen[0]])) + ' Z');
        ctx.fillStyle = fg; ctx.globalAlpha = .45; ctx.fill(path); ctx.globalAlpha = 1; ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke(path); ctx.restore();
        pen = []; penp.setAttribute('d', ''); anch.innerHTML = ''; down = null; return;
      }
      pen.push(p); penp.setAttribute('d', smooth(pen));
      anch.innerHTML = pen.map((q, i) => `<rect x="${q.x - 4}" y="${q.y - 4}" width="8" height="8" class="${i ? '' : 'first'}"/>`).join('');
      down = null;
    }
    else if (toolK === 'drop') { setFg(PAL[(PAL.indexOf(fg) + 1) % PAL.length]); down = null; }
    else if (toolK === 'zoom') { zoomed = !zoomed; setZoom(p.x, p.y); down = null; }
    else if (STROKE[toolK]) seg(p, { x:p.x + .1, y:p.y });
  }
  function onMove(e){
    if (!down) return;
    const p = pt(e), a = down.a;
    if (STROKE[toolK]) seg(down.last, p);
    else if (toolK === 'blur' || toolK === 'smudge') smear(down.last, p, toolK === 'blur');
    else if (toolK === 'marq') boxEl('marq', rectOf(a, p));
    else if (toolK === 'rect' || toolK === 'frame') boxEl('shp-prev', rectOf(a, p));
    else if (toolK === 'crop') { if (!crop) { crop = el('div', 'cropbox', '<i></i><i></i><i></i><i></i>'); root.appendChild(crop); } const r = rectOf(a, p); Object.assign(crop.style, { left:r.x + 'px', top:r.y + 'px', width:r.w + 'px', height:r.h + 'px' }); }
    else if (toolK === 'lasso') { down.pts.push(p); ants.setAttribute('d', 'M' + down.pts.map(q => `${q.x},${q.y}`).join(' L')); }
    else if (toolK === 'grad') { gl.setAttribute('x1', a.x); gl.setAttribute('y1', a.y); gl.setAttribute('x2', p.x); gl.setAttribute('y2', p.y); }
    else if (toolK === 'move' || toolK === 'psel') { who.ox = down.ox + (p.x - a.x); who.oy = down.oy + (p.y - a.y); }
    else if (toolK === 'hand') { pan = [down.pan[0] + p.x - a.x, down.pan[1] + p.y - a.y]; paint.style.translate = `${pan[0]}px ${pan[1]}px`; }
    down.last = p;
  }
  function onUp(e){
    if (!down) return;
    const p = pt(e), a = down.a, r = rectOf(a, p);
    if (toolK === 'lasso') ants.setAttribute('d', ants.getAttribute('d') + ' Z');
    if (toolK === 'rect' && r.w > 4) { ctx.save(); ctx.fillStyle = fg; ctx.shadowColor = fg; ctx.shadowBlur = 30; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.restore(); box && box.remove(); box = null; }
    if (toolK === 'frame' && r.w > 4) { ctx.save(); ctx.strokeStyle = 'rgba(238,240,246,.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y + r.h); ctx.moveTo(r.x + r.w, r.y); ctx.lineTo(r.x, r.y + r.h); ctx.stroke(); ctx.restore(); box && box.remove(); box = null; }
    if (toolK === 'grad' && Math.hypot(p.x - a.x, p.y - a.y) > 6) {
      const g = ctx.createLinearGradient(a.x, a.y, p.x, p.y); g.addColorStop(0, fg); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = g; ctx.fillRect(0, 0, W(), H()); ctx.restore(); gl.setAttribute('x2', a.x); gl.setAttribute('y2', a.y);
    }
    if (toolK === 'move' || toolK === 'psel') who.flash('smile', 800);
    down = null;
  }
  const keyH = e => {
    if (curId !== 'ps' || e.metaKey || e.ctrlKey || /input|textarea/i.test(e.target.tagName)) return;
    const k = PS_TOOLS.find(x => x[2] && x[2].toLowerCase() === e.key.toLowerCase()); if (k) pick(k[0]);
  };
  paint.addEventListener('pointerdown', onDown); paint.addEventListener('pointermove', onMove);
  paint.addEventListener('pointerup', onUp); paint.addEventListener('pointercancel', onUp);
  addEventListener('keydown', keyH);
  setFg(fg); pick('brush');
  return {
    who,
    lay(){ const w = W(), h = H(), ht = Math.min(h * .9, w * (small() ? 1.25 : .95)); who.place(w * (small() ? .4 : .45), h + ht * .02, ht); who.apply(); },
    async enter(from){
      hero.classList.add('painting');
      if (from === 'home') await spinIn(who.e); else await riseIn(who.e, 800);
      who.flash('smile', 1200);
    },
    async leave(to){
      tip.classList.remove('on'); hero.classList.remove('painting');
      paint.removeEventListener('pointerdown', onDown); paint.removeEventListener('pointermove', onMove); paint.removeEventListener('pointerup', onUp); paint.removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', keyH);
      done(paint.animate([{ opacity:1 }, { opacity:0 }], { duration:350, fill:'forwards' })).then(() => { ctx.clearRect(0, 0, W(), H()); paint.getAnimations().forEach(a => a.cancel()); });
      zoomed = false; setZoom(0, 0); paint.style.translate = ''; delete paint.dataset.tool;
      if (to === 'home') return spinOut(who.e);
      if (to === 'pr') return fallOut(who);
      return fadeOut(who.e);
    },
    tick(t, dt){ who.look(dt, 'smile'); who.apply(`scale(1,${(1 + Math.sin(t * 1.7) * .003).toFixed(4)})`); },
    obstacles(){ const f = who.face(); return [{ x:f.x, y:f.y, r:f.r, hit:(v, d) => who.hit(d, v) }]; },
  };
} };

/* ---------------- PREMIERE: hanging from the playhead ---------------- */
SCENES.pr = { need:['hang'], make(root){
  const clips = (n, cls) => Array.from({ length:n }, () => `<i class="${cls[Math.floor(Math.random() * cls.length)]}" style="width:${Math.round(rnd(60, 220))}px"></i>`).join('');
  const rowHTML = cls => { const c = clips(14, cls); return `<div class="ptl__track"><div class="ptl__row">${c}${c}</div></div>`; };
  const tl = el('div', 'ptl', `<div class="ptl__ruler"></div>${rowHTML(['v1', 'v2'])}${rowHTML(['v2', 'v1', 'v1'])}${rowHTML(['a1'])}<div class="ptl__head"></div><div class="ptl__tc">00:00:00:00</div>`);
  root.appendChild(tl);
  const rows = $$('.ptl__row', tl), head = $('.ptl__head', tl), tc = $('.ptl__tc', tl);
  const who = new Who('hang', root), m = who.m, [gx, gy] = m.grip;
  who.e.style.transformOrigin = `${gx / m.W * 100}% ${gy / m.H * 100}%`;
  const hit = el('div', 'hit'); hit.style.cssText = 'left:0;top:0;width:100%;height:100%;cursor:grab'; who.e.appendChild(hit);
  let th = 0, om = 0, px = 0, py = 0, ht = 0, drop = -1, dropV = 0, grab = null, off = 0, frames = 0;
  hit.addEventListener('pointerdown', e => { e.preventDefault(); try { hit.setPointerCapture(e.pointerId); } catch (_) {} grab = { t:performance.now(), moved:false }; hit.style.cursor = 'grabbing'; });
  hit.addEventListener('pointermove', () => { if (grab) grab.moved = true; });
  const rel = () => { if (!grab) return; if (!grab.moved) { om += (Math.random() < .5 ? -1 : 1) * 3; who.flash('playful', 1200); } grab = null; hit.style.cursor = 'grab'; };
  hit.addEventListener('pointerup', rel); hit.addEventListener('pointercancel', rel);
  return {
    who,
    lay(){
      const w = W(), h = H(); tl.style.top = (small() ? 110 : Math.max(96, h * .15)) + 'px';
      px = w * .5; py = tl.offsetTop + 14 + 8;
      ht = Math.min((h * .98 - py) / (1 - gy / m.H), w * 1.8);
      head.style.left = px + 'px';
    },
    async enter(){
      tl.animate([{ transform:'translateY(-180%)', opacity:0 }, { transform:'none', opacity:1 }], { duration:600, easing:EASE, fill:'backwards' });
      drop = -H() * .9; dropV = 0; who.flash('playful', 1600);
      await wait(700);
    },
    async leave(){
      grab = null; who.flash('playful', 1500);
      tl.animate([{ transform:'none', opacity:1 }, { transform:'translateY(-180%)', opacity:0 }], { duration:500, easing:EASE_IN, fill:'forwards' });
      await done(who.e.animate([{ translate:'0 0' }, { translate:`0 ${H() * 1.3}px` }], { duration:620, easing:EASE_IN, fill:'forwards' }));
    },
    tick(t, dt){
      if (drop < 0) { dropV += 3200 * dt; drop += dropV * dt; if (drop >= 0) { drop = 0; om = (Math.random() < .5 ? -1 : 1) * clamp(dropV * .0016, 1.2, 3.4); tl.animate([{ transform:'translateY(0)' }, { transform:'translateY(7px)' }, { transform:'translateY(0)' }], { duration:300, easing:EASE }); } }
      const L = ht * .5, g = 2600;
      let al;
      if (grab && P.in) { const targ = clamp(Math.atan2(-(P.x - px), P.y - py), -.85, .85); al = (targ - th) * 140 - om * 16; }
      else {
        al = -(g / L) * Math.sin(th) - .6 * om;
        if (P.in && drop === 0 && Math.abs(P.x - px) < who.wpx * .7 && P.y > py && performance.now() - P.t < 60) al += clamp(-P.vx, -3000, 3000) * -.0028;
      }
      if (drop < 0) al = 0;
      om += al * dt; th += om * dt; if (Math.abs(th) > .95) { th = Math.sign(th) * .95; om *= -.3; }
      who.placeAt(px, py + drop, gx, gy, ht);
      who.apply(`rotate(${th.toFixed(4)}rad)`);
      const fast = Math.abs(om) > 2.2;
      who.look(dt, grab || fast ? 'playful' : performance.now() - lastMove > 3500 ? 'curious' : 'smile');
      off += (60 + Math.abs(om) * 160) * dt; frames += (1 + Math.abs(om)) * dt * 24;
      rows.forEach((r, i) => { const half = r.scrollWidth / 2 || 1; r.style.transform = `translateX(${-((off * (1 + i * .15)) % half)}px)`; });
      const f = Math.floor(frames), p2 = n => String(n).padStart(2, '0'); tc.textContent = `00:${p2(Math.floor(f / 1440) % 60)}:${p2(Math.floor(f / 24) % 60)}:${p2(f % 24)}`;
    },
    top(){ return tl.offsetTop + tl.offsetHeight + 6; },
    obstacles(){ return []; },
    poke(){ om += 2.5; who.flash('playful', 1000); },
  };
} };

/* ---------------- ILLUSTRATOR: run into a vector garden ---------------- */
/* ---------------- ILLUSTRATOR: Image Trace — I become a vector illustration ----------------
   An artboard snaps around me, the pen traces my outline, and the photo turns into flat vector colour.
   Move the mouse: a lens shows the photo underneath. Click (or a swatch): Recolor Artwork. */
const AI_PAL = [
  ['Original', null],
  ['OliMedia', ['#04071a', '#0a1033', '#101a55', '#16247c', '#1f36c4', '#2B4BFF', '#6E86FF', '#a8b6ff', '#e4e9ff']],
  ['Sunset', ['#14061a', '#2c0b33', '#561347', '#8c1d55', '#c9325a', '#ff5f45', '#ff9a00', '#ffc46b', '#fff1cf']],
  ['Pop', ['#000000', '#151515', '#2a0d55', '#5b2bff', '#ff2d95', '#ff6ec7', '#00d4ff', '#ccff2e', '#ffffff']],
  ['Ink', ['#050505', '#141414', '#262626', '#3c3c3c', '#585858', '#7c7c7c', '#a6a6a6', '#d2d2d2', '#f4f4f4']],
];
let AI_DATA = null, AI_IDX = null;
const aiLoad = () => AI_DATA ? Promise.resolve() : Promise.all([
  fetch('assets/gen/ai.json').then(r => r.json()),
  new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'assets/gen/ai-idx.png'; }),
  decode('assets/gen/ai-photo.webp'),
]).then(([j, im]) => {
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); AI_IDX = x.getImageData(0, 0, c.width, c.height); AI_DATA = j;
});
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function aiPaint(cv, pal){
  const cols = (pal || AI_DATA.cols.map(c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''))).map(hex);
  cv.width = AI_IDX.width; cv.height = AI_IDX.height;
  const x = cv.getContext('2d'), out = x.createImageData(cv.width, cv.height), s = AI_IDX.data, d = out.data;
  for (let i = 0; i < s.length; i += 4) { const c = cols[Math.min(8, Math.round(s[i] / 28))]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = s[i + 3]; }
  x.putImageData(out, 0, 0);
}
SCENES.ai = { need:['sit'], make(root){
  const m = META.sit, J = AI_DATA;
  const board = el('div', 'aib', `<span class="aib__tab">Oliver.ai @ 100% (RGB/Preview)</span><span class="aib__name">Artboard 1</span>${'<i></i>'.repeat(8)}`);
  const fig = el('div', 'aif', `<img class="aif__ph" src="assets/gen/ai-photo.webp" alt="" draggable="false"><canvas class="aif__v"></canvas><canvas class="aif__v aif__v2"></canvas>
    <svg class="aif__tr" viewBox="0 0 ${m.W} ${m.H}" preserveAspectRatio="none"><path class="aif__path" d="M${J.pts.map(p => p.join(',')).join(' L')} Z"/><g class="aif__anc">${J.pts.filter((_, i) => i % 2 === 0).map(p => `<rect x="${p[0] - 6}" y="${p[1] - 6}" width="12" height="12"/>`).join('')}</g><g class="aif__pen"><path d="M0,0 l10,-26 l10,26 l-10,8 z" /><circle cx="10" cy="-12" r="2.6"/></g></svg>
    <div class="aif__lens"><b>Photo</b></div>`);
  const sw = el('div', 'aisw', `<div class="aisw__h">Swatches · Recolor Artwork</div>${AI_PAL.map(([n, p], i) => `<button type="button" data-i="${i}" class="${i === 0 ? 'on' : ''}"><span>${(p || J.cols.map(c => `rgb(${c})`)).map(c => `<i style="background:${c}"></i>`).join('')}</span>${n}</button>`).join('')}`);
  root.append(board, fig, sw);
  const [v1, v2] = $$('.aif__v', fig), path = $('.aif__path', fig), pen = $('.aif__pen', fig), anc = $('.aif__anc', fig), lens = $('.aif__lens', fig);
  let pi = 0, front = v1, lx = 0, ly = 0, lr = 0, busyC = false;
  aiPaint(v1, AI_PAL[0][1]); v2.style.opacity = 0;
  const recolor = (i, ox = 50, oy = 45) => {
    if (busyC) return; busyC = true; pi = i;
    const back = front === v1 ? v2 : v1; aiPaint(back, AI_PAL[i][1]); back.style.opacity = 1; back.style.zIndex = 3; front.style.zIndex = 2;
    $$('button', sw).forEach(b => b.classList.toggle('on', +b.dataset.i === i));
    back.animate([{ clipPath:`circle(0% at ${ox}% ${oy}%)` }, { clipPath:`circle(150% at ${ox}% ${oy}%)` }], { duration:750, easing:'cubic-bezier(.65,0,.35,1)' }).onfinish = () => { front.style.opacity = 0; front = back; busyC = false; };
  };
  sw.addEventListener('click', e => { const b = e.target.closest('button'); if (b) recolor(+b.dataset.i); });
  fig.addEventListener('click', e => { const r = fig.getBoundingClientRect(); recolor((pi + 1) % AI_PAL.length, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
  const R = {};
  return {
    lay(){
      const w = W(), h = H(), ht = Math.min(h * (small() ? .66 : .8), w * (small() ? 1.3 : .9)), wd = m.W * ht / m.H;
      Object.assign(R, { x:w / 2 - wd / 2, y:h + ht * .03 - ht, w:wd, h:ht });
      Object.assign(fig.style, { left:R.x + 'px', top:R.y + 'px', width:wd + 'px', height:ht + 'px' });
      const top = Math.max(84, R.y + ht * .01), pad = 28;
      Object.assign(board.style, { left:Math.max(8, R.x - pad) + 'px', top:top + 'px', width:Math.min(w - 16, wd + pad * 2) + 'px', height:(h - top - 8) + 'px' });
    },
    async enter(){
      board.animate([{ opacity:0, transform:'scale(1.08)' }, { opacity:1, transform:'none' }], { duration:600, easing:EASE, fill:'both' });
      const L = path.getTotalLength(); path.style.strokeDasharray = L;
      const t0 = performance.now(), dur = 1500;
      await new Promise(res => { (function tk(){ const k = clamp((performance.now() - t0) / dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; path.style.strokeDashoffset = L * (1 - e); const p = path.getPointAtLength(L * e); pen.setAttribute('transform', `translate(${p.x - 10},${p.y}) rotate(-18 10 0)`); if (k < 1 && path.isConnected) requestAnimationFrame(tk); else res(); })(); });
      pen.animate([{ opacity:1 }, { opacity:0 }], { duration:300, fill:'forwards' });
      anc.animate([{ opacity:0 }, { opacity:1 }], { duration:300, fill:'forwards' });
      v1.animate([{ clipPath:'inset(0 0 100% 0)' }, { clipPath:'inset(0 0 0% 0)' }], { duration:900, easing:'cubic-bezier(.65,0,.35,1)', fill:'backwards' });
      sw.animate([{ opacity:0, translate:'30px 0' }, { opacity:1, translate:'0 0' }], { duration:600, delay:400, easing:EASE, fill:'both' });
      await wait(900);
      anc.animate([{ opacity:1 }, { opacity:.35 }], { duration:600, fill:'forwards' });
    },
    leave(){ return fadeOut(root, 350); },
    tick(t, dt){
      const inside = P.in && P.x > R.x && P.x < R.x + R.w && P.y > R.y && P.y < R.y + R.h;
      const tx = inside ? P.x - R.x : lx, ty = inside ? P.y - R.y : ly;
      lx += (tx - lx) * Math.min(1, dt * 14); ly += (ty - ly) * Math.min(1, dt * 14);
      lr += ((inside ? Math.min(R.w * .2, 130) : 0) - lr) * Math.min(1, dt * 8);
      const mk = `radial-gradient(circle ${lr.toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px, transparent 96%, #000 100%)`;
      [v1, v2].forEach(c => { c.style.webkitMaskImage = mk; c.style.maskImage = mk; });
      lens.style.cssText = `left:${lx}px;top:${ly}px;width:${lr * 2}px;height:${lr * 2}px;opacity:${lr > 8 ? 1 : 0}`;
    },
    poke(){ recolor((pi + 1) % AI_PAL.length); },
  };
} };

/* ---------------- full-frame scenes (After Effects / Higgsfield / Blender) ---------------- */
const fullImg = (root, src, extra = '') => { const f = el('div', 'full', `<img src="${src}" alt="" draggable="false">${extra}`); root.appendChild(f); return f; };

SCENES.ae = { make(root){
  const w = W(), h = H();
  const fx = el('div', 'aeg', `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0">
    <path class="aeg__grid" d="${Array.from({ length:12 }, (_, i) => `M ${w * i / 11} 0 V ${h}`).join(' ')}"/>
    <path class="aeg__curve"/><path class="aeg__handle"/>${Array.from({ length:5 }, () => '<rect class="aeg__key" width="14" height="14"/>').join('')}<circle class="aeg__grab" r="7"/></svg>`);
  root.appendChild(fx);
  const f = fullImg(root, 'assets/gen/ae.webp'), img = $('img', f);
  const curve = $('.aeg__curve', fx), handle = $('.aeg__handle', fx), keys = $$('.aeg__key', fx), grabC = $('.aeg__grab', fx);
  const mid = { x:w * .5, y:h * .22 };
  const draw = () => {
    const p0 = [w * .02, h * .86], c1 = [w * .3, h * .86], c2 = [mid.x - w * .18, mid.y], c3 = [mid.x + w * .18, mid.y + h * .02], p3 = [w * .98, h * .3];
    curve.setAttribute('d', `M ${p0} C ${c1} ${c2} ${mid.x},${mid.y} S ${w * .72},${h * .62} ${p3}`);
    handle.setAttribute('d', `M ${p0} L ${c1} M ${c2} L ${c3}`);
    [p0, c1, c2, c3, p3].forEach((p, i) => { keys[i].setAttribute('x', p[0] - 7); keys[i].setAttribute('y', p[1] - 7); });
    grabC.setAttribute('cx', mid.x); grabC.setAttribute('cy', mid.y);
  };
  draw();
  const shapes = ['circle', 'square', 'tri'].map((k, i) => { const e = el('i', 'aes ' + k); root.appendChild(e); return { e, u:-i * .33, sp:.18 }; });
  f.style.pointerEvents = 'auto'; f.addEventListener('click', () => shapes.forEach(s => s.sp = 1));
  return {
    async enter(){
      const L = curve.getTotalLength(); curve.style.strokeDasharray = L;
      curve.animate([{ strokeDashoffset:L }, { strokeDashoffset:0 }], { duration:1300, easing:'cubic-bezier(.65,0,.35,1)', fill:'both' }).onfinish = () => { curve.style.strokeDasharray = 'none'; };
      await done(img.animate([{ opacity:0, transform:'translateX(-40vw) scale(.7) skewX(-14deg)', filter:'blur(8px)' }, { opacity:1, offset:.35 }, { opacity:1, transform:'none', filter:'blur(0)' }], { duration:1100, easing:BACK, fill:'both' }));
    },
    leave(){ return fadeOut(root, 350); },
    tick(t, dt){
      const tx = P.in ? clamp(P.x, w * .25, w * .8) : w * .5 + Math.sin(t) * w * .1, ty = P.in ? clamp(P.y, h * .12, h * .7) : h * .3;
      mid.x += (tx - mid.x) * .08; mid.y += (ty - mid.y) * .08; draw();
      const L = curve.getTotalLength();
      shapes.forEach((s, i) => { s.sp += (.18 - s.sp) * .02; s.u += s.sp * dt; if (s.u > 1) s.u -= 1; const p = curve.getPointAtLength(L * clamp(s.u, 0, 1)); s.e.style.transform = `translate(${p.x}px,${p.y}px) rotate(${t * 140 + i * 40}deg)`; });
    },
  };
} };

SCENES.hf = { make(root){
  root.insertAdjacentHTML('beforeend', `<div class="hfbg"></div><div class="lbx t"></div><div class="lbx b"></div>`);
  const f = fullImg(root, 'assets/gen/hf.webp', '<img class="act" src="assets/gen/hf-2.webp" alt="" draggable="false" style="opacity:0"><i class="beam"></i>');
  const bg = $('.hfbg', root), beam = $('.beam', f);
  const [a, b] = $$('img', f);
  root.insertAdjacentHTML('beforeend', `<div class="flash"></div><div class="hud"><span class="rec">● REC</span><span class="tc">00:00:00:00</span><span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br brr"></span></div>`);
  for (let i = 0; i < 36; i++) { const p = el('i', 'dust'); p.style.cssText = `left:${rnd(0, 100)}%;top:${rnd(20, 95)}%;width:${rnd(2, 5)}px;height:${rnd(2, 5)}px`; root.appendChild(p); p.animate([{ transform:'translate(0,0)', opacity:0 }, { opacity:rnd(.3, .9), offset:.2 }, { transform:`translate(${rnd(-300, -120)}px,${rnd(-80, 40)}px)`, opacity:0 }], { duration:rnd(2500, 6000), delay:rnd(0, 3000), iterations:Infinity }); }
  const flash = () => { $('.flash', root).animate([{ opacity:0 }, { opacity:.85, offset:.15 }, { opacity:0 }], { duration:480 }); root.animate([{ transform:'translate(0,0)' }, { transform:'translate(-12px,7px)' }, { transform:'translate(9px,-7px)' }, { transform:'translate(-5px,-3px)' }, { transform:'translate(0,0)' }], { duration:420 }); };
  let lock = false; const tc = $('.tc', root), t0 = performance.now();
  const action = () => { if (lock) return; lock = true; flash(); a.style.opacity = 0; b.style.opacity = 1; beam.animate([{ opacity:0, scale:'.2 1' }, { opacity:1, scale:'1 1', offset:.25 }, { opacity:.8, scale:'1 1.15', offset:.75 }, { opacity:0, scale:'1 .6' }], { duration:1500, easing:EASE }); setTimeout(() => { a.style.opacity = 1; b.style.opacity = 0; lock = false; }, 1600); };
  f.style.pointerEvents = 'auto'; f.style.cursor = 'pointer'; f.addEventListener('click', action);
  return {
    async enter(){ flash(); await done(a.animate([{ opacity:0, transform:'scale(1.3)', filter:'blur(16px) saturate(0)' }, { opacity:1, transform:'scale(1)', filter:'blur(0) saturate(1)' }], { duration:1100, easing:EASE, fill:'both' })); a.getAnimations().forEach(x => x.cancel()); a.style.opacity = 1; },
    leave(){ return fadeOut(root, 350); },
    tick(t){
      const j = Math.sin(t * 13) * .8 + Math.sin(t * 7.3) * .6, sx = P.in ? (P.x / W() - .5) : 0, sy = P.in ? (P.y / H() - .5) : 0;
      f.style.setProperty('--hx', `${(-sx * 26 + j).toFixed(1)}px`); f.style.setProperty('--hy', `${(-sy * 14 + Math.cos(t * 9) * .7).toFixed(1)}px`); bg.style.setProperty('--bx', `${(sx * 18).toFixed(1)}px`); bg.style.setProperty('--by', `${(sy * 10).toFixed(1)}px`);
      const fr = Math.floor((performance.now() - t0) / 1000 * 24), p2 = n => String(n).padStart(2, '0'); tc.textContent = `00:${p2(Math.floor(fr / 1440) % 60)}:${p2(Math.floor(fr / 24) % 60)}:${p2(fr % 24)}`;
    },
    poke: action,
  };
} };

SCENES.bl = { make(root){
  root.insertAdjacentHTML('beforeend', `<div class="wire"></div><div class="scan"></div><div class="rbadge">Cycles · rendering <b>0%</b></div>`);
  const f = fullImg(root, 'assets/gen/bl.webp'), img = $('img', f);
  f.style.containerType = 'inline-size';
  const cube = el('div', 'cube3d', `<div class="cube3d__in">${['translateZ(var(--h))', 'rotateY(180deg) translateZ(var(--h))', 'rotateY(-90deg) translateZ(var(--h))', 'rotateY(90deg) translateZ(var(--h))', 'rotateX(90deg) translateZ(var(--h))', 'rotateX(-90deg) translateZ(var(--h))'].map(tf => `<i style="transform:${tf}"></i>`).join('')}</div>`);
  cube.style.cssText = 'left:86%;top:51.5%;--s:14cqw;--h:7cqw'; f.appendChild(cube);
  const inner = $('.cube3d__in', cube); let ry = 30, rx = -20, spin = 0;
  cube.addEventListener('click', e => { e.stopPropagation(); spin += 360; cube.classList.toggle('wf'); });
  return {
    async enter(){
      $('.wire', root).animate([{ opacity:0, transform:'perspective(600px) rotateX(70deg) translateY(40%)' }, { opacity:1, transform:'perspective(600px) rotateX(62deg)' }], { duration:900, easing:EASE, fill:'both' });
      $('.scan', root).animate([{ top:'100%', opacity:1 }, { top:'8%', opacity:1 }, { top:'8%', opacity:0 }], { duration:1900, delay:300, easing:'cubic-bezier(.65,0,.35,1)', fill:'both' });
      img.animate([{ clipPath:'inset(100% 0 0 0)', filter:'grayscale(1) contrast(.75) brightness(1.5)' }, { clipPath:'inset(0 0 0 0)', filter:'grayscale(1) contrast(.75) brightness(1.5)', offset:.75 }, { clipPath:'inset(0 0 0 0)', filter:'none' }], { duration:2400, delay:300, easing:'cubic-bezier(.65,0,.35,1)', fill:'both' });
      const rp = $('.rbadge b', root), t0 = performance.now();
      (function tk(){ if (!rp.isConnected) return; const k = clamp((performance.now() - t0 - 300) / 2300, 0, 1); rp.textContent = Math.round(k * 100) + '%'; if (k < 1) requestAnimationFrame(tk); })();
      cube.animate([{ transform:'scale(0)', opacity:0 }, { transform:'scale(1)', opacity:1 }], { duration:700, delay:2400, easing:BACK, fill:'both' });
      await wait(900);
    },
    leave(){ return fadeOut(root, 350); },
    tick(t){ const sx = P.in ? P.x / W() - .5 : 0, sy = P.in ? P.y / H() - .5 : 0; ry += (sx * 70 + t * 22 + spin - ry) * .08; rx += (-18 - sy * 40 - rx) * .08; inner.style.transform = `translateY(${Math.sin(t * 2) * 6}px) rotateX(${rx}deg) rotateY(${ry}deg)`; },
  };
} };

/* ================= main loop ================= */
let heroVisible = true, last = performance.now();
new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; }, { threshold:0 }).observe(hero);
function loop(now){
  requestAnimationFrame(loop);
  const dt = Math.min(.033, (now - last) / 1000); last = now;
  if (!heroVisible) return;
  const t = now / 1000;
  if (now - P.t > 80) { P.vx *= .8; P.vy *= .8; }
  physics(dt, t);
  if (cur && cur.tick) cur.tick(t, dt);
}
let rsT;
addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { sizeLogos(); sizePaint(); if (cur && cur.lay) cur.lay(); }, 120); });

(async function boot(){
  sizeLogos(); sizePaint(); seedLogos();
  bodies.forEach((b, i) => b.e.firstElementChild.animate([{ transform:'scale(0) rotate(-90deg)', opacity:0 }, { transform:'none', opacity:1 }], { duration:800, delay:700 + i * 90, easing:BACK, fill:'backwards' }));
  requestAnimationFrame(loop);
  await go('home');
  ['ps', 'hang'].forEach(n => preloadWho(n)); aiLoad();
})();
/* The work archive lives in js/work.js. */
})();
