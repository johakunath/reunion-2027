/* Reunion 2027: Karte. 3D mit Three.js, flache SVG-Karte als Ersatz ohne WebGL.
   Beide Ansichten teilen sich Zustand, Beschriftung und Bahnstrecken. Die Karte lässt sich verschieben und zoomen, aber nicht drehen. */
(function () {
  'use strict';
  const GEO = window.R27GEO, D = window.R27DATA, RAIL = window.R27RAIL, ROAD = window.R27ROAD;
  const KX = 0.63, LON0 = 10.4, LAT0 = 51.2;
  const X = lon => (lon - LON0) * KX, Z = lat => -(lat - LAT0);
  const TCOL = { ok: '#2f9a68', mid: '#e0a526', far: '#d9604a' };
  const tclass = t => t <= 3 ? 'ok' : t <= 4.5 ? 'mid' : 'far'; // Grenzen samt 30 Minuten Wegpauschale
  const hm = x => { const h = Math.floor(x), m = Math.round((x - h) * 60); return m ? h + ':' + String(m).padStart(2, '0') : String(h); };
  const fmtH = x => x < 1 ? Math.round(x * 60) + ' Min' : hm(x) + ' h';
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cityByName = n => Object.values(D.CITY).find(c => c[0] === n);
  const keyByName = n => (Object.entries(D.CITY).find(e => e[1][0] === n) || [])[0];

  function inRingFlat(x, y, r) { let c = false; const n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = r[2 * i], yi = r[2 * i + 1], xj = r[2 * j], yj = r[2 * j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  const BASE_H = 0.12, STEP_H = 0.07;
  function landHeight(lon, lat) {
    const x = lon * GEO.q, y = lat * GEO.q; let h = BASE_H;
    for (const layer of GEO.layers) { let inside = false; for (const poly of layer) { if (inRingFlat(x, y, poly[0]) && !poly.slice(1).some(hh => inRingFlat(x, y, hh))) { inside = true; break; } } if (inside) h += STEP_H; else break; }
    return h;
  }

  /* ---------- Was zeigt die Karte gerade? Aus Zustand werden Bögen und Schilder. */
  function model(state) {
    const P = D.P, who = D.PEOPLE.find(p => p[0] === state.who), place = P.find(p => p.id === state.place);
    const arcs = [], cityLabels = [], placeLabels = [];
    const myCity = who && who[1] !== 'X' ? who[1] : null;
    // Auto oder Bahn. Felix reist ohne Auto an, für ihn bleibt es bei der Bahn.
    const car = state.mode === 'car', felixOnly = car && who && who[1] === 'X' && !place, road = car && !felixOnly;
    const tOf = (pl, k) => road ? pl.c[k] : pl.t[k], pathOf = (k, id) => (road ? ROAD : RAIL).path(k, id), pre = road ? 'c:' : 'r:';
    if (place) {
      for (const [k, c] of Object.entries(D.CITY)) {
        const t = tOf(place, k); arcs.push({ from: [c[2], c[1]], to: [place.lon, place.lat], t, key: pre + k + '>' + place.id, path: pathOf(k, place.id), mine: !!who && k === (who[1] === 'X' ? keyByName(place.fx[0]) : who[1]) });
        cityLabels.push({ key: k, lon: c[2], lat: c[1], text: c[0], time: t, me: myCity === k, prio: myCity === k ? 3 : 2 });
      }
      for (const p of P) placeLabels.push({ id: p.id, lon: p.lon, lat: p.lat, text: p.n, on: p.id === place.id, dim: p.id !== place.id });
    } else if (who) {
      for (const p of P) {
        let c, t, ck; if (who[1] === 'X') { c = cityByName(p.fx[0]); ck = keyByName(p.fx[0]); t = p.fx[1]; } else { c = D.CITY[who[1]]; ck = who[1]; t = tOf(p, who[1]); }
        arcs.push({ from: [c[2], c[1]], to: [p.lon, p.lat], t, key: pre + c[0] + '>' + p.id, path: who[1] === 'X' ? RAIL.path(ck, p.id) : pathOf(ck, p.id) });
        placeLabels.push({ id: p.id, lon: p.lon, lat: p.lat, text: p.n, time: t });
      }
      const homes = who[1] === 'X' ? [...new Set(P.map(p => p.fx[0]))].map(cityByName) : [D.CITY[who[1]]];
      for (const [k, c] of Object.entries(D.CITY)) { const me = homes.includes(c); cityLabels.push({ key: k, lon: c[2], lat: c[1], text: c[0], me, hideText: !me, prio: me ? 3 : 0 }); }
    } else {
      for (const p of P) placeLabels.push({ id: p.id, lon: p.lon, lat: p.lat, text: p.n });
      for (const [k, c] of Object.entries(D.CITY)) cityLabels.push({ key: k, lon: c[2], lat: c[1], text: c[0], prio: 1, quiet: true });
    }
    // Ist ein Name gewählt, bleibt seine Strecke kräftig, die anderen werden blass
    if (arcs.some(a => a.mine)) arcs.forEach(a => { a.dim = !a.mine; });
    arcs.sort((a, b) => (a.mine ? 1 : 0) - (b.mine ? 1 : 0) || b.t - a.t); // kurze Fahrten zuletzt, sie liegen oben
    return { arcs, cityLabels, placeLabels, place, who, myCity, net: car ? 'road' : 'rail', via: road ? 'mit dem Auto' : 'mit der Bahn' };
  }

  /* ---------- Schilder: HTML über der Karte, mit einfacher Kollisionsvermeidung */
  class Labels {
    constructor(root, onPlace) { this.root = root; this.onPlace = onPlace; this.items = new Map(); this.frame = 0; }
    sync(m, pinH) {
      const want = new Map();
      for (const l of m.placeLabels) want.set('p:' + l.id, Object.assign({ kind: 'place', h: pinH(l) }, l));
      for (const l of m.cityLabels) want.set('c:' + l.key, Object.assign({ kind: 'city', h: landHeight(l.lon, l.lat) + 0.03 }, l));
      for (const [k, it] of this.items) if (!want.has(k)) { it.el.remove(); this.items.delete(k); }
      for (const [k, l] of want) {
        let it = this.items.get(k);
        if (!it) {
          const el = document.createElement(l.kind === 'place' ? 'button' : 'div');
          el.className = 'ml ml-' + l.kind; if (l.kind === 'place') { el.type = 'button'; el.addEventListener('click', () => this.onPlace(l.id)); }
          this.root.appendChild(el); it = { el, side: l.kind === 'place' ? 0 : null }; this.items.set(k, it);
        }
        it.l = l;
        const cls = 'ml ml-' + l.kind + (l.on ? ' on' : '') + (l.dim ? ' dim' : '') + (l.me ? ' me' : '') + (l.quiet ? ' quiet' : '') + (l.time != null ? ' has-t' : '') + (l.hideText ? ' notext' : '');
        if (it.el.className.replace(/ (hide|s\d)/g, '') !== cls) it.el.className = cls + (it.el.classList.contains('hide') ? ' hide' : '');
        const html = (l.time != null ? `<i class="t-${tclass(l.time)}">${l.kind === 'city' ? hm(l.time) : fmtH(l.time)}</i>` : '') + (l.hideText ? '' : `<span>${l.text}</span>`);
        if (it.html !== html) { it.el.innerHTML = html; it.html = html; it.w = 0; it.wb = 0; it.el.classList.remove('compact'); }
        if (l.kind === 'place') { it.el.setAttribute('aria-label', l.text + (l.time != null ? ', ' + fmtH(l.time) + ' ' + m.via : '') + ': auf der Karte zeigen'); it.el.setAttribute('aria-pressed', l.on ? 'true' : 'false'); }
      }
    }
    /* project(lon,lat,h) -> {x,y,ok} in Pixeln relativ zur Karte.
       Ortsschilder: beste Kombination aus wenigen festen Plätzen je Nadel. Städte: danach der Reihe nach. */
    layout(project, W, Hh) {
      const all = [...this.items.values()];
      for (const it of all) { it.p = project(it.l.lon, it.l.lat, it.l.h); if (!it.w) { const c = it.el.classList.contains('compact'); if (c) it.el.classList.remove('compact'); it.w = it.el.offsetWidth; it.hh = it.el.offsetHeight; if (c) it.el.classList.add('compact'); } if (it.l.kind === 'place') it.foot = project(it.l.lon, it.l.lat, landHeight(it.l.lon, it.l.lat)); }
      const hit = (r, o, m) => r[0] < o[2] + m && r[2] > o[0] - m && r[1] < o[3] + m && r[3] > o[1] - m;
      const obst = []; // Nadeln und Stadtpunkte halten Platz frei
      for (const it of all) { if (!it.p.ok) continue; if (it.l.kind === 'place') obst.push({ it, r: [Math.min(it.p.x, it.foot.x) - 5, it.p.y - 2, Math.max(it.p.x, it.foot.x) + 5, it.foot.y + 4] }); else obst.push({ it, r: [it.p.x - 5, it.p.y - 5, it.p.x + 5, it.p.y + 5] }); }
      const placed = [], put = (it, r) => { placed.push(r); it.el.style.transform = `translate3d(${Math.round(r[0])}px,${Math.round(r[1])}px,0)`; it.el.classList.remove('hide'); };
      // 0. Die eigene Stadt bekommt ihren Platz zuerst
      const narrow = W < 520, fixed = [];
      for (const it of all) if (it.l.kind === 'city' && it.l.me && it.p.ok && !it.l.hideText) { const { p, w, hh } = it; const left = p.x + 10 + w > W - 4; const r = left ? [p.x - 10 - w, p.y - hh / 2, p.x - 10, p.y + hh / 2] : [p.x + 10, p.y - hh / 2, p.x + 10 + w, p.y + hh / 2]; put(it, r); fixed.push(it); obst.push({ it, r, hard: 1 }); }
      // 1. Ortsschilder
      const main = all.filter(it => it.l.kind === 'place' && !it.l.dim && it.p.ok); const on = main.find(it => it.l.on); this.focus = on ? on.foot : null;
      const PREF = [0, 1, 1, .6, .6, 1.6, 1.6, 2.4];
      const cands = main.map(it => { const { w, hh, p } = it, g = 8; return [[-w / 2, -hh - g], [g + 2, -hh / 2 - 3], [-w - g - 2, -hh / 2 - 3], [-w * .22, -hh - g], [-w * .78, -hh - g], [g, -hh - g + 2], [-w - g, -hh - g + 2], [-w / 2, -hh * 2 - g - 4]].map((c, ci) => { const r = [p.x + c[0], p.y + c[1], p.x + c[0] + w, p.y + c[1] + hh]; let cost = PREF[ci] - (ci === it.side ? .45 : 0); if (r[0] < 3 || r[1] < 3 || r[2] > W - 3 || r[3] > Hh - 3) cost += 400; for (const o of obst) if (o.it !== it && hit(r, o.r, 1)) cost += o.hard ? 60 : o.it.l.kind === 'place' ? 40 : 6; return { r, cost }; }); });
      if (main.length && main.length <= 5) {
        let best = Infinity, bestPick = null; const pick = [];
        const dfs = (i, cost) => { if (cost >= best) return; if (i === main.length) { best = cost; bestPick = pick.slice(); return; } for (let c = 0; c < cands[i].length; c++) { let add = cands[i][c].cost; for (let j = 0; j < i; j++) if (hit(cands[i][c].r, cands[j][pick[j]].r, 3)) add += 150; pick[i] = c; dfs(i + 1, cost + add); } };
        dfs(0, 0);
        main.forEach((it, i) => { it.side = bestPick[i]; put(it, cands[i][bestPick[i]].r); });
      } else main.forEach((it, i) => put(it, cands[i][0].r));
      for (const o of obst) placed.push(o.r);
      // 2. Städte, dann blasse Ortsschilder
      const rest = all.filter(it => !main.includes(it) && !fixed.includes(it)).sort((a, b) => (b.l.kind === 'city' ? (b.l.prio || 0) : -1) - (a.l.kind === 'city' ? (a.l.prio || 0) : -1));
      for (const it of rest) {
        const { p, w, hh } = it; let done = false;
        if (p.ok && !(it.l.kind === 'city' && it.l.hideText && it.l.time == null)) {
          if (it.l.kind === 'place' && narrow) { it.el.classList.add('hide'); continue; }
          const g = 9, isCity = it.l.kind === 'city';
          // Zeitschilder zeigen vom Ziel weg, damit sie nicht auf den Bögen liegen
          const away = this.focus && isCity && it.l.time != null ? (p.x < this.focus.x ? [1, 0, 2, 3, 5, 4, 7, 6] : [0, 1, 2, 3, 4, 5, 6, 7]) : [0, 1, 2, 3];
          const order = [it.side, ...away].filter((v, i, a) => v != null && a.indexOf(v) === i);
          const own = obst.find(o => o.it === it);
          const tryFit = (w, compact) => {
            const cs = !isCity ? [[-w / 2, -hh - 7], [8, -hh - 2], [-w - 8, -hh - 2]] : [[g, -hh / 2], [-w - g, -hh / 2], [-w / 2, g], [-w / 2, -hh - g], [g - 3, -hh - 2], [-w - g + 3, -hh - 2], [g - 3, 2], [-w - g + 3, 2]];
            for (const ci of order) {
              const c = cs[ci]; if (!c) continue; const r = [p.x + c[0], p.y + c[1], p.x + c[0] + w, p.y + c[1] + hh];
              if (r[0] < 2 || r[1] < 2 || r[2] > W - 2 || r[3] > Hh - 2) continue;
              if (placed.some(o => o !== (own && own.r) && hit(r, o, 2))) continue;
              it.side = ci; it.el.classList.toggle('compact', compact); put(it, r); return true;
            }
            return false;
          };
          done = tryFit(w, false);
          // Passt der Name nicht, bleibt wenigstens die Zahl
          if (!done && isCity && it.l.time != null) { if (!it.wb) it.wb = (it.el.firstElementChild || it.el).offsetWidth; done = tryFit(it.wb, true); }
        }
        if (!done) it.el.classList.add('hide');
      }
    }
  }

  /* ---------- 3D-Ansicht */
  class GLView {
    constructor(host, canvasWrap, labels, opts) {
      const T = window.THREE; this.T = T; this.host = host; this.wrap = canvasWrap; this.labels = labels; this.opts = opts;
      // Erst prüfen, ob es WebGL gibt. Sonst wirft Three.js Fehler in die Konsole.
      const canvas = document.createElement('canvas'), attrs = { antialias: true, alpha: true, depth: true, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false };
      const gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs);
      if (!gl) throw new Error('kein WebGL');
      const r = this.r = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
      r.outputColorSpace = T.SRGBColorSpace; r.setClearColor(0xffffff, 0);
      this.cv = r.domElement; this.cv.className = 'map-cv'; this.cv.setAttribute('aria-hidden', 'true'); canvasWrap.appendChild(this.cv);
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
      this.rig = { tx: 0, ty: 0.1, tz: 0.05, az: -0.16, pol: 0.62, dist: 14 }; this.tween = null; this.vel = { az: 0, pol: 0 }; this.active = false;
      this.arcGroup = new T.Group(); this.arcGroup.renderOrder = 2; this.scene.add(this.arcGroup); this.arcs = new Map();
      this.pins = new Map(); this.cities = new Map(); this.clock = performance.now(); this.visible = true; this.running = false; this.dirty = true; this.lost = false;
      this.build(); this.resize(); this.bind();
      this.home = this.pose(null); Object.assign(this.rig, this.home);
      if (!reduced() && !opts.noIntro) this.intro(); else this.shadowOnce();
      this.start();
    }
    css(n, fb) { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || fb; }
    build() {
      const T = this.T, sc = this.scene;
      const accent = new T.Color(this.css('--a', '#2a56a8')), bg = new T.Color(this.css('--bg', '#f6f7f8'));
      sc.add(new T.HemisphereLight(0xffffff, 0xcfd9e6, 1.9));
      const sun = this.sun = new T.DirectionalLight(0xffffff, 1.45); sun.position.set(-5.2, 7.2, 3.6); sun.castShadow = true;
      const s = sun.shadow; s.mapSize.set(1024, 1024); s.camera.left = -4.6; s.camera.right = 4.6; s.camera.top = 5.2; s.camera.bottom = -5.2; s.camera.near = 1; s.camera.far = 24; s.bias = -0.0006; s.normalBias = 0.012; s.radius = 5;
      sc.add(sun); sc.add(sun.target);
      // Boden: fängt nur den Schatten
      const ground = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.16, color: 0x25344a })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
      // Nachbarn als feine Linien, nach außen verblassend
      const pos = [], col = []; const lc = new T.Color(this.css('--map-line', '#c3cad3'));
      for (const l of GEO.nb) for (let i = 0; i < l.length - 2; i += 2) for (const k of [i, i + 2]) {
        const lon = l[k] / 100, lat = l[k + 1] / 100, x = X(lon), z = Z(lat); pos.push(x, 0.004, z);
        const f = clamp((Math.hypot(x, z * 0.8) - 3.4) / 2.6, 0, 1); const c = lc.clone().lerp(bg, f); col.push(c.r, c.g, c.b);
      }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      sc.add(new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true })));
      // Land: Grundplatte und gestapelte Ebenen wie aus Papier geschnitten
      const shapeOf = (ring, holes) => { const sh = new T.Shape(); const pt = i => [X(ring[i] / GEO.q), ring[i + 1] / GEO.q - LAT0]; sh.moveTo(...pt(0)); for (let i = 2; i < ring.length; i += 2) sh.lineTo(...pt(i)); sh.closePath(); for (const h of holes || []) { const p = new T.Path(); p.moveTo(X(h[0] / GEO.q), h[1] / GEO.q - LAT0); for (let i = 2; i < h.length; i += 2) p.lineTo(X(h[i] / GEO.q), h[i + 1] / GEO.q - LAT0); p.closePath(); sh.holes.push(p); } return sh; };
      const low = new T.Color(this.css('--land-low', '#e7ecf2')), high = new T.Color(this.css('--land-high', '#ffffff'));
      this.land = new T.Group(); sc.add(this.land); this.layers = [];
      const addLayer = (shapes, y0, depth, color, bevel) => {
        const g = new T.ExtrudeGeometry(shapes, { depth: depth - bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1 });
        g.rotateX(-Math.PI / 2);
        const m = new T.Mesh(g, new T.MeshLambertMaterial({ color })); m.position.y = y0; m.castShadow = true; m.receiveShadow = true; this.land.add(m); this.layers.push(m); return m;
      };
      addLayer(GEO.outline.map(r => shapeOf(r)), 0, BASE_H, low.clone(), 0.012);
      GEO.layers.forEach((layer, i) => { if (!layer.length) return; addLayer(layer.map(p => shapeOf(p[0], p.slice(1))), BASE_H + i * STEP_H, STEP_H, low.clone().lerp(high, Math.pow((i + 1) / GEO.layers.length, .8)), 0.006); });
      // Schienennetz: alle Strecken als feine Linie auf dem Land
      this.net = new T.Group(); this.net.renderOrder = 1; sc.add(this.net);
      const netMat = new T.MeshBasicMaterial({ color: new T.Color(this.css('--rail', '#9fb1bb')), depthTest: false, depthWrite: false });
      const roadMat = new T.MeshBasicMaterial({ color: new T.Color(this.css('--road', '#c9b48c')), depthTest: false, depthWrite: false });
      this.railNet = new T.Group(); this.roadNet = new T.Group(); this.roadNet.visible = false; this.net.add(this.railNet, this.roadNet);
      for (const p of RAIL.net(D.P.map(p => p.id))) { if (!p) continue; this.railNet.add(new T.Mesh(new T.TubeGeometry(this.railCurve(p), p.length * 2, 0.0095, 5, false), netMat)); }
      for (const p of ROAD.net(D.P.map(p => p.id))) { if (!p) continue; this.roadNet.add(new T.Mesh(new T.TubeGeometry(this.railCurve(p), p.length * 2, 0.011, 5, false), roadMat)); }
      // Heimatstädte
      const dotG = new T.CylinderGeometry(0.034, 0.034, 0.022, 20), rimG = new T.CylinderGeometry(0.052, 0.052, 0.014, 24);
      const ink = new T.Color(this.css('--ink', '#18212b'));
      for (const [k, c] of Object.entries(D.CITY)) {
        const g = new T.Group(); g.renderOrder = 3; const h = landHeight(c[2], c[1]); g.position.set(X(c[2]), h, Z(c[1]));
        const rim = new T.Mesh(rimG, new T.MeshBasicMaterial({ color: 0xffffff })); rim.position.y = 0.007;
        const dot = new T.Mesh(dotG, new T.MeshBasicMaterial({ color: ink.clone() })); dot.position.y = 0.014;
        const halo = new T.Mesh(new T.RingGeometry(0.07, 0.1, 32), new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.012;
        g.add(rim, dot, halo); sc.add(g); this.cities.set(k, { g, dot, rim, halo, ink: ink.clone() });
      }
      // Orte: Nadel mit Kopf, darunter ein pulsierender Ring
      const stemG = new T.CylinderGeometry(0.009, 0.009, 1, 8), headG = new T.SphereGeometry(0.058, 24, 16);
      D.P.forEach((p, i) => {
        const g = new T.Group(); g.renderOrder = 3; const h = landHeight(p.lon, p.lat); g.position.set(X(p.lon), h, Z(p.lat));
        const len = this.pinLen(i);
        const stem = new T.Mesh(stemG, new T.MeshLambertMaterial({ color: accent.clone().lerp(new T.Color(0x000000), .15) })); stem.scale.y = len; stem.position.y = len / 2; stem.castShadow = true;
        const head = new T.Mesh(headG, new T.MeshLambertMaterial({ color: accent, emissive: accent, emissiveIntensity: .35 })); head.position.y = len; head.castShadow = true;
        const ring = new T.Mesh(new T.RingGeometry(0.05, 0.068, 40), new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: .6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006;
        const ring2 = ring.clone(); ring2.material = ring.material.clone();
        const foot = new T.Mesh(new T.CircleGeometry(0.03, 20), new T.MeshBasicMaterial({ color: accent })); foot.rotation.x = -Math.PI / 2; foot.position.y = 0.005;
        g.add(stem, head, ring, ring2, foot); sc.add(g); this.pins.set(p.id, { g, stem, head, ring, ring2, len, h, ph: i * 0.9 });
      });
      this.accent = accent; this.accentDim = accent.clone().lerp(new T.Color(0xb9c2cf), .75);
    }
    /* Strecke als Kurve, die dem Relief folgt */
    railCurve(path) {
      const T = this.T, hs = path.map(p => landHeight(p[0], p[1])), n = hs.length;
      return new T.CatmullRomCurve3(path.map((p, i) => new T.Vector3(X(p[0]), Math.max(hs[Math.max(0, i - 1)], hs[i], hs[Math.min(n - 1, i + 1)]) + 0.022, Z(p[1]))), false, 'catmullrom', 0.15);
    }
    pinLen(i) { return [0.3, 0.52, 0.3, 0.42][i % 4]; }
    pinTop(l) { const p = this.pins.get(l.id); return p ? p.h + p.len + 0.07 : 0.4; }
    intro() {
      this.introT = performance.now(); this.net.visible = false; this.r.shadowMap.autoUpdate = true; this.labels.root.classList.add('wait');
      this.layers.forEach(m => { m.userData.y = m.position.y; m.scale.y = 0.001; });
      for (const p of this.pins.values()) p.g.scale.setScalar(0.001);
      for (const c of this.cities.values()) c.g.scale.setScalar(0.001);
      const h = this.home; Object.assign(this.rig, h, { pol: 0.12, dist: h.dist * 1.18, az: h.az - 0.5 });
      this.flyTo(h, 2200);
    }
    stepIntro(now) {
      const t = (now - this.introT) / 1000; let done = true;
      const back = x => { const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
      this.layers.forEach((m, i) => { const u = clamp((t - 0.25 - i * 0.16) / 0.9, 0, 1); m.scale.y = Math.max(0.001, i ? back(u) : ease(u)); if (u < 1) done = false; });
      [...this.cities.values()].forEach((c, i) => { const u = clamp((t - 1.2 - i * 0.04) / 0.4, 0, 1); c.g.scale.setScalar(Math.max(0.001, back(u))); if (u < 1) done = false; });
      [...this.pins.values()].forEach((p, i) => { const u = clamp((t - 1.5 - i * 0.14) / 0.6, 0, 1); p.g.scale.setScalar(Math.max(0.001, back(u))); if (u < 1) done = false; });
      if (t > 1.35) this.net.visible = true;
      if (t > 1.7) this.labels.root.classList.remove('wait');
      if (done) { this.introT = 0; this.net.visible = true; this.labels.root.classList.remove('wait'); this.shadowOnce(); }
    }
    shadowOnce() { this.r.shadowMap.autoUpdate = false; this.r.shadowMap.needsUpdate = true; this.dirty = true; }
    /* Kamerapose für einen Zustand: so nah wie möglich, aber alles Wichtige im Bild */
    pose(m) {
      const pts = []; const o = GEO.outline[0];
      let az = -0.16, pol = 0.62, tx = 0, tz = 0.05, pad = this.W < 520 ? 0.95 : 0.9;
      if (m && m.place) {
        const p = m.place; tx = X(p.lon) * 0.55; tz = Z(p.lat) * 0.55 + 0.1; az = clamp(-X(p.lon) * 0.16, -0.5, 0.5) - 0.1; pol = 0.8; pad = this.W < 520 ? 0.66 : 0.8;
        for (const c of Object.values(D.CITY)) pts.push([X(c[2]), 0.15, Z(c[1])]); pts.push([X(p.lon), 0.75, Z(p.lat)]);
        if (this.W >= 520) for (let i = 0; i < o.length; i += 16) pts.push([X(o[i] / GEO.q) * 0.94, 0.1, Z(o[i + 1] / GEO.q) * 0.94 ]);
      } else {
        for (let i = 0; i < o.length; i += 16) pts.push([X(o[i] / GEO.q), 0.1, Z(o[i + 1] / GEO.q)]);
        for (const p of D.P) pts.push([X(p.lon), 0.8, Z(p.lat)]);
      }
      const T = this.T, v = new T.Vector3(); const rig = { tx, ty: 0.1, tz, az, pol, dist: 10 };
      const padX = pad, padTop = (m && (m.place || m.who)) ? Math.min(pad, 0.76) : Math.min(pad, 0.86), padBot = Math.min(pad, 0.84);
      const fits = d => { rig.dist = d; this.applyRig(rig); this.cam.updateMatrixWorld(); for (const p of pts) { v.set(p[0], p[1], p[2]).project(this.cam); if (Math.abs(v.x) > padX || v.y > padTop || v.y < -padBot) return false; } return true; };
      let lo = 3, hi = 40; for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
      rig.dist = hi; this.applyRig(this.rig); return rig;
    }
    applyRig(r) {
      const sp = Math.sin(r.pol), cp = Math.cos(r.pol);
      this.cam.position.set(r.tx + r.dist * sp * Math.sin(r.az), r.ty + r.dist * cp, r.tz + r.dist * sp * Math.cos(r.az));
      this.cam.lookAt(r.tx, r.ty, r.tz);
    }
    flyTo(to, ms) {
      if (reduced()) { Object.assign(this.rig, to); this.dirty = true; return; }
      const from = Object.assign({}, this.rig); let daz = to.az - from.az; while (daz > Math.PI) daz -= 2 * Math.PI; while (daz < -Math.PI) daz += 2 * Math.PI;
      this.tween = { from, to: Object.assign({}, to, { az: from.az + daz }), t0: performance.now(), ms: ms || 1300 };
    }
    setState(m) {
      this.m = m; const T = this.T;
      this.railNet.visible = m.net !== 'road'; this.roadNet.visible = m.net === 'road';
      // Bögen
      const want = new Map(m.arcs.map(a => [a.key, a]));
      for (const [k, a] of this.arcs) if (!want.has(k)) { this.arcGroup.remove(a.mesh, a.train); a.mesh.geometry.dispose(); this.arcs.delete(k); }
      let i = 0;
      for (const [k, a] of want) {
        if (this.arcs.has(k) || !a.path) { i++; continue; }
        const curve = this.railCurve(a.path), d = curve.getLength(), seg = Math.max(16, a.path.length * 2);
        const geo = new T.TubeGeometry(curve, seg, 0.015, 6, false); const col = new T.Color(TCOL[tclass(a.t)]);
        const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, depthTest: false, depthWrite: false })); mesh.renderOrder = 1 - a.t / 100; geo.setDrawRange(0, 0);
        const train = new T.Mesh(new T.SphereGeometry(0.03, 14, 10), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false })); train.visible = false; train.renderOrder = 2;
        const trainRim = new T.Mesh(new T.SphereGeometry(0.044, 14, 10), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthTest: false, depthWrite: false })); train.add(trainRim);
        this.arcGroup.add(mesh, train);
        this.arcs.set(k, { mesh, train, curve, total: geo.index.count, t0: performance.now() + i * 90, dur: 700 + d * 260, d, per: 36 }); i++;
      }
      for (const [k, a] of want) { const e = this.arcs.get(k); if (!e) continue; e.dim = !!a.dim; e.mesh.material.transparent = e.dim; e.mesh.material.opacity = e.dim ? 0.2 : 1; e.mesh.material.needsUpdate = true; e.mesh.renderOrder = (e.dim ? 0 : 2) - a.t / 100; if (e.dim) e.train.visible = false; }
      // Städte und Nadeln einfärben
      for (const [k, c] of this.cities) { const l = m.cityLabels.find(x => x.key === k); const me = l && l.me; c.me = me; c.dot.material.color.copy(me ? this.accent : c.ink); c.dot.scale.setScalar(me ? 1.5 : 1); c.rim.scale.setScalar(me ? 1.45 : 1); c.halo.visible = !!me; }
      for (const [id, p] of this.pins) { const dim = m.place && m.place.id !== id; p.dim = dim; p.on = m.place && m.place.id === id; }
      this.labels.sync(m, l => this.pinTop(l));
      if (!this.introT) this.flyTo(this.pose(m), 1300);
      this.shadowUntil = performance.now() + 700; this.dirty = true;
    }
    resize() {
      const w = this.wrap.clientWidth, h = this.wrap.clientHeight; if (!w || !h) return; this.W = w; this.H = h;
      this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      if (this.m || this.home) { const to = this.pose(this.m && (this.m.place || this.m.who) ? this.m : null); if (this.home) this.home = this.pose(null); if (!this.tween && !this.userMoved) Object.assign(this.rig, to); }
      this.dirty = true;
    }
    bind() {
      const el = this.wrap; const pts = new Map(); let pinch = 0;
      // Verschieben und Zoomen. Maus: ziehen. Finger: seitlich wischen, im Modus "Karte bewegen" frei, zwei Finger zoomen.
      const kpx = () => 2 * this.rig.dist * Math.tan(Math.PI / 12) / (this.H || 1);
      const pan = (dx, dy) => { const r = this.rig, k = kpx(), ca = Math.cos(r.az), sa = Math.sin(r.az), f = dy * k / Math.max(.4, Math.cos(r.pol)); r.tx = clamp(r.tx - dx * k * ca - f * sa, -3.2, 3.2); r.tz = clamp(r.tz + dx * k * sa - f * ca, -4.4, 4.4); this.tween = null; this.userMoved = true; this.dirty = true; };
      const center = () => { const a = [...pts.values()]; return [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])]; };
      let two = null;
      el.addEventListener('pointerdown', e => { if (e.target.closest('.ml,button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); two = pts.size === 2 ? center() : null; el.classList.add('grab'); if (e.pointerType !== 'touch' || this.active) { try { el.setPointerCapture(e.pointerId); } catch (_) { } } });
      el.addEventListener('pointermove', e => {
        const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
        if (pts.size === 1) pan(dx, e.pointerType === 'touch' && !this.active ? 0 : dy);
        else if (pts.size === 2 && two) { const c = center(); pan(c[0] - two[0], c[1] - two[1]); if (two[2] > 0 && c[2] > 0) this.zoom(two[2] / c[2]); two = c; }
      });
      const up = e => { pts.delete(e.pointerId); two = null; if (!pts.size) el.classList.remove('grab'); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) up(e); });
      el.addEventListener('dblclick', e => { if (e.target.closest('.ml,button')) return; this.zoom(0.7); });
      el.addEventListener('wheel', e => { if (!this.active && !e.ctrlKey) return; e.preventDefault(); this.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
      this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.stop(); this.opts.onLost && this.opts.onLost(); });
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
      this.io = new IntersectionObserver(es => { this.visible = es[0].isIntersecting; this.visible ? this.start() : this.stop(); }, { rootMargin: '80px' }); this.io.observe(el);
      this.onVis = () => { document.hidden ? this.stop() : this.start(); }; document.addEventListener('visibilitychange', this.onVis);
      this.onScroll = () => { this.dirty = true; }; window.addEventListener('scroll', this.onScroll, { passive: true });
    }
    zoom(f) { const h = this.pose(this.m && (this.m.place || this.m.who) ? this.m : null).dist; this.tween = null; this.rig.dist = clamp(this.rig.dist * f, h * 0.38, h * 1.25); this.userMoved = true; this.dirty = true; }
    setActive(on) { this.active = on; }
    reset() { this.userMoved = false; this.flyTo(this.pose(this.m && (this.m.place || this.m.who) ? this.m : null), 900); }
    start() { if (this.running || this.lost || !this.visible || document.hidden) return; this.running = true; const loop = now => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.tick(now); }; this.raf = requestAnimationFrame(loop); }
    stop() { this.running = false; cancelAnimationFrame(this.raf); }
    tick(now) {
      const T = this.T; let busy = this.dirty; this.dirty = false;
      if (this.introT) { this.stepIntro(now); busy = true; }
      if (this.tween) { const tw = this.tween, u = clamp((now - tw.t0) / tw.ms, 0, 1), e = ease(u); for (const k of ['tx', 'ty', 'tz', 'az', 'pol', 'dist']) this.rig[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e; if (u >= 1) this.tween = null; busy = true; }
      else if (Math.abs(this.vel.az) > 0.0004 && !this.wrap.classList.contains('grab')) { this.rig.az += this.vel.az; this.vel.az *= 0.9; busy = true; }
      const anim = !reduced();
      if (this.shadowUntil) { this.r.shadowMap.needsUpdate = true; busy = true; if (now > this.shadowUntil) this.shadowUntil = 0; }
      // Bögen wachsen, Züge fahren
      for (const a of this.arcs.values()) {
        const u = anim ? clamp((now - a.t0) / a.dur, 0, 1) : 1; const cnt = Math.floor(a.total * ease(u) / a.per) * a.per;
        if (a.cnt !== cnt) { a.mesh.geometry.setDrawRange(0, u >= 1 ? a.total : cnt); a.cnt = cnt; busy = true; }
        if (anim && u >= 1 && !a.dim) { const cyc = 2600 + a.d * 500; const tt = ((now - a.t0 - a.dur) % cyc) / (cyc * .62); if (tt <= 1) { a.train.visible = true; a.curve.getPoint(ease(tt), a.train.position); const s = Math.sin(Math.PI * tt); a.train.scale.setScalar(.4 + .6 * Math.min(1, s * 3)); } else a.train.visible = false; busy = true; }
      }
      // Nadeln pulsieren
      const ts = now / 1000;
      for (const p of this.pins.values()) {
        const sc = p.dim ? 0.62 : p.on ? 1.25 : 1; p.cur = p.cur == null ? sc : p.cur + (sc - p.cur) * 0.14; if (!this.introT) p.g.scale.setScalar(p.cur);
        p.head.material.emissiveIntensity = p.dim ? 0.05 : 0.3; p.head.material.color.copy(p.dim ? this.accentDim : this.accent);
        const pulse = (r, off) => { const u = anim ? ((ts * 0.42 + p.ph * 0.31 + off) % 1) : 0.3; const s = 1 + u * (p.on ? 5 : 3.2); r.scale.setScalar(s); r.material.opacity = p.dim ? 0 : (1 - u) * (1 - u) * 0.6; };
        pulse(p.ring, 0); pulse(p.ring2, 0.5);
      }
      for (const c of this.cities.values()) if (c.me) { const u = anim ? (ts * 0.6) % 1 : .4; c.halo.scale.setScalar(1 + u * 1.8); c.halo.material.opacity = (1 - u) * 0.7; }
      // Im Leerlauf reicht die halbe Bildrate
      this.skip = !this.skip; if (!busy && this.skip) return;
      // Beim Wegscrollen legt sich die Karte etwas flacher: Tiefe, die am Scrollen hängt
      let rig = this.rig;
      if (anim && !this.active) { const top = this.wrap.getBoundingClientRect().top, sp = clamp((70 - top) / (this.H || 1), 0, 1); if (sp !== this.sp) { this.sp = sp; } if (sp > 0) rig = Object.assign({}, this.rig, { pol: Math.min(1.25, this.rig.pol + sp * 0.42), ty: this.rig.ty + sp * 0.5 }); }
      this.applyRig(rig); this.r.render(this.scene, this.cam);
      const v = this.v || (this.v = new T.Vector3());
      this.labels.layout((lon, lat, h) => { v.set(X(lon), h, Z(lat)).project(this.cam); return { x: (v.x * .5 + .5) * this.W, y: (-v.y * .5 + .5) * this.H, ok: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; }, this.W, this.H);
    }
    destroy() { this.stop(); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.onVis); window.removeEventListener('scroll', this.onScroll); this.cv.remove(); try { this.r.dispose(); } catch (_) { } }
  }

  /* ---------- flache Ersatzkarte (SVG) */
  class FlatView {
    constructor(host, wrap, labels) {
      this.wrap = wrap; this.labels = labels; this.vb = [0, 0, 6.3, 8.5];
      const sx = lon => (lon - 5.55) * KX, sy = lat => 55.25 - lat; this.sx = sx; this.sy = sy;
      const ring = r => { let d = ''; for (let i = 0; i < r.length; i += 2) d += (i ? 'L' : 'M') + sx(r[i] / GEO.q).toFixed(3) + ',' + sy(r[i + 1] / GEO.q).toFixed(3); return d + 'Z'; };
      const land = GEO.outline.map(ring).join('');
      const lay = GEO.layers.map((l, i) => `<path class="fl-l" style="opacity:${0.5 + i * 0.16}" fill-rule="evenodd" d="${l.map(p => p.map(ring).join('')).join('')}"/>`).join('');
      const nb = GEO.nb.map(l => { let d = ''; for (let i = 0; i < l.length; i += 2) d += (i ? 'L' : 'M') + sx(l[i] / 100).toFixed(2) + ',' + sy(l[i + 1] / 100).toFixed(2); return d; }).join('');
      const line = this.line = p => p.map((q, i) => (i ? 'L' : 'M') + sx(q[0]).toFixed(3) + ',' + sy(q[1]).toFixed(3)).join('');
      const net = RAIL.net(D.P.map(p => p.id)).filter(Boolean).map(line).join(''), road = ROAD.net(D.P.map(p => p.id)).filter(Boolean).map(line).join('');
      const el = this.el = document.createElement('div'); el.className = 'map-flat';
      el.innerHTML = `<svg viewBox="${this.vb.join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><filter id="flsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="-.03" dy=".06" stdDeviation=".07" flood-color="#25344a" flood-opacity=".22"/></filter><clipPath id="flclip"><rect x="-1" y="-.6" width="8.3" height="9.7"/></clipPath></defs><path class="fl-nb" d="${nb}" clip-path="url(#flclip)"/><path class="fl-base" d="${land}" filter="url(#flsh)"/>${lay}<path class="fl-net" d="${net}"/><path class="fl-road" d="${road}"/><g class="fl-arcs"></g><g class="fl-dots"></g></svg>`;
      wrap.appendChild(el); this.svg = el.firstChild; this.gA = el.querySelector('.fl-arcs'); this.gD = el.querySelector('.fl-dots');
      this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(wrap);
    }
    setState(m) {
      this.m = m; this.el.classList.toggle('car', m.net === 'road');
      this.gA.innerHTML = m.arcs.filter(a => a.path).map((a, i) => `<path class="fl-arc${a.dim ? ' dim' : ''}" pathLength="1" style="stroke:${TCOL[tclass(a.t)]};animation-delay:${i * 70}ms" d="${this.line(a.path)}"/>`).join('');
      const dots = []; for (const [k, c] of Object.entries(D.CITY)) { const me = m.cityLabels.some(l => l.key === k && l.me); dots.push(`<circle class="fl-city${me ? ' me' : ''}" cx="${this.sx(c[2])}" cy="${this.sy(c[1])}" r="${me ? .085 : .055}"/>`); }
      for (const p of D.P) { const on = m.place && m.place.id === p.id, dim = m.place && !on; dots.push(`<circle class="fl-pulse${dim ? ' dim' : ''}" cx="${this.sx(p.lon)}" cy="${this.sy(p.lat)}" r=".1"/><circle class="fl-place${on ? ' on' : ''}${dim ? ' dim' : ''}" cx="${this.sx(p.lon)}" cy="${this.sy(p.lat)}" r="${on ? .11 : .085}"/>`); }
      this.gD.innerHTML = dots.join('');
      this.labels.sync(m, () => 1); this.layout();
    }
    layout() {
      const W = this.wrap.clientWidth, H = this.wrap.clientHeight; if (!W || !H) return; const [, , vw, vh] = this.vb; const s = Math.min(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      this.labels.layout((lon, lat, h) => ({ x: ox + this.sx(lon) * s, y: oy + this.sy(lat) * s - (h === 1 ? 6 : 0), ok: true }), W, H);
    }
    setActive() { } reset() { } zoom() { } resize() { this.layout(); }
    destroy() { this.ro.disconnect(); this.el.remove(); }
  }

  /* ---------- öffentliche Hülle */
  function create(host, opts) {
    const wrap = host.querySelector('.map-stage'), labRoot = host.querySelector('.map-labels');
    const labels = new Labels(labRoot, id => opts.onPlace(id));
    let view = null, state = { who: '', place: null, mode: opts.mode || 'rail' }, flat = false;
    const useFlat = () => { if (view) view.destroy(); flat = true; host.classList.remove('is-gl', 'is-active'); const hint = host.querySelector('.map-hint'); if (hint) hint.textContent = ''; host.classList.add('is-flat'); view = new FlatView(host, wrap, labels); view.setState(model(state)); };
    const noGL = /[?&]nogl\b/.test(location.search) || !window.THREE || !window.WebGLRenderingContext;
    if (noGL) useFlat(); else {
      try { view = new GLView(host, wrap, labels, { onLost: () => useFlat(), noIntro: opts.noIntro }); view.setState(model(state)); host.classList.add('is-gl'); }
      catch (e) { if (view && view.destroy) try { view.destroy(); } catch (_) { } view = null; useFlat(); }
    }
    return {
      setState(s) { state = Object.assign({}, state, s); view.setState(model(state)); },
      setActive(on) { view.setActive(on); host.classList.toggle('is-active', on); },
      zoom(f) { view.zoom(f); }, reset() { view.reset(); }, isFlat: () => flat,
      _view: () => view, _loseContext() { const g = view.r && view.r.getContext(); const ex = g && g.getExtension('WEBGL_lose_context'); if (ex) ex.loseContext(); }
    };
  }
  window.R27Map = { create, tclass, fmtH, TCOL };
})();
