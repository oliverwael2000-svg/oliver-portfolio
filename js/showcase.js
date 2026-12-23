/* ================= SHOWCASE =================
   The work, from assets/showcase.js (window.SHOW, built by tools/curate.py):
   01 Branding — a grid of brand logos (window.BRAND, tools/branding.py); a logo opens that brand's whole identity
      presentation in a full-screen viewer.
   02 Social media designs — one board per brand: sets of look-alike designs (one campaign / layout / palette) each in
      its own block, biggest sets first, then the brand's single pieces; "View all" for the remainder.
   03 Motion graphics · 04 Video editing · 05 AI reels — brand rows of reels/films that preview on hover.
   Boards render lazily as they approach the viewport. One lightbox for everything (←/→, Esc, swipe). */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const S = window.SHOW; if (!S) return; const BR = window.BRAND || [];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const fmt = n => n.toLocaleString('en-US');
const touch = matchMedia('(hover:none)').matches;
const mmss = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
const CH = [
  { id:'branding', n:'01', t:'Brand', it:'identities', sub:'Identity systems from name to launch — logo, palette, type, packaging and the world around them. Open a brand to see its full identity.', kind:'brand', data:BR },
  { id:'video', n:'02', t:'Video', it:'editing', sub:'Reels, ads and long-form edits — pacing, sound and story.', kind:'vid', data:S.video },
  { id:'motion', n:'03', t:'Motion', it:'graphics', sub:'Logo stings, explainers, product animation and kinetic type.', kind:'vid', data:S.motion },
  { id:'ai', n:'04', t:'AI', it:'reels', sub:'Generative films and AI-made campaigns, from prompt to final cut.', kind:'vid', data:S.ai, extra:S.aiv },
  { id:'social', n:'05', t:'Social media', it:'designs', sub:'Campaigns, key visuals and feeds for every brand I work with — each campaign kept together as one set.', kind:'img', data:S.social },
];
const tot = k => k.reduce((a, b) => a + b.n, 0);
$('#sxStats').innerHTML = [[tot(S.social) + tot(S.aiv), 'Designs'], [tot(S.motion) + tot(S.video) + tot(S.ai), 'Videos'],
  [new Set([...S.social, ...S.video, ...S.motion, ...S.ai].map(b => b.name)).size, 'Brands'], [7, 'Years']]
  .map(([n, l]) => `<div><dt>${fmt(n)}</dt><dd>${l}</dd></div>`).join('');
$('#sxNav').innerHTML = CH.map(c => `<a href="#ch-${c.id}" data-c="${c.id}"><b>${c.n}</b>${c.t} ${c.it}<sup>${fmt(c.kind === 'brand' ? c.data.length : tot(c.data) + (c.extra ? tot(c.extra) : 0))}</sup></a>`).join('');

/* ---------- lightbox ---------- */
const lb = $('#sxLb'), stage = $('#sxLbS'); let L = null, li = 0;
/* long films are HLS playlists (small segments); Safari plays them natively, others load hls.js once */
let hls = null, hlsLib = null;
function play(v, src){
  if (hls) { hls.destroy(); hls = null; }
  if (!src.endsWith('.m3u8') || v.canPlayType('application/vnd.apple.mpegurl')) { v.src = src; return; }
  hlsLib = hlsLib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/hls.light.min.js'; s.onload = () => ok(window.Hls); s.onerror = no; document.head.appendChild(s); });
  hlsLib.then(H => { if (!v.isConnected) return; if (!H.isSupported()) { v.src = src; return; } hls = new H({ maxBufferLength:20, maxMaxBufferLength:40, backBufferLength:15 }); hls.loadSource(src); hls.attachMedia(v); });
}
/* every film has a light 720p copy under vid/l/ (tools/light.py; longer than 2 min = HLS). Phones start on it;
   bigger screens start on the full film and drop to the light one, at the same second, if the connection cannot keep up */
