/* Reunion 2027: Fotos. Geladen im Browser der Besucher von Wikipedia (Seitenbild) und Wikimedia Commons (Suche).
   Regeln: erst ein neutraler Schimmer, dann das Foto. Die gezeichnete Ersatzgrafik erscheint nur, wenn kein Foto kommt.
   Jedes Bild wird genau einmal geladen und nie neu aufgebaut. */
(function () {
  'use strict';
  const WIKI = 'https://de.wikipedia.org/w/api.php', COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const API_TIMEOUT = 8000, IMG_TIMEOUT = 20000;
  const wikiSets = new Map();   // Breite -> Promise<fn(titel) -> url>
  const commons = new Map();    // Suchbegriff -> Promise<[url, quelle] | null>
  let fallbackFor = () => '';

  const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
  const getJSON = url => timeout(fetch(url, { credentials: 'omit' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), API_TIMEOUT);

  function wikiSet(width, titles) {
    const done = j => { const red = {}; [...((j.query || {}).normalized || []), ...((j.query || {}).redirects || [])].forEach(x => red[x.from] = x.to); const th = {}; Object.values((j.query || {}).pages || {}).forEach(p => { if (p.thumbnail) th[p.title] = p.thumbnail.source; }); return t => { let x = t, i = 0; while (red[x] && i++ < 4) x = red[x]; return th[x]; }; };
    const stub = window.PHOTO_STUB;
    if (stub) return Promise.resolve(done(typeof stub === 'function' ? stub(titles, width) : stub.wiki(titles, width)));
    return getJSON(WIKI + '?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=' + width + '&pilimit=50&titles=' + encodeURIComponent(titles.join('|'))).then(done);
  }
  function commonsOne(q) {
    if (commons.has(q)) return commons.get(q);
    const stub = window.PHOTO_STUB; let p;
    if (stub) p = Promise.resolve(stub.commons ? stub.commons(q) : null);
    else p = getJSON(COMMONS + '?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=1&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url&iiurlwidth=500').then(j => { const pg = j.query && Object.values(j.query.pages || {})[0], ii = pg && pg.imageinfo && pg.imageinfo[0]; return ii && ii.thumburl ? [ii.thumburl, ii.descriptionurl] : null; });
    commons.set(q, p); return p;
  }

  function fail(el) {
    if (el.classList.contains('ok') || el.classList.contains('fail')) return;
    const f = fallbackFor(el) || {}; const fb = document.createElement('div'); fb.className = 'fb' + (f.cls ? ' ' + f.cls : ''); fb.innerHTML = f.html || '';
    el.appendChild(fb); void fb.offsetWidth; el.classList.add('fail', 'done');
  }
  function show(el, url, href, label) {
    const im = new Image(); im.alt = ''; im.decoding = 'async'; im.referrerPolicy = 'no-referrer'; im.draggable = false;
    const t = setTimeout(() => { im.onload = im.onerror = null; im.src = ''; fail(el); }, IMG_TIMEOUT);
    im.onload = () => { clearTimeout(t); el.appendChild(im); if (label) { const a = document.createElement('a'); a.className = 'cred'; a.target = '_blank'; a.rel = 'noopener'; a.href = href; a.textContent = label; el.appendChild(a); } void im.offsetWidth; el.classList.add('ok', 'done'); };
    im.onerror = () => { clearTimeout(t); fail(el); };
    im.src = url;
  }
  function load(el) {
    if (el.dataset.state) return; el.dataset.state = 'loading';
    if (el.dataset.u !== undefined) {
      if (el.dataset.u) show(el, el.dataset.u, el.dataset.h || el.dataset.u, el.dataset.c || ''); else fail(el);
    } else if (el.dataset.w) {
      const titles = el.dataset.w.split('|'), set = wikiSets.get(+el.dataset.size);
      (set || Promise.reject()).then(find => { for (const t of titles) { const u = find(t); if (u) return show(el, u, 'https://de.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')), 'Foto: Wikipedia'); } fail(el); }).catch(() => fail(el));
    } else if (el.dataset.q) {
      commonsOne(el.dataset.q).then(r => r ? show(el, r[0], r[1], 'Foto: Wikimedia Commons') : fail(el)).catch(() => fail(el));
    } else fail(el);
  }

  /* sets: [{width, titles}], fallback: fn(el) -> {cls, html} der Ersatzgrafik */
  function init(sets, fallback) {
    fallbackFor = fallback;
    for (const s of sets) { const p = wikiSet(s.width, s.titles); p.catch(() => { }); wikiSets.set(s.width, p); }
    const els = document.querySelectorAll('.ph[data-w],.ph[data-q],.ph[data-u]');
    if (!('IntersectionObserver' in window)) { els.forEach(load); return; }
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }, { rootMargin: '700px 300px' });
    els.forEach(el => io.observe(el));
  }
  window.R27Photos = { init, load };
})();
