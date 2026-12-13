/* ================= SHOWCASE =================
   The work, from assets/showcase.js (window.SHOW, built by tools/curate.py):
   01 Social media designs — one board per brand: a staggered opening composition, full-width banners,
      then a masonry of the rest (best first, colour families kept together), "View all" for the remainder.
   02 Motion graphics · 03 Video editing · 04 AI reels — brand rows of reels/films that preview on hover.
   Boards render lazily as they approach the viewport. One lightbox for everything (←/→, Esc, swipe). */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const S = window.SHOW; if (!S) return;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const fmt = n => n.toLocaleString('en-US');
const touch = matchMedia('(hover:none)').matches;
const mmss = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';
const CH = [
  { id:'social', n:'01', t:'Social media', it:'designs', sub:'Campaigns, key visuals and feeds for every brand I work with — finished posts first, colour stories kept together.', kind:'img', data:S.social },
  { id:'motion', n:'02', t:'Motion', it:'graphics', sub:'Logo stings, explainers, product animation and kinetic type.', kind:'vid', data:S.motion },
  { id:'video', n:'03', t:'Video', it:'editing', sub:'Reels, ads and long-form edits — pacing, sound and story.', kind:'vid', data:S.video },
  { id:'ai', n:'04', t:'AI', it:'reels', sub:'Generative films and AI-made campaigns, from prompt to final cut.', kind:'vid', data:S.ai, extra:S.aiv },
];
const tot = k => k.reduce((a, b) => a + b.n, 0);
$('#sxStats').innerHTML = [[tot(S.social) + tot(S.aiv), 'Designs'], [tot(S.motion) + tot(S.video) + tot(S.ai), 'Videos'],
  [new Set([...S.social, ...S.video, ...S.motion, ...S.ai].map(b => b.name)).size, 'Brands'], [7, 'Years']]
  .map(([n, l]) => `<div><dt>${fmt(n)}</dt><dd>${l}</dd></div>`).join('');
$('#sxNav').innerHTML = CH.map(c => `<a href="#ch-${c.id}" data-c="${c.id}"><b>${c.n}</b>${c.t} ${c.it}<sup>${fmt(tot(c.data) + (c.extra ? tot(c.extra) : 0))}</sup></a>`).join('');

/* ---------- lightbox ---------- */
const lb = $('#sxLb'), stage = $('#sxLbS'); let L = null, li = 0;
function open(list, i, title){ L = { list, title }; li = i; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.documentElement.classList.add('sx-lock'); show(); }
function close(){ lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); stage.innerHTML = ''; document.documentElement.classList.remove('sx-lock'); }
function show(){
  const it = L.list[li], vid = it.length > 5;
  stage.innerHTML = vid ? `<video src="${it[1]}" poster="${it[0]}" controls autoplay playsinline></video>` : `<img src="${it[1]}" alt="">`;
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
    // images: opening composition (5 strongest non-banners), banners full width, then masonry
    const idxs = items.map((_, i) => i), isBan = i => ar(items[i]) >= 2;
    const hero = idxs.slice(0, b.op || 0), bans = idxs.filter(i => i >= (b.op || 0) && isBan(i)).slice(0, 2);
    const used = new Set([...hero, ...bans]), rest = idxs.filter(i => !used.has(i));
    const order = [...hero, ...bans, ...rest]; el._order = order;
    if (hero.length) {
      const h = document.createElement('div'); h.className = 'sx-comp n' + hero.length;
      const arrange = hero.length >= 3 ? [hero[3], hero[1], hero[0], hero[2], hero[4]].filter(i => i != null) : hero;   // strongest in the centre
      h.innerHTML = arrange.map(i => fig(items[i], i, i === hero[0] ? 'is-key' : '')).join(''); body.appendChild(h);
    }
    if (bans.length) body.insertAdjacentHTML('beforeend', `<div class="sx-bans">${bans.map(i => fig(items[i], i, 'is-ban')).join('')}</div>`);
    if (rest.length) {
      // justified rows, read left→right: the colour order (beige → blue → red …) becomes calm horizontal bands
      const g = document.createElement('div'); g.className = 'sx-jr'; body.appendChild(g);
      let n = 0; const step = 18;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sx-more';
      const lay = () => {
        const W = g.clientWidth, gap = innerWidth < 760 ? 8 : 14, H = innerWidth < 760 ? 150 : Math.max(220, Math.min(320, W / 4.4));
        let row = [], sum = 0;
        const flush = last => { const h = last ? Math.min(H, (W - gap * (row.length - 1)) / sum) : (W - gap * (row.length - 1)) / sum;
          row.forEach(f => { f.style.width = (ar(items[+f.dataset.i]) * h) + 'px'; f.style.height = h + 'px'; }); row = []; sum = 0; };
        [...g.children].forEach(f => { const a = ar(items[+f.dataset.i]);
          if (a >= 2) { if (row.length) flush(true); row = [f]; sum = a; flush(false); return; }
          row.push(f); sum += a; if (sum * H + gap * (row.length - 1) >= W) flush(false); });
        if (row.length) flush(true);
      };
      const more = (k = step) => { g.insertAdjacentHTML('beforeend', rest.slice(n, n + k).map(i => fig(items[i], i)).join('')); n = Math.min(rest.length, n + k);
        btn.hidden = n >= rest.length; btn.innerHTML = `View all ${fmt(b.n)} <span>· ${fmt(rest.length - n)} more</span>`; lay(); };
      btn.onclick = () => more(60); more(Math.min(step, rest.length)); body.appendChild(btn);
      addEventListener('resize', lay);
    }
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
  const wrap = sec.querySelector('.sx-bds'); let shown = 0; const PAGE = c.kind === 'img' ? 10 : 8;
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
