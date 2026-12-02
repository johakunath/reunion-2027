/* Reunion 2027: Aufbau der Seite aus den Daten in data.js */
(function () {
  'use strict';
  const D = window.R27DATA, GEO = window.R27GEO, M = window.R27Map;
  const { I, ext, esc } = window.R27IC;
  const { PEOPLE, CITY, P, DATES, G } = D;
  const $ = id => document.getElementById(id);
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmtH = M.fmtH, tclass = M.tclass;
  const NUM = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- Rechnen */
  const me = () => PEOPLE.find(p => p[0] === S.who);
  const counted = PEOPLE.filter(x => x[1] !== 'X' && x[0] !== 'Georg');
  const avg = p => Math.round(counted.reduce((a, x) => a + p.t[x[1]], 0) / counted.length * 4) / 4;
  const avgC = p => Math.round(counted.reduce((a, x) => a + p.c[x[1]], 0) / counted.length * 4) / 4;
  const avgKm = p => Math.round(counted.reduce((a, x) => a + p.km[x[1]], 0) / counted.length / 5) * 5;
  const isCar = () => S.mode === 'car';
  function myTrip(p) { const m = me(); if (!m) return null; return m[1] === 'X' ? { t: p.fx[1], from: p.fx[0] } : { t: p.t[m[1]], from: CITY[m[1]][0] }; }
  const longest = p => { const mx = Math.max(...counted.map(x => p.t[x[1]])); return { t: mx, from: [...new Set(counted.filter(x => p.t[x[1]] === mx).map(x => CITY[x[1]][0]))] }; };
  const hotelText = p => p.hn[0] === p.hn[1] ? `ab ${p.hn[0]} €` : `${p.hn[0]} bis ${p.hn[1]} €`;
  const T_MAX = Math.max(...P.flatMap(p => [...Object.values(p.t), ...Object.values(p.c), p.fx[1]]), 1);
  const KIND = { beer: 'Bier', wine: 'Wein', food: 'Küche', bar: 'Bar', cafe: 'Café', home: 'Haus', hotel: 'Hotel' };
  // Bier zuerst. Nur in der Weinstadt Naumburg führt der Wein.
  // Suchbegriff für Google Maps und Foto: Name plus Ort, außer der Ort steckt schon im Namen
  // Eigenes Foto, falls vorhanden, sonst sucht photos.js eins bei Wikipedia oder Wikimedia
  const localPh = (name, kind) => { const u = (D.LOCAL_PH || {})[name]; return u ? `<div class="ph" data-u="${esc(u)}" data-c="" data-h="" data-fb="cover:${kind}"></div>` : ''; };
  const eq = (e, p) => e[1].includes(p.n) ? e[1] : e[1] + ' ' + p.n;
  const eatOrder = p => { const o = p.id === 'nau' ? ['wine', 'beer', 'food', 'bar', 'cafe'] : ['beer', 'food', 'bar', 'wine', 'cafe']; return p.eat.slice().sort((a, b) => o.indexOf(a[0]) - o.indexOf(b[0])); };
  const WALK = (from, to) => 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(from) + '&destination=' + encodeURIComponent(to) + '&travelmode=walking';
  const TABS = [['over', 'pin', 'Überblick'], ['see', 'sight', 'Sehen'], ['eat', 'beer', 'Essen'], ['stay', 'bed', 'Schlafen']];

  let S = { who: '', place: null, ort: P[0].id, tab: 'over', mode: 'rail' };
  try { const s = JSON.parse(sessionStorage.getItem('reu27v6') || '{}'); if (PEOPLE.some(p => p[0] === s.who)) S.who = s.who; if (P.some(p => p.id === s.ort)) S.ort = s.ort; if (TABS.some(t => t[0] === s.tab)) S.tab = s.tab; if (s.mode === 'car') S.mode = 'car'; } catch (e) { }
  const save = () => { try { sessionStorage.setItem('reu27v6', JSON.stringify({ who: S.who, ort: S.ort, tab: S.tab, mode: S.mode })); } catch (e) { } };

  /* ---------- Bühne */
  let map;
  function buildStage() {
    $('heroSub').textContent = `${cap(NUM[P.length] || P.length)} Orte, ${NUM[DATES.length] || DATES.length} Wochenenden. Schau dich um, vergleiche und stimm unten ab.`;
    $('who').innerHTML = `<button type="button" class="chip" data-who="" aria-pressed="true">Alle</button>` + PEOPLE.map(([n]) => `<button type="button" class="chip" data-who="${n}" aria-pressed="false">${n}</button>`).join('');
    $('places').innerHTML = `<button type="button" class="chip" data-place="" aria-pressed="true">Alle</button>` + P.map(p => `<button type="button" class="chip" data-place="${p.id}" aria-pressed="false">${p.n}</button>`).join('');
    $('mzOut').innerHTML = I('minus'); $('mzIn').innerHTML = I('plus'); $('mReset').innerHTML = I('reset'); $('mMove').innerHTML = I('move') + '<span>Karte bewegen</span>';
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches; if (!coarse) $('map').classList.add('can-hover');
    map = M.create($('map'), { mode: S.mode, onPlace: id => setPlace(S.place === id ? null : id) });
    $('mMode').innerHTML = `<button type="button" class="mbtn" data-mode="rail">${I('train')}<span>Bahn</span></button><button type="button" class="mbtn" data-mode="car">${I('car')}<span>Auto</span></button>`;
    $('mMode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== S.mode) { S.mode = b.dataset.mode; save(); sync(); } });
    $('mMove').addEventListener('click', () => { const on = $('mMove').getAttribute('aria-pressed') !== 'true'; $('mMove').setAttribute('aria-pressed', on); $('mMove').lastChild.textContent = on ? 'Fertig' : 'Karte bewegen'; map.setActive(on); });
    $('mzIn').addEventListener('click', () => map.zoom(0.8)); $('mzOut').addEventListener('click', () => map.zoom(1.25)); $('mReset').addEventListener('click', () => map.reset());
    $('who').addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b) setWho(S.who === b.dataset.who ? '' : b.dataset.who); });
    $('places').addEventListener('click', e => { const b = e.target.closest('[data-place]'); if (b) setPlace(b.dataset.place || null); });
  }
  function setWho(n) { S.who = n; save(); sync(); }
  function setPlace(id) { S.place = id; if (id) { S.ort = id; save(); } sync(); }
  function board() {
    const el = $('board'), p = P.find(x => x.id === S.place), m = me(), car = isCar();
    const bar = (t, i) => `<div class="tbar"><u class="t-${tclass(t)}" style="--w:${Math.max(6, t / T_MAX * 100).toFixed(0)}%;animation-delay:${i * 45}ms"></u></div>`;
    const v = (t, km) => `<div class="v">${fmtH(t)}${km != null ? `<small>${km} km</small>` : ''}</div>`;
    if (p) {
      const rows = Object.entries(CITY).map(([k, c]) => ({ k, city: c[0], t: car ? p.c[k] : p.t[k], km: car ? p.km[k] : null, names: PEOPLE.filter(x => x[1] === k).map(x => x[0]).concat(car ? [] : PEOPLE.filter(x => x[1] === 'X' && p.fx[0] === c[0]).map(x => x[0])) })).sort((a, b) => a.t - b.t);
      const mine = m ? (m[1] === 'X' ? (car ? null : (Object.entries(CITY).find(([, c]) => c[0] === p.fx[0]) || [])[0]) : m[1]) : null;
      el.innerHTML = `<h3>Nach ${p.n}</h3><p class="board-sub">${car ? 'Mit dem Auto' : 'Mit der Bahn'} aus allen Heimatstädten</p><div class="rows">${rows.map((r, i) => `<div class="trow${r.k === mine ? ' me' : ''}"><div><b>${r.city}</b><span class="who">${r.names.join(', ')}</span></div>${bar(r.t, i)}${v(r.t, r.km)}</div>`).join('')}</div><div class="board-foot"><span>Im Schnitt ca. ${fmtH(car ? avgC(p) : avg(p))}${car ? `, ${avgKm(p)} km` : ''}</span></div><p class="board-note">${car ? `Felix kommt ohne Auto, mit der Bahn ab ${p.fx[0]}.` : `Felix: Bahn ab ${p.fx[0]}. Seine Anreise bis dorthin kommt dazu.`}</p>`;
    } else if (m) {
      const felix = m[1] === 'X', drive = car && !felix;
      el.innerHTML = `<h3>${felix ? 'Deine Bahnfahrt, ' + m[0] : (drive ? 'Deine Autofahrt ab ' : 'Deine Bahnfahrt ab ') + CITY[m[1]][0]}</h3><p class="board-sub">${felix ? 'Bahn ab Ankunft in Deutschland. Deine Anreise bis dorthin kommt dazu.' + (car ? ' Auto ist für dich nicht berechnet.' : '') : 'Ort antippen zeigt alle anderen'}</p><div class="rows">${P.map((p, i) => { const tr = myTrip(p), t = drive ? p.c[m[1]] : tr.t; return `<div class="trow"><div><b>${p.n}</b>${felix ? `<span class="who">ab ${tr.from}</span>` : ''}</div>${bar(t, i)}${v(t, drive ? p.km[m[1]] : null)}</div>`; }).join('')}</div>`;
    } else {
      el.innerHTML = `<div class="board-empty">${I(car ? 'car' : 'train')}<p>Tipp deinen Namen oder einen Ort an. Dann erscheinen hier die Fahrzeiten.</p></div>`;
    }
  }
  function sync() {
    document.querySelectorAll('[data-who]').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === S.who));
    document.querySelectorAll('[data-place]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.place || null) === S.place));
    map.setState({ who: S.who, place: S.place, mode: S.mode });
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === S.mode));
    $('legendT').textContent = isCar() ? 'Anreise mit dem Auto' : 'Anreise mit der Bahn';
    $('stageNote').textContent = isCar() ? 'Auto = Fahrzeit von Stadtmitte zu Stadtmitte, ohne Stau und Pausen. Quelle: OpenStreetMap-Routing (OSRM), abgefragt am 30.11.2026. Google Maps rechnet oft etwas kürzer.' : 'Bahn = schnellste Verbindung von Hauptbahnhof zu Bahnhof plus pauschal 30 Minuten für die Wege zum und vom Bahnhof. Quelle: bahn.de, geprüft am 26.11.2026. Eisenach und Bochum sind geschätzt.';
    $('legend').classList.toggle('show', !!(S.who || S.place)); $('legend').setAttribute('aria-hidden', !(S.who || S.place));
    board();
    // Orte und Vergleich: nur Texte tauschen, nie neu aufbauen
    for (const p of P) {
      const tr = myTrip(p), t = tr ? tr.t : avg(p), dot = `<i class="sw t-${tclass(t)}"></i>`;
      document.querySelectorAll(`[data-trip="${p.id}"]`).forEach(el => { el.querySelector('b').innerHTML = `${dot}ca. ${fmtH(t)}`; el.querySelector('span').textContent = tr ? 'Bahn, du ab ' + tr.from + (me()[1] === 'X' ? ', plus Anreise' : '') : 'Bahn, im Schnitt aller'; });
      const mk = me() && me()[1] !== 'X' ? me()[1] : null, ct = mk ? p.c[mk] : avgC(p), ckm = mk ? p.km[mk] : avgKm(p);
      document.querySelectorAll(`[data-car="${p.id}"]`).forEach(el => { el.querySelector('b').innerHTML = `<i class="sw t-${tclass(ct)}"></i>ca. ${fmtH(ct)}`; el.querySelector('span').textContent = `Auto, ${ckm} km, ` + (mk ? 'du ab ' + CITY[mk][0] : 'im Schnitt aller'); });
      document.querySelectorAll(`[data-trip-s="${p.id}"]`).forEach(el => { el.innerHTML = `${dot}${fmtH(t)}`; });
    }
    cmpTrip(); syncOrt();
  }

  /* ---------- Orte: ein Ort sichtbar, Umschalter daneben, Reiter darunter */
  const scene = id => `<svg class="scene" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${typeof SCENES !== 'undefined' && SCENES[id] ? SCENES[id]() : ''}</svg>`;
  function locator(p) {
    const sx = lon => ((lon - 5.7) * 0.63).toFixed(3), sy = lat => (55.2 - lat).toFixed(3);
    return `<div class="loc" aria-hidden="true"><svg viewBox="0 0 6 8.2"><use href="#de-land" class="l-land"/><circle class="l-ring" cx="${sx(p.lon)}" cy="${sy(p.lat)}" r=".42"/><circle class="l-dot" cx="${sx(p.lon)}" cy="${sy(p.lat)}" r=".2"/></svg></div>`;
  }
  function card({ media, kind, klabel, title, text, price, link, sleep, num }) {
    return `<article class="card${media ? '' : ' nomedia'}">${media || ''}<div class="card-b">${kind ? `<p class="card-k kk-${kind}">${I(kind)}${klabel || KIND[kind]}</p>` : ''}<h4>${num ? `<span class="cnum k-${num[1]}">${num[0]}</span>` : ''}${title}</h4><p>${text}</p>${sleep ? `<p class="sleep"><b>Schlafen:</b> ${sleep}</p>` : ''}${price ? `<p class="price">${price}</p>` : ''}<div class="links">${link}</div></div></article>`;
  }
  // Foto der Unterkunft aus dem Portal. Ohne Foto die gezeichnete Ersatzgrafik, damit alle Karten gleich aussehen.
  const stayPh = s => { const f = (D.STAY_PH || {})[s[1]] || ['', '']; return `<div class="ph" data-u="${esc(f[0])}" data-c="${esc(f[1])}" data-h="${esc(s[4] || f[0])}" data-fb="cover:${s[0]}"></div>`; };
  /* Haus und Hotel: das Prinzip, steht im Reiter Schlafen über der Auswahl */
  const wkTile = (icon, h, sub, items) => `<div class="wk-tile">${I(icon, 'ic-l')}<h3>${h}</h3><p>${sub}</p><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
  const WK = `<div class="wk-duo">`
    + wkTile('home', 'Haus oder Wohnung', 'Unser Treffpunkt. Wer mag, schläft dort.', ['Platz, damit abends alle zusammensitzen', 'Ein Abend dort: grillen (falls möglich) oder bestellen, niemand muss kochen', 'Frühstück machen wir selbst. Johannes oder jemand anderes mit Auto kauft ein', 'Jeder hat ein eigenes Zimmer', 'Lohnt sich, wenn mindestens 4 dort schlafen', 'Johannes bucht es'])
    + wkTile('hotel', 'Das Hotel', 'Für alle, die ein eigenes Bad und ihre Ruhe wollen.', ['Eigenes Zimmer, Frühstück im Hotel möglich', 'Ziel: höchstens 15 Minuten zu Fuß entfernt', 'Jeder bucht sein Zimmer selbst'])
    + `</div>`;
  function ort(p) {
    const eat = eatOrder(p), c = [];
    c.push(`<article class="ort" data-ortp="${p.id}" hidden>`);
    c.push(`<div class="chap-open"><div class="ph hero-ph" data-fx data-w="${esc(p.w)}" data-size="1280" data-fb="scene:${p.id}"></div>${locator(p)}</div>`);
    c.push(`<header class="chap-head"><h3 class="ort-n">${p.n}</h3><p class="lead">${p.lead}</p>
      <div class="facts"><div class="fact" data-trip="${p.id}">${I('train')}<b class="num"></b><span></span></div><div class="fact" data-car="${p.id}">${I('car')}<b class="num"></b><span></span></div><div class="fact">${I('hotel')}<b class="num">${hotelText(p)}</b><span>Hotel, 1 Person pro Nacht</span></div></div></header>`);
    c.push(window.R27Local.html(p));
    c.push(`<div class="tabs" role="tablist" aria-label="${p.n}">${TABS.map(t => `<button type="button" class="tab" role="tab" data-tab="${t[0]}" aria-selected="false">${I(t[1])}<span>${t[2]}</span></button>`).join('')}</div>`);
    c.push(`<div class="panel" data-panel="over" role="tabpanel"><div class="two"><div><h4 class="p-h">Das Wochenende in ${p.n}</h4><ol class="days">${['Fr', 'Sa', 'So'].map((d, i) => `<li><i>${d}</i><ul>${p.days[i].map(x => `<li>${x}</li>`).join('')}</ul></li>`).join('')}</ol></div>
      <div class="pc"><div><h4 class="p-h">Pro</h4><ul>${p.pro.map(x => `<li>${I('ok')}<span>${x}</span></li>`).join('')}</ul></div><div><h4 class="p-h">Kontra</h4><ul>${p.con.map(x => `<li>${I('no')}<span>${x}</span></li>`).join('')}</ul></div></div></div></div>`);
    c.push(`<div class="panel" data-panel="see" role="tabpanel" hidden><div class="cards" style="--n:${p.see.length}">${p.see.map((s, i) => card({ num: window.R27Local.num(p, 'see', s[0], i, '', s), media: localPh(s[0], 'sight') || `<div class="ph" data-w="${esc(s[2])}" data-size="500" data-fb="cover:sight"></div>`, title: s[0], text: s[1], link: ext(G(s[0] + ' ' + p.n), 'Google Maps') })).join('')}</div>
      <h4 class="p-h acts-h">Was wir machen könnten</h4><ul class="acts">${p.act.map(a => `<li>${I(a[0])}<div><b>${a[1]}</b><span>${a[2]}</span></div></li>`).join('')}</ul></div>`);
    c.push(`<div class="panel" data-panel="eat" role="tabpanel" hidden><div class="cards" style="--n:${eat.length}">${eat.map((e, i) => card({ num: window.R27Local.num(p, 'eat', e[1], i), media: localPh(e[1], e[0]) || `<div class="ph" data-q="${esc(eq(e, p))}" data-fb="cover:${e[0]}"></div>`, kind: e[0], title: e[1], text: e[2], link: ext(G(eq(e, p)), 'Google Maps') })).join('')}</div></div>`);
    c.push(`<div class="panel" data-panel="stay" role="tabpanel" hidden><p class="wk-note">Vorläufige Auswahl. Gebucht wird, wenn Ort und Termin feststehen.</p><div class="cards" style="--n:${p.stay.length}">${p.stay.map((s, i) => card({ num: window.R27Local.num(p, 'stay', s[1], i, s[6], null, s[0]), media: stayPh(s), kind: s[0], klabel: (D.FLAT || {})[s[1]], title: s[1], text: s[2], price: s[3], sleep: s[5], link: (s[4] ? ext(s[4], 'Fotos und Preise') : '') + (s[6] || s[0] === 'hotel' ? ext(G(s[6] || s[1] + ' ' + p.n), 'Google Maps') + ext(WALK(p.hbf, s[6] || s[1] + ' ' + p.n), 'Fußweg ab Bahnhof') : '') })).join('')}</div></div>`);
    c.push(`</article>`);
    return c.join('');
  }
  function buildOrte() {
    const ring = r => { let d = ''; for (let i = 0; i < r.length; i += 2) d += (i ? 'L' : 'M') + ((r[i] / GEO.q - 5.7) * 0.63).toFixed(2) + ',' + (55.2 - r[i + 1] / GEO.q).toFixed(2); return d + 'Z'; };
    const sym = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><path id="de-land" d="${GEO.outline.map(ring).join('')}"/></defs></svg>`;
    $('orteH').textContent = `Die ${NUM[P.length] || P.length} Orte`;
    $('wk').innerHTML = WK;
    $('ortePick').innerHTML = P.map(p => `<button type="button" class="pick" data-ort="${p.id}" aria-pressed="false"><b>${p.n}</b><span class="pick-x">${p.tag}</span></button>`).join('');
    $('orteBody').innerHTML = sym + P.map(ort).join('');
    // Sobald die Ortswahl oben klebt, zeigt sie nur noch die Namen
    const pick = $('ortePick'), sent = document.createElement('div'); pick.parentNode.insertBefore(sent, pick);
    new IntersectionObserver(es => { const e = es[0]; pick.classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < 80); }, { rootMargin: '-64px 0px 0px 0px' }).observe(sent);
  }
  function syncOrt() {
    document.querySelectorAll('[data-ort]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ort === S.ort));
    document.querySelectorAll('[data-ortp]').forEach(a => { a.hidden = a.dataset.ortp !== S.ort; });
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
    document.querySelectorAll('[data-panel]').forEach(a => { a.hidden = a.dataset.panel !== S.tab; });
    window.R27Local.sync(S.ort, S.tab);
  }
  // Beim Umschalten bleibt die Seite genau dort stehen, wo man gerade liest
  function setOrt(id) { if (!P.some(p => p.id === id)) return; S.ort = id; save(); syncOrt(); }
  function setTab(t) { S.tab = t; save(); syncOrt(); }

  /* ---------- Vergleich: eine Tabelle, Zeilen abwechselnd hinterlegt */
  function buildCompare() {
    const el = $('cmp'); el.style.setProperty('--n', P.length);
    const hmin = Math.min(...P.map(p => p.hn[0])), lg = P.map(longest), lmin = Math.min(...lg.map(x => x.t)), per4 = p => p.hp[0] ? Math.round(p.hp[0] / 4 / 5) * 5 : null, pmin = Math.min(...P.map(p => per4(p) || 1e9));
    let z = 0;
    const row = (icon, label, sub, cells, attr) => { const k = (z++ % 2) ? ' z' : ''; return `<div class="cl${k}">${I(icon, 'ic-s')}<div><b>${label}</b><span${attr || ''}>${sub}</span></div></div>` + cells.map(c => `<div class="cc${k}"${c.a || ''}>${c.h || ''}</div>`).join(''); };
    const val = (v, small, best) => ({ h: `<b class="cv${best ? ' best' : ''}">${v}</b>${small ? `<small>${small}</small>` : ''}` });
    const txt = t => ({ h: `<p>${t}</p>` });
    // Die zwei wichtigsten Pro und Kontra: jeweils die ersten beiden der Liste im Überblick
    const two = (list, ic) => ({ h: `<ul class="cpl">${list.slice(0, 2).map(x => `<li>${I(ic)}<span>${x}</span></li>`).join('')}</ul>` });
    $('cmpSub').textContent = 'Hinterlegt ist jeweils der beste Wert der Zeile.';
    el.innerHTML = `<div class="ch0"></div>` + P.map(p => `<div class="ch"><button type="button" data-ort-jump="${p.id}">${p.n}</button></div>`).join('')
      + row('ok', 'Pro', 'die zwei wichtigsten', P.map(p => two(p.pro, 'ok')))
      + row('no', 'Kontra', 'die zwei wichtigsten', P.map(p => two(p.con, 'no')))
      + row('train', 'Anreise Bahn', '', P.map(p => ({ a: ` data-ct="${p.id}"` })), ' id="cmpTripSub"')
      + row('pin', 'Längste Anreise Bahn', 'wer es am weitesten hat', P.map((p, i) => val(fmtH(lg[i].t), 'ab ' + lg[i].from.join(' und '), lg[i].t === lmin)))
      + row('bed', 'Hotel pro Person', 'Zimmer für 1 Person, pro Nacht', P.map(p => val(hotelText(p), '', p.hn[0] === hmin)))
      + row('home', 'Unterkunft', 'Haus oder Wohnung, pro Person bei 4, pro Nacht', P.map(p => p.hp[0] ? ({ h: val('ab ' + per4(p) + '\u00a0€', `${p.hp[2] || 'Haus'} ab ${p.hp[0]}\u00a0€, ${p.hp[1]}\u00a0Schlafzimmer`, per4(p) === pmin).h + (p.av ? `<small class="cav">${p.av}</small>` : '') }) : txt('Preis noch offen')))
      + row('moon', 'Was los ist', 'Stadt und Abende', P.map(p => val('Abends ' + p.eve[0], p.city, false)))
      + row('food', 'Kulinarik', 'Essen und Trinken', P.map(p => txt(p.kul)))
      + row('leaf', 'Natur', 'vor der Tür', P.map(p => txt(p.nat)));
  }
  function cmpTrip() {
    const m = me(), sub = $('cmpTripSub'); if (!sub) return;
    const v = P.map(p => { const tr = myTrip(p); return tr ? tr.t : avg(p); }), mn = Math.min(...v), allSame = v.every(x => x === mn);
    sub.textContent = m ? (m[1] === 'X' ? 'ab Ankunft in Deutschland, Anreise kommt dazu' : 'für dich ab ' + CITY[m[1]][0]) : 'im Schnitt aller';
    P.forEach((p, i) => { const el = document.querySelector(`[data-ct="${p.id}"]`); if (el) el.innerHTML = `<b class="cv${v[i] === mn && !allSame ? ' best' : ''}"><i class="sw t-${tclass(v[i])}"></i>${fmtH(v[i])}</b><span class="mbar"><u class="t-${tclass(v[i])}" style="--w:${Math.max(6, v[i] / T_MAX * 100).toFixed(0)}%"></u></span>`; });
  }

  function buildFine() {
    $('fine').innerHTML = [
      '<b>Abstimmung:</b> Pro Name gibt es eine Zeile in einer Google-Tabelle bei Johannes. Eine neue Auswahl überschreibt die alte. Stimmen und Kommentare sieht jeder, der den Link hat.',
      '<b>Preise:</b> Momentaufnahmen von Booking und Airbnb, je nach Wochenende oft anders. Gebucht wird erst, wenn Ort und Termin feststehen.',
      '<b>Fotos:</b> Unterkünfte von Booking.com, Airbnb und Trip.com, verlinkt zum Inserat. Orte und Lokale von Wikipedia und Wikimedia Commons, Urheber und Lizenz hinter dem Link am Foto, einige von Johannes.',
      '<b>Karten:</b> Deutschland nach Natural Earth. Ortskarten: Kartendaten © OpenStreetMap-Mitwirkende (ODbL).'
    ].map(t => `<li>${t}</li>`).join('');
  }

  /* ---------- Linienband und Scroll-Effekte */
  function buildNav() {
    const secs = [...document.querySelectorAll('[data-nav]')];
    // Knöpfe statt Links: manche Vorschauen fangen Link-Klicks ab
    $('lb').innerHTML = secs.map(s => `<button type="button" class="st" data-jump="#${s.id}">${s.dataset.nav}</button>`).join('');
    const links = [...$('lb').children], bar = $('lb'); let cur = -1;
    const update = () => {
      const y = innerHeight * 0.38; let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= y) i = k; });
      if (i === cur) return; cur = i; links.forEach((a, k) => { a.classList.toggle('on', k === i); a.classList.toggle('past', k < i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      const a = links[i], to = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2; // nur waagerecht, nie die Seite verschieben
      if (bar.scrollTo) bar.scrollTo({ left: to, behavior: reduced() ? 'auto' : 'smooth' }); else bar.scrollLeft = to;
    };
    return update;
  }
  function scrollFx(navUpdate) {
    const fx = [...document.querySelectorAll('[data-fx]')].map(el => ({ el, loc: el.parentNode.querySelector('.loc'), on: false }));
    const io = new IntersectionObserver(es => { for (const e of es) { const f = fx.find(x => x.el === e.target); if (f) f.on = e.isIntersecting; } run(); }, { rootMargin: '120px' });
    fx.forEach(f => io.observe(f.el));
    let tick = false;
    const run = () => {
      tick = false; navUpdate(); if (reduced()) return; const vh = innerHeight;
      for (const f of fx) {
        if (!f.on) continue; const r = f.el.getBoundingClientRect(); if (!r.height) continue; const p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        f.el.style.setProperty('--py', ((0.5 - p) * 13).toFixed(2) + '%');
        if (f.loc) f.loc.style.setProperty('--ly', ((0.5 - p) * 30).toFixed(1) + 'px');
        // Ersatzgrafik: Ebenen verschieben sich gegeneinander
        if (f.el.classList.contains('fail')) f.el.querySelectorAll('.scene [data-d]').forEach(g => { g.style.transform = `translate3d(0,${((p - 0.5) * (+g.dataset.d) * 9).toFixed(1)}px,0)`; });
      }
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
    // Einblenden, einmalig
    const rv = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.cmp,.wk-tile').forEach(el => { el.classList.add('rv'); rv.observe(el); });
    document.querySelectorAll('.wk-duo .wk-tile:last-child').forEach(el => el.style.setProperty('--d', '120ms'));
  }
  function jump(target) { const el = typeof target === 'string' ? document.querySelector(target) : target; if (el) el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }

  /* ---------- Start */
  buildStage(); buildOrte(); buildCompare(); buildFine();
  const navUpdate = buildNav();
  sync();
  window.R27Photos.init(
    [{ width: 1280, titles: [...new Set(P.map(p => p.w))] }, { width: 500, titles: [...new Set(P.flatMap(p => p.see.flatMap(s => s[2].split('|'))))] }],
    el => { const [type, key] = (el.dataset.fb || '').split(':'); return type === 'scene' ? { html: scene(key) } : { cls: 'cover c-' + key, html: I(key) }; }
  );
  window.R27Vote.init(); window.R27Local.bind();
  scrollFx(navUpdate);
  document.addEventListener('click', e => {
    let b;
    if (b = e.target.closest('[data-ort-jump]')) { e.preventDefault(); S.ort = b.dataset.ortJump; save(); syncOrt(); jump('#orte'); return; }
    if (b = e.target.closest('[data-jump]')) { e.preventDefault(); jump(b.dataset.jump || b.getAttribute('href')); return; }
    if (b = e.target.closest('[data-ort]')) { setOrt(b.dataset.ort); return; }
    if (b = e.target.closest('[data-tab]')) { setTab(b.dataset.tab); }
  });
  window.R27 = { state: () => S, setWho, setPlace, setOrt, setTab, map: () => map };
})();
