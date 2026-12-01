/* Reunion 2027: Abstimmung mit Kalender und Live-Ergebnis.
   Speicher: eine Google-Tabelle hinter VOTE_ENDPOINT (siehe data.js und apps-script.gs).
   Ohne Endpunkt läuft ein Demo-Modus, der nur auf dem eigenen Gerät speichert. */
(function () {
  'use strict';
  const D = window.R27DATA, $ = id => document.getElementById(id);
  const ENDPOINT = (D.VOTE_ENDPOINT || '').trim(), DEMO = !ENDPOINT, KEY = 'reu27v6demo', POLL_MS = 7000;
  const names = D.PEOPLE.map(p => p[0]), places = D.P.map(p => p.n), dates = D.DATES.map(d => d[0]);
  const SLEEP = [['Haus', 'Haus oder Wohnung', 'Mit den anderen, jeder mit eigenem Zimmer'], ['Hotel', 'Im Hotel', 'Einzelzimmer in Laufweite, selbst gebucht'], ['Egal', 'Egal', 'Beides passt']], sleeps = SLEEP.map(s => s[0]);
  const CHECK = '<span class="box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Speicher */
  /* Termine kennen zwei Stufen: dabei, oder "wenn's sein muss". In der Tabelle steht die zweite Stufe als "16.–18. April (zur Not)". */
  const NOT = ' (zur Not)', wire = v => v.dates.concat((v.maybe || []).map(d => d + NOT));
  const clean = v => {
    const sleep = sleeps.includes(v.sleep) ? v.sleep : '', yes = [], mb = [];
    for (const x of (v.dates || []).map(String).concat((v.maybe || []).map(d => d + NOT))) { const m = x.endsWith(NOT), k = m ? x.slice(0, -NOT.length).trim() : x; if (dates.includes(k)) (m ? mb : yes).push(k); }
    return { name: String(v.name || ''), places: (v.places || []).filter(x => places.includes(x)), dates: dates.filter(d => yes.includes(d)), maybe: dates.filter(d => mb.includes(d) && !yes.includes(d)), sleep, sl: sleep ? [sleep] : [], note: String(v.comment || v.note || '').trim().slice(0, 500), ts: v.ts || 0 };
  };
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tidy = list => { const m = new Map(); for (const v of list || []) { const c = clean(v); if (!names.includes(c.name)) continue; if (c.places.length || c.dates.length || c.maybe.length || c.sleep || c.note) m.set(c.name, c); else m.delete(c.name); } return [...m.values()]; };
  const pickSome = (arr, idx) => idx.map(i => arr[i % arr.length]).filter((v, i, a) => v && a.indexOf(v) === i);
  const SAMPLE = () => [
    { name: names[2], places: pickSome(places, [0, places.length - 1]), dates: pickSome(dates, [1, 5, 6]), maybe: pickSome(dates, [2]), sleep: 'Hotel' },
    { name: names[6], places: pickSome(places, [1, 2]), dates: pickSome(dates, [1, 2, 6, 7]), sleep: 'Egal' },
    { name: names[8], places: pickSome(places, [0, 1]), dates: pickSome(dates, [5, 6, 9]), maybe: pickSome(dates, [1, 7]), sleep: 'Haus' },
    { name: names[4], places: pickSome(places, [0]), dates: pickSome(dates, [0, 1, 6]), sleep: 'Haus' }
  ].map((v, i) => Object.assign(v, { ts: 1000 + i }));
  const demo = {
    read() { try { const j = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(j)) return j; } catch (e) { } return this.mem || (this.mem = SAMPLE()); },
    write(list) { this.mem = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { } },
    load() { return Promise.resolve(tidy(this.read())); },
    save(v) { const list = this.read().filter(x => x.name !== v.name).concat([Object.assign({}, v, { ts: Date.now() })]); this.write(list); return new Promise(r => setTimeout(() => r(tidy(list)), 350)); },
    reset() { this.mem = null; try { localStorage.removeItem(KEY); } catch (e) { } },
    addSample() {
      const list = this.read(), free = names.filter(n => !list.some(v => v.name === n)); if (!free.length) return null;
      const rnd = (arr, min) => { const k = min + Math.floor(Math.random() * Math.max(1, Math.ceil(arr.length / 2) - min + 1)); return arr.slice().sort(() => Math.random() - .5).slice(0, k); };
      const v = { name: free[Math.floor(Math.random() * free.length)], places: rnd(places, 1), dates: rnd(dates, 2), sleep: sleeps[Math.floor(Math.random() * sleeps.length)], ts: Date.now() }; v.maybe = dates.filter(d => !v.dates.includes(d)).sort(() => Math.random() - .5).slice(0, 1); this.write(list.concat([v])); return v;
    }
  };
  const live = {
    load() { return fetch(ENDPOINT + (ENDPOINT.includes('?') ? '&' : '?') + 'action=list&t=' + Date.now(), { credentials: 'omit', redirect: 'follow' }).then(r => r.json()).then(j => { if (!j || !j.ok) throw new Error('Antwort'); return tidy(j.votes); }); },
    save(v) {
      const body = JSON.stringify({ action: 'vote', name: v.name, places: v.places, dates: wire(v), sleep: v.sleep, comment: v.note || '' });
      // text/plain vermeidet die CORS-Voranfrage, die Apps Script nicht beantwortet. keepalive nur beim Verlassen der Seite, damit der Normalfall unverändert bleibt
      return fetch(ENDPOINT, { method: 'POST', credentials: 'omit', redirect: 'follow', keepalive: document.visibilityState === 'hidden', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body })
        .then(r => r.json())
        .catch(() => fetch(ENDPOINT + (ENDPOINT.includes('?') ? '&' : '?') + 'action=vote&name=' + encodeURIComponent(v.name) + '&places=' + encodeURIComponent(v.places.join('|')) + '&dates=' + encodeURIComponent(wire(v).join('|')) + '&sleep=' + encodeURIComponent(v.sleep) + '&comment=' + encodeURIComponent(v.note || '') + '&t=' + Date.now(), { credentials: 'omit', redirect: 'follow' }).then(r => r.json()))
        .then(j => { if (!j || !j.ok) throw new Error('Antwort'); return tidy(j.votes); });
    }
  };
  const store = DEMO ? demo : live;

  /* ---------- Kalender: April bis Juli 2027, Wochenenden zum Antippen, Schulferien farbig hinterlegt */
  const MONTHS = [[4, 'April'], [5, 'Mai'], [6, 'Juni'], [7, 'Juli']], WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const byFri = new Map(D.DATES.map(d => [d[2], d]));
  const statesOn = md => [...new Set(D.FERIEN.filter(f => md >= f[1] && md <= f[2]).map(f => f[0]))];
  const dayCell = (m, d) => `<span class="kd${D.FEIERTAGE[m * 100 + d] ? ' ft' : ''}" data-md="${m * 100 + d}">${d}</span>`;
  // Ferien einfärben: das eigene Bundesland (nach Namenswahl) und Tage, an denen 3 oder mehr unserer Länder Ferien haben
  function paintCal() {
    const me = D.PEOPLE.find(p => p[0] === sel.name), my = me && D.CITY[me[1]] ? D.CITY[me[1]][3] : '';
    if (paintCal.last === my) return; paintCal.last = my;
    document.querySelectorAll('#vCal [data-md]').forEach(el => {
      const md = +el.dataset.md, st = statesOn(md), ft = D.FEIERTAGE[md];
      el.classList.toggle('own', !!my && st.includes(my)); el.classList.toggle('f2', st.length >= 3);
      const tip = [ft, st.length ? 'Schulferien: ' + st.map(s => D.STATES[s]).join(', ') : ''].filter(Boolean).join('. '); if (tip) el.title = tip;
    });
    $('vCalKey').innerHTML = '<li><i class="k-yes"></i>1× tippen: dabei</li><li><i class="k-mb"></i>2× tippen: wenn’s sein muss</li>' + (my ? `<li><i class="k-own"></i>Ferien bei dir (${D.STATES[my]})</li>` : '') + '<li><i class="k-f2"></i>Ferien in 3 oder mehr unserer 6 Länder</li><li><i class="k-ft">6</i>Feiertag</li>' + (sel.name ? '' : '<li class="k-hint">Mit deinem Namen siehst du auch die Ferien in deinem Bundesland.</li>');
  }
  function buildCal() {
    $('vCal').innerHTML = MONTHS.map(([m, name]) => {
      const first = (new Date(2027, m - 1, 1).getDay() + 6) % 7, n = new Date(2027, m, 0).getDate();
      let h = `<div class="kal-m"><h4>${name}</h4><div class="kal-r kal-w" aria-hidden="true">${WD.map(w => `<span>${w}</span>`).join('')}</div>`;
      for (let d = 1 - first; d <= n;) {
        h += '<div class="kal-r">';
        for (let c = 0; c < 7; c++, d++) {
          const ok = d >= 1 && d <= n, dt = ok && c === 4 ? byFri.get(m * 100 + d) : null;
          if (dt) { h += `<button type="button" class="kw" data-vd="${dt[0]}" aria-pressed="false" aria-label="${dt[0]}. ${dt[1]}">${dayCell(m, d)}${dayCell(m, d + 1)}${dayCell(m, d + 2)}<em data-kn="${dt[0]}"></em></button>`; d += 2; c += 2; }
          else h += ok ? dayCell(m, d) : '<span class="kd"></span>';
        }
        h += '</div>';
      }
      return h + '</div>';
    }).join('');
    calInfo(null);
  }
  function calInfo(label) {
    const d = label && D.DATES.find(x => x[0] === label), st = d && sel.name ? sel.dates.get(d[0]) : 0;
    $('vCalInfo').innerHTML = d ? `<b>${d[0]}${st ? `<i>${st === 1 ? 'Du bist dabei' : 'Wenn’s sein muss'}</i>` : ''}</b><span>${d[1]}</span>` : '<span>Tipp ein Wochenende an, dann steht hier der Hinweis dazu.</span>';
  }

  /* ---------- Formular */
  const sel = { name: '', places: new Set(), dates: new Map(), sleep: '', note: '' }; // dates: Termin -> 1 dabei, 2 wenn's sein muss
  let votes = [], known = null, busy = false;
  const monthOf = d => d.split(' ').pop();
  function buildForm() {
    $('vNames').innerHTML = names.map(n => `<button type="button" class="chip" data-vn="${n}" aria-pressed="false">${n}</button>`).join('');
    $('vPlaces').innerHTML = D.P.map(p => `<button type="button" class="opt" data-vp="${p.n}" aria-pressed="false">${CHECK}<span><b>${p.n}</b></span></button>`).join('');
    $('vSleep').innerHTML = SLEEP.map(s => `<button type="button" class="opt" data-vs="${s[0]}" aria-pressed="false">${CHECK}<span><b>${s[1]}</b><span>${s[2]}</span></span></button>`).join('');
    buildCal();
  }
  function syncForm() {
    const f = $('vf'); f.classList.toggle('locked', !sel.name);
    f.querySelectorAll('[data-vn]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vn === sel.name));
    f.querySelectorAll('[data-vp]').forEach(b => b.setAttribute('aria-pressed', sel.places.has(b.dataset.vp)));
    f.querySelectorAll('[data-vd]').forEach(b => { const st = sel.dates.get(b.dataset.vd) || 0; b.setAttribute('aria-pressed', st === 1 ? 'true' : st === 2 ? 'mixed' : 'false'); });
    f.querySelectorAll('[data-vs]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vs === sel.sleep));
    $('vNote').disabled = !sel.name;
    paintCal();
  }
  const msg = t => { $('vMsg').textContent = t; };
  // Ohne Namen keine Auswahl: freundlich zum ersten Schritt zurückführen
  function needName() {
    if (sel.name) return false;
    const box = $('vNames'); msg('Tipp zuerst oben deinen Namen an.');
    box.classList.remove('need'); void box.offsetWidth; box.classList.add('need');
    const r = box.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) box.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    return true;
  }
  // Bisherige Stimme in das Formular holen. Tippt jemand seinen Namen, bevor das Ergebnis geladen ist, passiert das beim Laden.
  function loadMine() {
    const mine = votes.find(v => v.name === sel.name);
    sel.places = new Set(mine ? mine.places : []); sel.dates = new Map(mine ? mine.dates.map(d => [d, 1]).concat(mine.maybe.map(d => [d, 2])) : []); sel.sleep = mine ? mine.sleep : ''; sel.note = mine ? mine.note : ''; $('vNote').value = sel.note;
    msg(!sel.name ? '' : mine ? 'Deine bisherige Auswahl ist geladen.' : ''); syncForm();
  }
  function onClick(e) {
    let b;
    if (b = e.target.closest('[data-vn]')) {
      if (pending) flush();
      const n = b.dataset.vn; sel.name = sel.name === n ? '' : n; loadMine(); sel.early = !!sel.name && !known; return;
    }
    if (b = e.target.closest('[data-vd]')) { const k = b.dataset.vd; if (needName()) { calInfo(k); return; } const st = ((sel.dates.get(k) || 0) + 1) % 3; st ? sel.dates.set(k, st) : sel.dates.delete(k); calInfo(k); syncForm(); schedule(); return; } // nichts -> dabei -> wenn's sein muss -> nichts
    if (b = e.target.closest('[data-vp]')) { if (needName()) return; const k = b.dataset.vp; sel.places.has(k) ? sel.places.delete(k) : sel.places.add(k); syncForm(); schedule(); return; }
    if (b = e.target.closest('[data-vs]')) { if (needName()) return; const k = b.dataset.vs; sel.sleep = sel.sleep === k ? '' : k; syncForm(); schedule(); return; }
  }
  /* Speichern ohne Knopf: kurz nach jeder Auswahl geht der aktuelle Stand raus. Immer der neueste Stand gewinnt. */
  let pending = null, timer = 0;
  const OKI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function status(text, ms, err) { const el = $('vSave'); el.innerHTML = (ms ? OKI : '') + '<span>' + text + '</span>'; el.classList.toggle('err', !!err); el.classList.add('show'); clearTimeout(status.t); if (ms) status.t = setTimeout(() => el.classList.remove('show'), ms); }
  function schedule() { sel.early = false; pending = { name: sel.name, places: places.filter(p => sel.places.has(p)), dates: dates.filter(d => sel.dates.get(d) === 1), maybe: dates.filter(d => sel.dates.get(d) === 2), sleep: sel.sleep, note: sel.note.trim() }; msg(''); status('Speichert …'); clearTimeout(timer); timer = setTimeout(flush, 900); }
  function flush() {
    clearTimeout(timer); if (busy || !pending) return; const v = pending; pending = null; busy = true;
    store.save(v).then(list => { busy = false; render(list, v.name); if (pending) flush(); else status('Gespeichert', 2600); })
      .catch(() => { busy = false; if (!pending) pending = v; status('Speichern hat nicht geklappt. Neuer Versuch läuft.', 0, true); timer = setTimeout(flush, 4000); });
  }

  /* ---------- Ergebnis: Balken, die mit jeder Stimme wachsen */
  function barRow(label, key, compact) { const el = document.createElement('div'); el.className = 'bar'; el.dataset.k = key; el.innerHTML = `<b>${label}</b>${compact ? '<div class="track"><div class="fill2"></div><div class="fill"></div></div><span class="n">0</span>' : '<span class="n">0</span><div class="track"><div class="fill"></div></div>'}<div class="names"></div>`; return el; }
  function buildBars() {
    const bp = $('vBarsP'); bp.innerHTML = ''; for (const p of places) bp.appendChild(barRow(p, p, false));
    const bd = $('vBarsD'); bd.innerHTML = ''; let last = '';
    for (const d of dates) bd.appendChild(barRow(d, d, true));
    const bs = $('vBarsS'); bs.innerHTML = ''; for (const s of SLEEP) bs.appendChild(barRow(s[0] === 'Haus' ? 'Haus/Wohnung' : s[0], s[0], true));
    $('vAvs').innerHTML = names.map(n => `<span class="av" data-av="${n}">${n}</span>`).join('');
  }
  function fillBars(root, keys, field, sort, fresh, field2) {
    const count = k => votes.filter(v => v[field].includes(k)), soft = k => field2 ? votes.filter(v => v[field2].includes(k)) : [], score = k => count(k).length + soft(k).length / 2, max = Math.max(.5, ...keys.map(score)), total = Math.max(1, votes.length);
    const rows = [...root.querySelectorAll('.bar')]; const first = new Map(rows.map(r => [r, r.getBoundingClientRect().top]));
    for (const r of rows) {
      const who = count(r.dataset.k), n = who.length, mb = soft(r.dataset.k), txt = n + (mb.length ? ' +' + mb.length : ''); r.querySelector('.fill').style.setProperty('--v', (n / total).toFixed(3));
      const f2 = r.querySelector('.fill2'); if (f2) f2.style.setProperty('--v', ((n + mb.length) / total).toFixed(3));
      const nEl = r.querySelector('.n'); if (nEl.textContent !== txt) nEl.textContent = txt;
      r.classList.toggle('top', score(r.dataset.k) === max);
      const em = v => `<em${fresh && v.name === fresh ? ' class="new"' : ''}>${v.name}</em>`;
      const html = who.map(em).join(', ') + (mb.length ? `<span class="zn">${n ? ' · ' : ''}zur Not: ${mb.map(em).join(', ')}</span>` : '');
      const nm = r.querySelector('.names'); if (nm.dataset.h !== html) { nm.innerHTML = html; nm.dataset.h = html; }
      r.dataset.n = n;
    }
    if (sort) { // Reihenfolge nach Stimmen, mit sanftem Platztausch
      const sorted = rows.slice().sort((a, b) => b.dataset.n - a.dataset.n || keys.indexOf(a.dataset.k) - keys.indexOf(b.dataset.k));
      if (sorted.some((r, i) => r !== rows[i])) {
        sorted.forEach(r => root.appendChild(r));
        if (!reduced() && sorted[0].animate) sorted.forEach(r => { const dy = first.get(r) - r.getBoundingClientRect().top; if (dy) r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
      }
    }
  }
  function render(list, fresh) {
    const sig = JSON.stringify(list.map(v => [v.name, v.places, v.dates, v.maybe, v.sleep, v.note]).sort()); if (sig === known && !fresh) return;
    // Wer ist seit dem letzten Stand neu dabei?
    if (!fresh && known) { const before = new Set(JSON.parse(known).map(x => JSON.stringify(x))); const nw = list.find(v => !before.has(JSON.stringify([v.name, v.places, v.dates, v.maybe, v.sleep, v.note]))); if (nw) fresh = nw.name; }
    known = sig; votes = list;
    $('vCount').textContent = !votes.length ? 'Noch hat niemand abgestimmt' : votes.length === 1 ? '1 von ' + names.length + ' hat abgestimmt' : votes.length + ' von ' + names.length + ' haben abgestimmt';
    document.querySelectorAll('[data-av]').forEach(a => a.classList.toggle('in', votes.some(v => v.name === a.dataset.av)));
    fillBars($('vBarsP'), places, 'places', true, fresh); fillBars($('vBarsD'), dates, 'dates', false, fresh, 'maybe'); fillBars($('vBarsS'), sleeps, 'sl', false, fresh);
    // Kommentare: neueste zuerst
    const notes = votes.filter(v => v.note).sort((a, b) => b.ts - a.ts);
    $('vNotesW').hidden = !notes.length; $('vNotes').innerHTML = notes.map(v => `<li${v.name === fresh ? ' class="new"' : ''}><b>${escH(v.name)}</b>${escH(v.note)}</li>`).join('');
    // Zähler im Kalender
    fitPanel();
    document.querySelectorAll('[data-kn]').forEach(el => { const n = votes.filter(v => v.dates.includes(el.dataset.kn)).length, m = votes.filter(v => v.maybe.includes(el.dataset.kn)).length; el.textContent = n ? n + ' dabei' + (m ? ' +' + m : '') : m ? m + ' zur Not' : ''; });
  }
  function fitPanel() { const el = $('vr'); el.style.setProperty('--vr-top', Math.min(76, innerHeight - el.offsetHeight - 16) + 'px'); }
  function refresh() { return store.load().then(list => { render(list); if (sel.early && !pending) { sel.early = false; loadMine(); } else syncForm(); }).catch(() => { if (!votes.length) $('vCount').textContent = 'Ergebnis lädt gerade nicht. Neuer Versuch läuft.'; }); }

  function init() {
    buildForm(); buildBars(); syncForm();
    addEventListener('resize', fitPanel);
    $('vf').addEventListener('click', onClick);
    $('vNote').addEventListener('input', e => { if (!sel.name) return; sel.note = e.target.value.slice(0, 500); schedule(); });
    // Wer die Seite wegwischt oder zu WhatsApp wechselt, soll nichts verlieren: offene Änderung sofort senden
    const now = () => { if (pending) flush(); };
    $('vNote').addEventListener('blur', now);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') now(); });
    window.addEventListener('pagehide', now);
    window.addEventListener('beforeunload', e => { if (pending || busy) { now(); e.preventDefault(); e.returnValue = ''; } }); $('vf').addEventListener('submit', e => e.preventDefault());
    $('vCal').addEventListener('mouseover', e => { const b = e.target.closest('[data-vd]'); if (b) calInfo(b.dataset.vd); });
    if (DEMO) {
      $('demo').hidden = false; $('vLive').textContent = 'Demo';
      $('demoAdd').addEventListener('click', () => { const v = demo.addSample(); if (!v) { msg('Alle Namen haben schon eine Stimme.'); return; } demo.load().then(l => { render(l, v.name); syncForm(); }); });
      $('demoReset').addEventListener('click', () => { demo.reset(); pending = null; clearTimeout(timer); sel.name = ''; sel.places.clear(); sel.dates.clear(); sel.sleep = ''; sel.note = ''; $('vNote').value = ''; known = null; msg(''); syncForm(); refresh(); });
    }
    // Erst zählen, wenn die Abstimmung sichtbar wird: dann wachsen die Balken vor den Augen
    let started = false, timer = 0, visible = false;
    const tick = () => { clearTimeout(timer); if (!visible || document.hidden) return; refresh().then(() => { if (!DEMO) timer = setTimeout(tick, POLL_MS); }); };
    const seen = new Set();
    const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); visible = seen.size > 0; if (visible) { if (!started) { started = true; setTimeout(tick, 250); } else tick(); } }, { rootMargin: '0px 0px -12% 0px' });
    io.observe($('vr')); io.observe($('vf')); document.addEventListener('visibilitychange', tick);
    window.addEventListener('storage', e => { if (DEMO && e.key === KEY) refresh(); });
  }
  window.R27Vote = { init, DEMO };
})();