const lightOf = it => it[1].replace(/([^/]+?)(\.mp4|\/index\.m3u8)$/, (_, id) => `l/${id}${it[5] > 120 ? '/index.m3u8' : '.mp4'}`);
/* pictures still on their way would share the connection with the film: they wait until it closes */
let held = [];
const hold = () => document.querySelectorAll('#sxChapters img').forEach(i => { if (!i.complete && i.getAttribute('src')) { held.push([i, i.getAttribute('src')]); i.removeAttribute('src'); } });
const release = () => { held.forEach(([i, u]) => { i.src = u; }); held = []; };
let slow = Math.min(screen.width, screen.height) < 700;
function film(v, it){
  hold();
  let lite = S.lite && slow, stall = 0, t = 0;
  const go = () => { v.isConnected && v.play().catch(() => {}); };
  const load = () => { play(v, lite ? lightOf(it) : it[1]); if (t > .3) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once:true }); };
  const drop = () => { if (!v.isConnected || lite || !S.lite || v.readyState > 2) return; t = v.currentTime; lite = slow = true; load(); };
  v.addEventListener('loadeddata', go);   // autoplay alone waits until the whole film could play through
  v.addEventListener('waiting', () => { clearTimeout(stall); stall = setTimeout(drop, 1500); });
  v.addEventListener('playing', () => clearTimeout(stall));
  v.addEventListener('error', () => { if (lite) { lite = false; load(); } });
  stall = setTimeout(drop, 3500); load();
}
function open(list, i, title){ L = { list, title }; li = i; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('sx-lock'); show(); }
function close(){ release(); if (hls) { hls.destroy(); hls = null; } lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); stage.innerHTML = ''; document.documentElement.classList.remove('sx-lock'); }
function show(){
  const it = L.list[li], vid = it.length > 5;
  stage.innerHTML = vid ? `<video poster="${it[6] || it[0]}" controls autoplay playsinline></video>` : `<img src="${it[1]}" alt="">`;
  if (vid) film(stage.firstChild, it);
  $('#sxLbT').textContent = L.title; $('#sxLbN').textContent = `${li + 1} / ${L.list.length}`;
}
const step = d => { li = (li + d + L.list.length) % L.list.length; show(); };
$('#sxLbX').onclick = close; $('#sxLbP').onclick = () => step(-1); $('#sxLbNx').onclick = () => step(1);
lb.addEventListener('click', e => { if (e.target === lb || e.target === stage) close(); });
addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
let tx = null; stage.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive:true });
stage.addEventListener('touchend', e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); tx = null; });

/* ---------- pieces ---------- */
const ar = it => it[2] / it[3];
const fig = (it, i, cls = '') => `<figure class="sx-p ${cls}" data-i="${i}" style="--ar:${ar(it).toFixed(3)}"><img src="${it[0]}" alt="" loading="lazy" decoding="async"></figure>`;
const vcard = (it, i) => `<figure class="sx-v ${ar(it) < 1 ? 'is-v' : 'is-h'}" data-i="${i}" style="--ar:${ar(it).toFixed(3)}">
  <img src="${it[0]}" alt="" loading="lazy" decoding="async">${it[5] ? `<span class="sx-v__d">${mmss(it[5])}</span>` : ''}<span class="sx-v__pl" aria-hidden="true"></span></figure>`;

/* justified rows: pieces keep their shape, every row fills the width, and a run is split into evenly
   filled rows (no lone piece left at the end); a row that would grow too tall is centred instead. scale > 1 = bigger */
function justify(g, scale = 1){
  const lay = () => {
    const W = g.clientWidth - 1; if (W < 1) return;   // 1px slack so rounding never wraps a row
    const gap = parseFloat(getComputedStyle(g).columnGap) || 14, H = (innerWidth < 760 ? 210 : Math.max(280, Math.min(440, W / 3.3))) * scale;
    const fs = [...g.children]; fs.forEach(f => f._a = f._a || +f.style.getPropertyValue('--ar'));
    const size = (row) => { const sum = row.reduce((a, f) => a + f._a, 0), h = Math.min(H * 1.3, (W - gap * (row.length - 1)) / sum);
      row.forEach(f => { f.style.width = (f._a * h).toFixed(2) + 'px'; f.style.height = h.toFixed(2) + 'px'; }); };
    const run = r => {
      if (!r.length) return;
      const sum = r.reduce((a, f) => a + f._a, 0), n = Math.max(1, Math.min(r.length, Math.round((sum * H + gap * (r.length - 1)) / W)));
      const target = sum / n; let row = [], acc = 0, k = 1;
      r.forEach((f, i) => { row.push(f); acc += f._a;
        const left = r.length - i - 1, rowsLeft = n - k;
        if (rowsLeft > 0 && (acc >= target * k - f._a / 2 || left === rowsLeft) && left >= rowsLeft) { size(row); row = []; k++; } });
      if (row.length) size(row);
    };
    let cur = []; fs.forEach(f => { if (f._a >= 2) { run(cur); cur = []; size([f]); } else cur.push(f); }); run(cur);
  };
  lay(); new ResizeObserver(() => lay()).observe(g);
}

