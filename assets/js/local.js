/* Reunion 2027: Ortskarten auf Basis von OpenStreetMap.
   Hintergrund: Bildschirmfoto von openstreetmap.org (Zoom 15, 125 %), leicht eingefärbt. Kartendaten © OpenStreetMap-Mitwirkende, ODbL.
   Lage der Punkte: Web-Mercator, geeicht am Bahnhof (OSM-Knoten) und geprüft am Ortsschild-Knoten (Abweichung unter 3 Pixel).
   crop: Ausschnitt im Bildschirmfoto [x, y, Breite, Höhe], a: Eichpunkt [Breite, Länge, x, y] im Bildschirmfoto, mw: Mindestbreite auf dem Handy in px.
   Unterkünfte mit Adresse: Koordinaten von Booking.com. Lokale und Airbnb-Wohnungen: aus der Adresse geschätzt. */
(function () {
  'use strict';
  const D = window.R27DATA, G = D.G;
  const KIND = { bf: ['train', 'Bahnhof'], mk: ['pin', 'Mitte'], see: ['sight', 'Sehenswert'], stay: ['bed', 'Unterkunft'], eat: ['beer', 'Lokal'] };
  const TRAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M9 20l-1.500-3M15 20l1.500-3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
  const L = {
    eis: { img: 'karte-eis', crop: [340, 95, 1121, 700], a: [50.9769, 10.33199, 1172, 162], mw: 660, m: [50.9743, 10.3196], mk: ['Markt', 'Markt Eisenach', 'b'], bf: [50.9769, 10.33199, 'Bahnhof', 'Eisenach Hauptbahnhof', 'l'],
      pos: { eat: { 'Brunnenkeller': [50.9741, 10.3207], 'Turmschänke': [50.9766, 10.3259], 'Lutherstuben': [50.9751, 10.3165], 'Bistro Klappertopf': [50.9755, 10.3236] },
        stay: { 'Haus Lana': [50.9727, 10.3212], 'Altes Bachhaus': [50.97135, 10.32253], 'Nikolaitor-Apartment': [50.976096, 10.327685], 'Hotel am Markt': [50.973597, 10.319163], 'Hotel Glockenhof': [50.971762, 10.325051] } } },
    wei: { img: 'karte-wei', crop: [740, 105, 760, 943], a: [50.9881762, 11.3116432, 638, 300], mw: 520, m: [50.9792, 11.3298], ra: -1, mk: ['Markt', 'Markt Weimar', 'r'], bf: [50.99144, 11.32629, 'Bahnhof', 'Bahnhof Weimar', 'r'],
      pos: { eat: { 'Köstritzer Schwarzbierhaus': [50.9797, 11.3276], 'Gasthausbrauerei Felsenkeller': [50.9722, 11.3210], 'Zum Weißen Schwan': [50.9776, 11.3288], 'Residenz-Café': [50.9798, 11.3312], 'Kasseturm': [50.9813, 11.3268] },
        stay: { 'Altstadt Suite': [50.9794, 11.3287], 'Schlafen in Weimar': [50.980843, 11.329527], 'Wohnung am Theaterplatz': [50.9800, 11.3255], 'Hotel Erbenhof': [50.978252, 11.328106], 'Pension Hinz & Kunz': [50.985871, 11.322919] } } },
    nau: { img: 'karte-nau', crop: [470, 40, 930, 750], a: [51.1629266, 11.7966387, 548.4, 92.5], mw: 600, m: [51.1525, 11.8099], mk: ['Markt', 'Markt Naumburg (Saale)', 'b'], bf: [51.1629266, 11.7966387, 'Hauptbahnhof', 'Naumburg (Saale) Hbf', 'r'],
      pos: { eat: { 'Ratskeller Naumburg': [51.1527, 11.8093], 'Gasthof Zufriedenheit': [51.1538, 11.8083], 'Alter Krug': [51.1533, 11.8048] },
        stay: { 'Ferienhaus Altstadt': [51.15073, 11.80710], 'Ferienwohnung an der alten Tankstelle': [51.149765, 11.803412], 'Haus Winter': [51.156704, 11.809591], 'Pension Onkel Ernst': [51.153581, 11.812112], 'Hotel Zur Alten Schmiede': [51.153955, 11.807348] } } }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = v => v.toFixed(1), geos = {}, reg = {}, phs = new Map(), K = 29127; let last = null;
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
  // Einheit = ein Pixel im Bildschirmfoto. mpp: Meter pro Pixel.
  function geo(id) {
    if (geos[id]) return geos[id]; const c = L[id], [cx, cy, cw, ch] = c.crop, [alat, alon, ax, ay] = c.a;
    return geos[id] = { W: cw, H: ch, mpp: 111320 * Math.cos(alat * Math.PI / 180) / K, X: lon => ax + K * (lon - alon) - cx, Y: lat => ay - K * (merc(lat) - merc(alat)) - cy };
  }
  function html(p) {
    const c = L[p.id]; if (!c) return '';
    const { W, H, mpp, X, Y } = geo(p.id), mx = X(c.m[1]), my = Y(c.m[0]), bx = X(c.bf[1]), by = Y(c.bf[0]), bar = 500 / mpp;
    c.min = Math.round(Math.hypot(bx - mx, by - my) * mpp * 1.25 / 80);
    const halo = 'stroke="#fffdf7" stroke-width="5" stroke-linejoin="round" paint-order="stroke"';
    const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><image href="assets/img/${c.img}.webp" width="${W}" height="${H}"/>`
      + [400, 800, 1200].map((r, i) => { const R = r / mpp, sd = c.ra || 1, lx = mx + sd * (R * .72 + 4), ly = my + R * .72 + 16; return `<circle cx="${f(mx)}" cy="${f(my)}" r="${f(R)}" fill="none" stroke="#0f6b74" stroke-opacity=".5" stroke-width="2.4" stroke-dasharray="6 9"/>` + (lx < W - 60 && lx > 60 && ly < H - 40 ? `<text x="${f(lx)}" y="${f(ly)}" font-size="19" font-weight="600" fill="#0f6b74" ${halo}${sd < 0 ? ' text-anchor="end"' : ''}>${(i + 1) * 5} Min</text>` : ''); }).join('')
      + `<path d="M${f(bx)} ${f(by)}L${f(mx)} ${f(my)}" fill="none" stroke="#0f6b74" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>`
      + `</svg>`;
    // Maßstab, Quellenangabe und Vergrößern liegen über dem Ausschnitt und wandern beim Schieben nicht mit
    return `<div class="lmap-w"><div class="lmap-o"><div class="lmap-s"><div class="lmap" data-lm="${p.id}" style="--mw:${c.mw}px;--nw:${W}px">${svg}<div class="lp-layer"></div><div class="lp-card" hidden></div></div></div>`
      + `<div class="lmap-bar" data-bar="${f(bar)}"><i></i>500 m</div><a class="lmap-c" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`
      + `<div class="lmap-zc" role="group" aria-label="Kartengröße"><button type="button" class="lmap-z" data-z="1" aria-label="Karte vergrößern">+</button><button type="button" class="lmap-z" data-z="0" aria-label="Karte verkleinern" disabled>−</button></div></div></div>`;
  }
  /* Nummer für eine Karte im Reiter. Gibt [Nummer, Art] zurück, wenn der Punkt auf der Ortskarte liegt. */
  function num(p, k, name, i, q, see, sub) {
    const c = L[p.id]; if (!c) return null; const pos = k === 'see' ? (see && see[3] ? [see[3], see[4]] : null) : (c.pos[k] || {})[name]; if (!pos) return null;
    const g = geo(p.id), x = g.X(pos[1]) / g.W, y = g.Y(pos[0]) / g.H; if (x < .03 || x > .97 || y < .03 || y > .97) return null;
    const list = ((reg[p.id] = reg[p.id] || {})[k] = reg[p.id][k] || []), n = list.length + 1; list.push({ name, lat: pos[0], lon: pos[1], n, q: q || name + ' ' + p.n, w: see ? see[2] : '', cls: sub === 'hotel' ? 'hotel' : k }); return [n, sub === 'hotel' ? 'hotel' : k];
  }
  /* Punkte passend zum offenen Reiter: dessen Art groß und nummeriert, der Rest klein.
     Die Schilder von Bahnhof und Markt suchen sich die Seite, auf der sie keinen Punkt verdecken. */
  function sync(id, tab) {
    const c = L[id], el = document.querySelector(`[data-lm="${id}"]`); if (!c || !el) return; const p = D.P.find(x => x.id === id), g = geo(id), on = { see: 'see', eat: 'eat', stay: 'stay' }[tab] || '';
    last = [id, tab];
    const w = el.clientWidth || 330, hh = w * g.H / g.W, px = lon => g.X(lon) / g.W * w, py = lat => g.Y(lat) / g.H * hh, R = reg[id] || {};
    const obst = [], rects = [];
    for (const k of ['eat', 'see', 'stay']) for (const it of R[k] || []) if (!on || k === on) obst.push([px(it.lon), py(it.lat), on ? 12 : 7]);
    const side = (x, y, lw, lh, half, pref) => {
      let best = pref, bs = 1e9, br = null;
      for (const s of [pref, 'r', 'l', 'b', 't']) {
        const bx = s === 'r' ? x + half + 4 : s === 'l' ? x - half - 4 - lw : x - lw / 2, by = s === 'b' ? y + half + 3 : s === 't' ? y - half - 3 - lh : y - lh / 2;
        let sc = s === pref ? 0 : .5; if (bx < 3 || bx + lw > w - 3 || by < 3 || by + lh > hh - 3) sc += 60;
        for (const o of obst) { const ox = Math.min(o[0] + o[2], bx + lw) - Math.max(o[0] - o[2], bx), oy = Math.min(o[1] + o[2], by + lh) - Math.max(o[1] - o[2], by); if (ox > 0 && oy > 0) sc += 2 + Math.min(ox, oy); }
        for (const r of rects) if (r[0] + r[2] > bx && r[0] < bx + lw && r[1] + r[3] > by && r[1] < by + lh) sc += 25;
        if (sc < bs) { bs = sc; best = s; br = [bx, by, lw, lh]; }
      }
      rects.push(br); return best;
    };
    const mk = (k, name, lat, lon, cls, inner, q, w2, lab, kc) => `<button type="button" class="lp k-${kc || k} ${cls}" style="left:${(g.X(lon) / g.W * 100).toFixed(2)}%;top:${(g.Y(lat) / g.H * 100).toFixed(2)}%" data-k="${k}" data-n="${esc(name)}" data-g="${esc(G(q))}"${w2 ? ` data-w="${esc(w2)}"` : ` data-q="${esc(name + ' ' + p.n)}"`} aria-label="${esc(name)}"><i>${inner}</i>${lab || ''}</button>`;
    let h = '';
    for (const k of ['eat', 'see', 'stay']) if (k !== on) for (const it of R[k] || []) h += mk(k, it.name, it.lat, it.lon, on ? 'faint' : 'dot', '', it.q, it.w, '', it.cls);
    const bf = c.bfAt || c.bf, sub = c.bfAt ? c.bfAt[2] : c.min + ' Min zum ' + c.mk[0], bw = Math.max(c.bf[2].length * 7, sub.length * 5.6) + 18;
    obst.push([px(c.m[1]), py(c.m[0]), 9]);
    const sb = side(px(bf[1]), py(bf[0]), bw, 36, 12, c.bf[4]); obst.pop(); obst.push([px(bf[1]), py(bf[0]), 13]);
    const sm = side(px(c.m[1]), py(c.m[0]), c.mk[0].length * 7 + 18, 22, 8, c.mk[2]);
    h += mk('mk', c.mk[0], c.m[0], c.m[1], '', '', c.mk[1], '', `<span class="lp-l s-${sm}">${esc(c.mk[0])}</span>`)
      + mk('bf', c.bf[2], bf[0], bf[1], '', TRAIN, c.bf[3], '', `<span class="lp-l lp-2 s-${sb}">${esc(c.bf[2])}<small>${esc(sub)}</small></span>`);
    if (on) for (const it of R[on] || []) h += mk(on, it.name, it.lat, it.lon, 'big', it.n, it.q, it.w, '', it.cls);
    el.querySelector('.lp-layer').innerHTML = h; el.querySelector('.lp-card').hidden = true;
    const sc = el.parentElement, o = sc.parentElement, bi = o.querySelector('.lmap-bar i'); if (bi) bi.style.width = (+o.querySelector('.lmap-bar').dataset.bar * w / g.W).toFixed(1) + 'px';
    if (sc.scrollWidth > sc.clientWidth + 2 && sc.dataset.c !== id) { sc.dataset.c = id; sc.scrollLeft = Math.max(0, (px(c.m[1]) + px(c.bf[1])) / 2 - sc.clientWidth / 2); }
  }
  function show(a) {
    const box = a.closest('.lmap'), card = box.querySelector('.lp-card'), key = box.dataset.lm + a.dataset.n;
    if (!card.hidden && card.dataset.i === key) { card.hidden = true; a.classList.remove('on'); return; }
    box.querySelectorAll('.lp.on').forEach(x => x.classList.remove('on')); a.classList.add('on');
    const k = a.dataset.k; let ph = phs.get(key);
    if (!ph) { ph = document.createElement('div'); ph.className = 'ph'; const lp = (D.LOCAL_PH || {})[a.dataset.n], sp = k === 'stay' ? ((D.STAY_PH || {})[a.dataset.n] || ['', '']) : null; if (lp) { ph.dataset.u = lp; ph.dataset.c = ''; } else if (sp) { ph.dataset.u = sp[0]; ph.dataset.c = sp[1]; } else if (a.dataset.w) { ph.dataset.w = a.dataset.w; ph.dataset.size = '500'; } else ph.dataset.q = a.dataset.q; ph.dataset.fb = 'cover:' + KIND[k][0]; phs.set(key, ph); }
    const t = document.createElement('div'); t.className = 'lp-t'; t.innerHTML = `<small>${KIND[k][1]}</small><b>${esc(a.dataset.n)}</b><a class="lnk" href="${esc(a.dataset.g)}" target="_blank" rel="noopener">In Google Maps öffnen</a>`;
    card.innerHTML = ''; card.appendChild(ph); card.appendChild(t); card.dataset.i = key; card.hidden = false; window.R27Photos.load(ph);
    const r = box.getBoundingClientRect(), pr = a.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    const sc = box.parentElement, vl = sc.scrollLeft, vr = vl + sc.clientWidth; const x = Math.max(vl + 6, Math.min(vr - cw - 6, pr.left - r.left + pr.width / 2 - cw / 2)); let y = pr.bottom - r.top + 8; if (y + ch > r.height - 4) y = Math.max(4, pr.top - r.top - ch - 8);
    card.style.left = x + 'px'; card.style.top = y + 'px';
  }
  function bind() {
    let t = 0, lw = innerWidth; addEventListener('resize', () => { if (innerWidth === lw) return; lw = innerWidth; clearTimeout(t); t = setTimeout(() => { if (last) sync(last[0], last[1]); }, 200); });
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('.lp'); if (a) { show(a); return; }
      const z = e.target.closest && e.target.closest('.lmap-z');
      if (z) { const o = z.closest('.lmap-o'), on = z.dataset.z === '1'; o.classList.toggle('zoom', on); o.querySelectorAll('.lmap-z').forEach(b => { b.disabled = (b.dataset.z === '1') === on; }); o.querySelector('.lmap-s').dataset.c = ''; if (last) sync(last[0], last[1]); return; }
      if (!(e.target.closest && e.target.closest('.lp-card'))) document.querySelectorAll('.lp-card').forEach(c => { c.hidden = true; });
    });
  }
  window.R27Local = { html, num, sync, bind };
})();
