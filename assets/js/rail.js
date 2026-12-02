/* Reunion 2027: Bahnstrecken für die Karte.
   Jede Strecke läuft über die wichtigsten Zwischenbahnhöfe der üblichen Verbindung.
   Der Verlauf ist nachgezeichnet, nicht gleisgenau. Koordinaten: [Länge, Breite]. */
(function () {
  'use strict';
  const N = {
    B: [13.40, 52.52], WIT: [12.65, 51.87], BTF: [12.32, 51.62], HAL: [11.99, 51.48], SEV: [11.96, 51.40], KAR: [11.65, 51.27],
    E: [11.03, 50.98], GTH: [10.71, 50.94], EIS: [10.32, 50.975], WEI: [11.33, 50.98], APO: [11.51, 51.02], KOS: [11.72, 51.13], NAU: [11.81, 51.15],
    WSF: [11.97, 51.20], MER: [12.00, 51.36], MAR: [12.22, 51.30], L: [12.37, 51.34], RIE: [13.29, 51.31], D: [13.74, 51.05],
    F: [8.68, 50.11], HAN: [8.93, 50.12], GEL: [9.19, 50.20], SLU: [9.53, 50.35], FUL: [9.68, 50.55], HEF: [9.71, 50.87], BEB: [9.80, 50.97], GER: [10.06, 50.96],
    K: [6.96, 50.94], SIE: [7.20, 50.79], MON: [7.83, 50.44], LIM: [8.10, 50.38], FFH: [8.57, 50.05],
    T: [9.06, 48.52], REU: [9.21, 48.50], PLO: [9.42, 48.71], S: [9.18, 48.78], VAI: [8.96, 48.95], MA: [8.47, 49.48], BIB: [8.45, 49.69],
    HD: [8.69, 49.41], DA: [8.63, 49.87], BEN: [8.62, 49.68], WHM: [8.67, 49.55], BRU: [8.59, 49.12], HAG: [7.46, 51.36], WUP: [7.15, 51.26],
    Bo: [7.22, 51.48], Do: [7.47, 51.51], HAM: [7.81, 51.68], SOE: [8.10, 51.57], PAD: [8.74, 51.71], WAR: [9.14, 51.49], KS: [9.45, 51.31], MEL: [9.55, 51.13]
  };
  const F_EIS = ['F', 'HAN', 'GEL', 'SLU', 'FUL', 'HEF', 'BEB', 'GER', 'EIS'];
  const TO_EIS = {
    B: ['B', 'WIT', 'BTF', 'HAL', 'SEV', 'KAR', 'E', 'GTH', 'EIS'],
    L: ['L', 'SEV', 'KAR', 'E', 'GTH', 'EIS'],
    D: ['D', 'RIE', 'L', 'SEV', 'KAR', 'E', 'GTH', 'EIS'],
    E: ['E', 'GTH', 'EIS'],
    F: F_EIS,
    K: ['K', 'SIE', 'MON', 'LIM', 'FFH'].concat(F_EIS),
    T: ['T', 'REU', 'PLO', 'S', 'VAI', 'MA', 'BIB'].concat(F_EIS),
    Do: ['Do', 'HAM', 'SOE', 'PAD', 'WAR', 'KS', 'MEL', 'BEB', 'GER', 'EIS']
  };
  TO_EIS.Bo = ['Bo'].concat(TO_EIS.Do);
  const west = k => TO_EIS[k].concat(['GTH', 'E']);
  const F_HD = ['DA', 'BEN', 'WHM', 'HD'], KRM = ['K', 'SIE', 'MON', 'LIM', 'FFH', 'BIB', 'MA', 'HD'];
  const east = k => TO_EIS[k].concat(['GER', 'BEB', 'HEF', 'FUL', 'SLU', 'GEL', 'HAN', 'F'], F_HD);
  const ROUTES = {
    eis: TO_EIS,
    wei: {
      B: ['B', 'WIT', 'BTF', 'HAL', 'SEV', 'KAR', 'E', 'WEI'], L: ['L', 'MAR', 'WSF', 'NAU', 'KOS', 'APO', 'WEI'], D: ['D', 'RIE', 'L', 'MAR', 'WSF', 'NAU', 'KOS', 'APO', 'WEI'], E: ['E', 'WEI'],
      F: west('F').concat(['WEI']), K: west('K').concat(['WEI']), T: west('T').concat(['WEI']), Do: west('Do').concat(['WEI']), Bo: west('Bo').concat(['WEI'])
    },
    hei: { F: ['F'].concat(F_HD), K: KRM, Do: ['Do', 'HAG', 'WUP'].concat(KRM), Bo: ['Bo', 'Do', 'HAG', 'WUP'].concat(KRM), T: ['T', 'REU', 'PLO', 'S', 'VAI', 'BRU', 'HD'], E: east('E'), B: east('B'), L: east('L'), D: east('D') },
    nau: {
      B: ['B', 'WIT', 'BTF', 'HAL', 'MER', 'WSF', 'NAU'], L: ['L', 'MAR', 'WSF', 'NAU'], D: ['D', 'RIE', 'L', 'MAR', 'WSF', 'NAU'], E: ['E', 'WEI', 'APO', 'KOS', 'NAU'],
      F: west('F').concat(['WEI', 'APO', 'KOS', 'NAU']), K: west('K').concat(['WEI', 'APO', 'KOS', 'NAU']), T: west('T').concat(['WEI', 'APO', 'KOS', 'NAU']), Do: west('Do').concat(['WEI', 'APO', 'KOS', 'NAU']), Bo: west('Bo').concat(['WEI', 'APO', 'KOS', 'NAU'])
    }
  };
  /* Weiche Linie durch alle Punkte (Catmull-Rom), als Liste von [Länge, Breite] */
  function smooth(pts, per) {
    if (pts.length < 3) per = Math.max(per, 6);
    const out = [], n = pts.length, g = i => pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      for (let s = 0; s < per; s++) {
        const t = s / per, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(pts[n - 1].slice());
    return out;
  }
  const cache = new Map();
  /* Strecke von einer Heimatstadt (Kennung wie in CITY) zu einem Ort */
  function path(cityKey, placeId) {
    const k = cityKey + '>' + placeId; if (cache.has(k)) return cache.get(k);
    const r = (ROUTES[placeId] || {})[cityKey]; const p = r ? smooth(r.map(x => N[x]), 5) : null;
    cache.set(k, p); return p;
  }
  /* Das ganze Netz: alle Strecken zu den aktiven Orten */
  function net(placeIds) { const out = []; for (const id of placeIds) for (const c of Object.keys(ROUTES[id] || {})) out.push(path(c, id)); return out; }
  window.R27RAIL = { path, net };

  /* Autobahnen und Bundesstraßen der schnellsten Autoroute laut OpenStreetMap-Routing.
     Nur grob nachgezeichnet, über die wichtigsten Kreuze und Anschlussstellen. */
  const RN = {
    B: [13.40, 52.52], BEL: [12.95, 52.22], COS: [12.35, 51.85], SKZ: [12.21, 51.40], RIP: [12.02, 51.22], NAX: [11.96, 51.07], EIB: [11.90, 50.97], HER: [11.86, 50.89],
    JEN: [11.58, 50.88], WEA: [11.30, 50.94], WEI: [11.33, 50.98], ERK: [10.96, 50.91], E: [11.03, 50.98], GTH: [10.70, 50.93], EIS: [10.32, 50.975],
    APO: [11.51, 51.03], BSU: [11.62, 51.09], NAU: [11.81, 51.15], WSF: [11.97, 51.20], LUE: [12.14, 51.26], L: [12.37, 51.34],
    LEU: [12.01, 51.31], QUE: [11.60, 51.39], SGH: [11.32, 51.43], ART: [11.28, 51.35], SOM: [11.11, 51.16],
    D: [13.74, 51.05], CHE: [12.92, 50.86], GLA: [12.55, 50.83], GER: [12.08, 50.87],
    F: [8.68, 50.11], GAM: [8.72, 50.45], REI: [8.86, 50.60], ALS: [9.27, 50.75], HAT: [9.58, 50.85], BHF: [9.71, 50.87], OBS: [10.02, 50.96],
    K: [6.96, 50.94], OLP: [7.85, 51.03], SIE: [8.02, 50.88], WET: [8.47, 50.57],
    Bo: [7.22, 51.48], Do: [7.47, 51.51], SOE: [8.10, 51.57], MAR: [8.85, 51.46], KS: [9.47, 51.30], HLI: [9.72, 51.20], SON: [9.92, 51.06], WOM: [10.03, 51.00],
    T: [9.06, 48.52], S: [9.18, 48.78], WKR: [9.30, 49.15], WUE: [9.86, 49.76], SW: [10.20, 50.05], MEI: [10.42, 50.57], BAR: [10.31, 50.80], SUH: [10.70, 50.63]
  };
  const A9 = ['B', 'BEL', 'COS', 'SKZ', 'RIP'], A4W = ['WEA', 'ERK', 'GTH', 'EIS'], A4E = ['GTH', 'ERK', 'WEA', 'WEI'], B87 = ['WEI', 'APO', 'BSU', 'NAU'];
  const W = { F: ['F', 'GAM', 'REI', 'ALS', 'HAT', 'BHF', 'OBS', 'EIS'], K: ['K', 'OLP', 'SIE', 'WET', 'REI', 'ALS', 'HAT', 'BHF', 'OBS', 'EIS'], Do: ['Do', 'SOE', 'MAR', 'KS', 'HLI', 'SON', 'WOM', 'EIS'] }; W.Bo = ['Bo'].concat(W.Do);
  const TW = ['T', 'S', 'WKR', 'WUE', 'SW', 'MEI'];
  const ROADS = {
    eis: { B: A9.concat(['NAX', 'EIB', 'HER', 'JEN']).concat(A4W), L: ['L', 'LEU', 'QUE', 'SGH', 'ART', 'SOM', 'E', 'GTH', 'EIS'], D: ['D', 'CHE', 'GLA', 'GER', 'HER', 'JEN'].concat(A4W), E: ['E', 'GTH', 'EIS'],
      F: W.F, K: W.K, Do: W.Do, Bo: W.Bo, T: TW.concat(['BAR', 'EIS']) },
    wei: { B: A9.concat(['NAX', 'EIB', 'HER', 'JEN', 'WEA', 'WEI']), L: ['L', 'LUE', 'WSF', 'NAU', 'BSU', 'APO', 'WEI'], D: ['D', 'CHE', 'GLA', 'GER', 'HER', 'JEN', 'WEA', 'WEI'], E: ['E', 'WEI'],
      F: W.F.concat(A4E), K: W.K.concat(A4E), Do: W.Do.concat(A4E), Bo: W.Bo.concat(A4E), T: TW.concat(['SUH', 'ERK', 'WEA', 'WEI']) },
    nau: { B: A9.concat(['WSF', 'NAU']), L: ['L', 'LUE', 'WSF', 'NAU'], D: ['D', 'CHE', 'GLA', 'GER', 'HER', 'EIB', 'NAX', 'NAU'], E: ['E'].concat(B87),
      F: W.F.concat(A4E.slice(1), B87.slice(1)), K: W.K.concat(A4E.slice(1), B87.slice(1)), Do: W.Do.concat(A4E.slice(1), B87.slice(1)), Bo: W.Bo.concat(A4E.slice(1), B87.slice(1)), T: TW.concat(['SUH', 'ERK', 'WEA', 'WEI'], B87.slice(1)) }
  };
  const rcache = new Map();
  function rpath(cityKey, placeId) {
    const k = cityKey + '>' + placeId; if (rcache.has(k)) return rcache.get(k);
    const r = (ROADS[placeId] || {})[cityKey]; const p = r ? smooth(r.map(x => RN[x]), 5) : null;
    rcache.set(k, p); return p;
  }
  function rnet(placeIds) { const out = []; for (const id of placeIds) for (const c of Object.keys(ROADS[id] || {})) out.push(rpath(c, id)); return out; }
  window.R27ROAD = { path: rpath, net: rnet };
})();