/* branding: cover + highlights on the board, the whole presentation in a scrolling case viewer */
const cv = document.createElement('div'); cv.className = 'sx-case'; cv.setAttribute('aria-hidden', 'true');
cv.innerHTML = '<div class="sx-case__bar"><span></span><button type="button" aria-label="Close">✕</button></div><div class="sx-case__in"></div>';
document.body.appendChild(cv);
const caseClose = () => { cv.classList.remove('open'); cv.setAttribute('aria-hidden', 'true'); document.documentElement.classList.remove('sx-lock'); };
cv.querySelector('button').onclick = caseClose;
addEventListener('keydown', e => { if (e.key === 'Escape' && cv.classList.contains('open')) caseClose(); });
function caseOpen(b){
  cv.querySelector('.sx-case__bar span').innerHTML = `<b>${esc(b.name)}</b> ${esc(b.sub)}`;
  cv.querySelector('.sx-case__in').innerHTML = b.parts.map(p => (p.title ? `<h4 class="sx-case__t">${esc(p.title)}</h4>` : '') +
    p.case.map(c => `<img src="${c[0]}" width="${c[1]}" height="${c[2]}" alt="" loading="lazy" decoding="async" class="${p.deck ? 'is-slide' : ''}">`).join('')).join('');
  cv.scrollTop = 0; cv.classList.add('open'); cv.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('sx-lock');
}
/* the Branding chapter: one grid of logo tiles */
function logoGrid(list){
  const el = document.createElement('div'); el.className = 'sx-logos';
  el.innerHTML = list.map((b, i) => `<button type="button" class="sx-logo" data-b="${i}" aria-label="Open the ${esc(b.name)} identity">
    <span class="sx-logo__img"><img src="${b.tile[0]}" width="${b.tile[1]}" height="${b.tile[2]}" alt="${esc(b.name)} logo" loading="lazy" decoding="async"></span>
    <span class="sx-logo__txt"><b>${esc(b.name)}</b><small>${esc(b.sub)}</small><i>View identity →</i></span></button>`).join('');
  el.addEventListener('click', e => { const t = e.target.closest('[data-b]'); if (t) caseOpen(list[+t.dataset.b]); });
  el._fill = () => {};
  return el;
}

