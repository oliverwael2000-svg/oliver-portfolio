/* client logos: two slow rows moving in opposite directions. [file, name, width, height, optical tweak] */
(() => {
  const C = [
    ['hayah-karima', 'Hayah Karima Foundation', 158, 260], ['bausch-lomb', 'Bausch + Lomb', 760, 60, .8], ['casta', 'Casta', 421, 260],
    ['magic-color', 'Magic Color', 760, 233], ['safe', 'Safe Investments', 171, 260], ['kandeel', 'Kandeel Industry and Trade', 760, 207, 1.1],
    ['savi', 'Savi', 356, 260], ['imaxem', 'iMaxem', 760, 139, .85],
    ['sofico', 'Sofico Cosmetics', 417, 260, 1.15], ['lunen', 'Lunen', 760, 201, .9], ['flieger', 'Flieger', 266, 260], ['dr-raw', 'Dr. Raw', 624, 260],
    ['bonawell', 'Bonawell', 396, 260], ['shnll', 'Shnll Media', 645, 260], ['ahmed-hisham', 'Ahmed Hisham', 261, 260], [null, 'Mohamed Taher'],
  ];
  const li = ([f, n, w, h, k = 1]) => {
    if (!f) return `<li class="cl-i"><span class="cl-w">Mohamed <em>Taher</em></span></li>`;
    const s = Math.min(118, 130 / Math.sqrt(w / h)) * k;   // similar visual area for wide and tall marks
    return `<li class="cl-i"><img src="assets/clients/${f}.webp" alt="${n}" width="${w}" height="${h}" style="--s:${s.toFixed(1)}" decoding="async"></li>`;
  };
  const row = (a, rev) => {
    const set = a.map(li).join('');
    return `<div class="cl-row${rev ? ' is-rev' : ''}"><ul>${set}</ul><ul aria-hidden="true">${set}</ul><ul aria-hidden="true">${set}</ul></div>`;
  };
  const box = document.getElementById('clRows');
  box.innerHTML = row(C.slice(0, 8)) + row(C.slice(8), true);
  new IntersectionObserver(([e]) => box.closest('.cl').classList.toggle('in', e.isIntersecting)).observe(box);
})();