function board(b, idx, kind){
  const el = document.createElement('article'); el.className = 'sx-bd ' + (kind === 'vid' ? 'sx-bd--v' : 'sx-bd--i');
  el.style.setProperty('--t', b.tint);
  const head = `<header class="sx-bd__h"><span class="sx-bd__n">${String(idx + 1).padStart(2, '0')}</span>
    <div><h3>${esc(b.name)}</h3>${b.agency ? `<span>via ${esc(b.agency)}</span>` : ''}</div>
    <em>${fmt(b.n)} ${kind === 'vid' ? (b.n === 1 ? 'film' : 'films') : (b.n === 1 ? 'piece' : 'pieces')}</em></header>`;
  el.innerHTML = head + '<div class="sx-bd__b"></div>';
  el._fill = () => {
    const body = el.querySelector('.sx-bd__b'), items = b.items;
    if (kind === 'vid') {
      let n = 0; const row = document.createElement('div'); row.className = 'sx-row'; body.appendChild(row);
      const more = () => { row.insertAdjacentHTML('beforeend', items.slice(n, n + 12).map((it, k) => vcard(it, n + k)).join('')); n = Math.min(items.length, n + 12); btn.hidden = n >= items.length; };
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sx-more'; btn.textContent = `Load more films`; btn.onclick = more;
      body.appendChild(btn); more(); return;
    }
    // images: each set of look-alikes in its own block (biggest first), then the single pieces
    const sets = b.sets || [], blocks = []; let k = 0;
    sets.forEach(n => { blocks.push({ set:true, idx:items.slice(k, k + n).map((_, j) => k + j) }); k += n; });
    if (k < items.length) blocks.push({ set:false, idx:items.slice(k).map((_, j) => k + j) });
    el._order = blocks.flatMap(x => x.idx);
    const FIRST = 30; let shown = 0, bi = 0;
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sx-more';
    const add = (blk, idx) => {
      const g = document.createElement('div'); g.className = blk.set ? 'sx-set' : 'sx-jr sx-singles';
      if (blk.set) g.innerHTML = `<div class="sx-jr">${idx.map(i => fig(items[i], i)).join('')}</div>`;
      else g.innerHTML = idx.map(i => fig(items[i], i)).join('');
      body.insertBefore(g, btn); justify(blk.set ? g.firstChild : g, blk.set ? 1 : .86); shown += idx.length;
    };
    const more = all => {
      while (bi < blocks.length && (all || shown < FIRST)) {
        const blk = blocks[bi];
        if (!blk.set && !all) { const take = blk.idx.slice(0, Math.max(6, FIRST - shown)); add(blk, take); blk.idx = blk.idx.slice(take.length); if (!blk.idx.length) bi++; break; }
        add(blk, blk.idx); bi++;
      }
      const left = blocks.slice(bi).reduce((a, x) => a + x.idx.length, 0);
      btn.hidden = !left; btn.innerHTML = `View all ${fmt(b.n)} <span>· ${fmt(left)} more</span>`;
    };
    body.appendChild(btn); btn.onclick = () => more(true); more(false);
  };
  el.addEventListener('click', e => {
    const f = e.target.closest('[data-i]'); if (!f) return;
    const order = el._order || b.items.map((_, i) => i);
    open(order.map(i => b.items[i]), order.indexOf(+f.dataset.i), b.name);
  });
  if (!touch && kind === 'vid') {
    el.addEventListener('pointerover', e => {
      const f = e.target.closest('.sx-v'); if (!f || f._v) return; const it = b.items[+f.dataset.i]; if (!it[4]) return;
      const v = document.createElement('video'); v.src = it[4]; v.muted = true; v.loop = true; v.playsInline = true; v.className = 'sx-v__pv';
      f.appendChild(v); f._v = v; v.play().catch(() => {}); requestAnimationFrame(() => f.classList.add('pv'));
      f.addEventListener('pointerleave', () => { f.classList.remove('pv'); v.pause(); v.remove(); f._v = null; }, { once:true });
    });
  }
  return el;
}

/* ---------- chapters ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); e.target._fill(); e.target.classList.add('in'); }), { rootMargin:'800px 0px' });
const root = $('#sxChapters');
CH.forEach(c => {
  const sec = document.createElement('section'); sec.className = 'sx-ch'; sec.id = 'ch-' + c.id;
  sec.innerHTML = `<header class="sx-ch__h"><span class="sx-ch__n">${c.n}</span><h2>${c.t} <em>${c.it}</em></h2><p>${c.sub}</p></header><div class="sx-bds"></div>`;
  root.appendChild(sec);
  const wrap = sec.querySelector('.sx-bds');
  if (c.kind === 'brand') { wrap.appendChild(logoGrid(c.data)); return; }
  let shown = 0; const PAGE = c.kind === 'img' ? 10 : 8;
  const all = c.data.concat(c.extra ? c.extra.map(b => Object.assign({}, b, { _img:true })) : []);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sx-more sx-more--ch';
  const more = () => {
    all.slice(shown, shown + PAGE).forEach((b, k) => { const el = board(b, shown + k, b._img ? 'img' : c.kind); wrap.appendChild(el); io.observe(el); });
    shown = Math.min(all.length, shown + PAGE); btn.hidden = shown >= all.length;
    btn.innerHTML = `More brands <span>· ${all.length - shown} left</span>`;
  };
  btn.onclick = more; more(); sec.appendChild(btn);
});
/* chapter nav highlight */
const navs = [...document.querySelectorAll('#sxNav a')];
const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) navs.forEach(a => a.classList.toggle('on', a.dataset.c === e.target.id.slice(3))); }), { rootMargin:'-45% 0px -50% 0px' });
document.querySelectorAll('.sx-ch').forEach(s => cio.observe(s));
})();
/* Chapter links: boards above the target fill in (and grow) while we travel, so settle on the target again. */
document.getElementById('sxNav').addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return; e.preventDefault();
  const t = document.querySelector(a.getAttribute('href')); if (!t) return;
  const go = b => t.scrollIntoView({ behavior:b, block:'start' });
  go('smooth'); [700, 1300, 2000].forEach(ms => setTimeout(() => { if (Math.abs(t.getBoundingClientRect().top - 60) > 40) go('instant'); }, ms));
  history.replaceState(null, '', a.getAttribute('href'));
});
