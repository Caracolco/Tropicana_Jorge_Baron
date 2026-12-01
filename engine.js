/*
 * Motor DETERMINISTA de «La Patadita de la Suerte — Misión Aguinaldos».
 * Lo usan el navegador (para jugar y mostrar el puntaje) y el servidor (para RECALCULARLO).
 * El cliente nunca envía su puntaje: envía la semilla recibida del servidor y el registro de acciones;
 * `score(seed, log)` reproduce cada piso con las mismas reglas y devuelve el puntaje o el motivo del rechazo.
 * Sin dependencias. Funciona como <script> (window.AguinaldosEngine) y como módulo CommonJS.
 */
(function (root) {
  'use strict';
  const VERSION = 'aguinaldos-2026.12-v1';
  const R = {
    floor: 100, allFloors: 200, maxEvents: 3000,
    memory: { cards: 16, pair: 30, miss: -5, lockMs: 800, minFlipMs: 60, bonusMax: 100, bonusPerSec: 2 },
    catch: { durMs: 25000, tickMs: 50, good: 15, trap: -20, bandTop: 372, bandBot: 432, reach: 28, speed: 280, minX: 20, maxX: 340, startX: 180 },
    velitas: { durMs: 25000, candles: 9, relight: 8, wrongTap: -20, lockMs: 700, endPerLit: 5, minTapMs: 30 },
    maze: { size: 13, loops: 8, star: 50, bonusMax: 200, bonusPerSec: 3, minStepMs: 55, maxMs: 300000 },
    quiz: { n: 5, ms: 10000, ok: 40, bad: -10, bonusPerSec: 3, minMs: 350 }
  };

  // ---------- azar reproducible ----------
  function mix(seed, k) { let h = (seed >>> 0) ^ Math.imul(k + 1, 0x9E3779B1); h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B); h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35); return (h ^ (h >>> 16)) >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  // ---------- banco de preguntas (piso 5) ----------
  // La primera opción es la correcta; el orden mostrado se baraja con la semilla.
  const QBANK = [
    ['¿Qué día se empieza a rezar la Novena de Aguinaldos?', ['16 de diciembre', '7 de diciembre', '15 de diciembre', '24 de diciembre']],
    ['La Noche de las Velitas es la víspera de la fiesta de…', ['La Inmaculada Concepción', 'San José', 'Los Reyes Magos', 'Santa Lucía']],
    ['¿Quién agregó los «gozos» a la Novena de Aguinaldos a comienzos del siglo XX?', ['La Madre María Ignacia', 'Fray Fernando de Jesús Larrea', 'Rafael Pombo', 'José Asunción Silva']],
    ['¿Quién escribió la Novena de Aguinaldos original en el siglo XVIII?', ['Fray Fernando de Jesús Larrea', 'La Madre María Ignacia', 'Rafael Pombo', 'Jorge Isaacs']],
    ['En el aguinaldo «Sí y no», ¿qué está prohibido?', ['Decir «sí» o «no»', 'Reírse', 'Dar regalos', 'Hablar en voz alta']],
    ['Las gaitas de la cumbia son dos: la gaita hembra y la gaita…', ['Macho', 'Mayor', 'Tenor', 'Menor']],
    ['¿Cuál de estos tambores NO es tradicional de la cumbia colombiana?', ['El bongó', 'El tambor alegre', 'El llamador', 'La tambora']],
    ['¿En qué ciudad se celebra el Festival de la Leyenda Vallenata?', ['Valledupar', 'Barranquilla', 'Santa Marta', 'Riohacha']],
    ['¿Qué ciudad celebra su gran feria entre el 25 y el 30 de diciembre?', ['Cali', 'Manizales', 'Medellín', 'Cartagena']],
    ['¿Qué carnaval se celebra en Pasto a comienzos de enero?', ['Negros y Blancos', 'Carnaval del Diablo', 'Feria de las Flores', 'Carnaval de Barranquilla']],
    ['¿Qué ciudad es famosa por su alumbrado navideño sobre el río?', ['Medellín', 'Bucaramanga', 'Pereira', 'Tunja']],
    ['¿Qué se celebra en Colombia el 28 de diciembre?', ['El Día de los Inocentes', 'El Día de las Velitas', 'La Nochebuena', 'El Día de Reyes']],
    ['¿Quién compuso «El año viejo» («Yo no olvido el año viejo»)?', ['Crescencio Salcedo', 'Lucho Bermúdez', 'Pacho Galán', 'Rafael Escalona']],
    ['¿En qué municipio nació el maestro Lucho Bermúdez?', ['El Carmen de Bolívar', 'Barranquilla', 'Cartagena', 'Montería']],
    ['¿Qué ritmo creó el maestro Pacho Galán?', ['El merecumbé', 'El porro', 'El chandé', 'El fandango']],
    ['Los tres instrumentos tradicionales del vallenato son el acordeón, la caja y…', ['La guacharaca', 'La gaita', 'La marimba', 'El tiple']],
    ['¿Qué endulzante le da su color oscuro a la natilla tradicional?', ['La panela', 'El chocolate', 'El café', 'La canela']],
    ['¿En qué año la UNESCO proclamó el Carnaval de Barranquilla Obra Maestra del Patrimonio Oral e Inmaterial?', ['2003', '1998', '2010', '2015']],
    ['¿Qué cantante popularizó «La rebelión (No le pegue a la negra)»?', ['Joe Arroyo', 'Diomedes Díaz', 'Carlos Vives', 'Rodolfo Aicardi']],
    ['¿Cómo se llama la orquesta de Julio Ernesto «Fruko» Estrada?', ['Fruko y sus Tesos', 'Los Corraleros de Majagual', 'La Sonora Dinamita', 'Los Hispanos']],
    ['Rodolfo Aicardi fue la voz más recordada de…', ['Los Hispanos', 'Los Graduados', 'Los Black Stars', 'Los Melódicos']],
    ['Gustavo «El Loko» Quintero fue vocalista de…', ['Los Graduados', 'Los Hispanos', 'Fruko y sus Tesos', 'Grupo Niche']],
    ['¿Quién fundó el Grupo Niche?', ['Jairo Varela', 'Alexis Lozano', 'Joe Arroyo', 'Willie Colón']],
    ['¿En qué ciudad se celebra el Festival Folclórico y Reinado Nacional del Bambuco?', ['Neiva', 'Ibagué', 'Popayán', 'Tunja']]
  ];

  // ---------- generación de cada piso ----------
  function memoryLayout(seed) { const r = rng(mix(seed, 1)); const a = []; for (let i = 0; i < R.memory.cards / 2; i++) a.push(i, i); return shuffle(a, r); }

  function catchItems(seed) {
    const r = rng(mix(seed, 2)), items = []; let t = 300, id = 0;
    while (t < R.catch.durMs - 600) {
      const k = t / 1000;
      items.push({ id: id++, t0: t, x: Math.round(20 + r() * 320), v: Math.round(140 + r() * 110 + k * 7), trap: r() < 0.4, k: (r() * 8) | 0 });
      t += Math.round(Math.max(260, 560 - k * 12) * (0.7 + r() * 0.6));
    }
    return items;
  }
  function itemY(it, t) { return 30 + (it.v * (t - it.t0)) / 1000; }

  function gusts(seed) {
    const r = rng(mix(seed, 3)), g = []; let t = 900;
    while (t < R.velitas.durMs) {
      const k = t / 1000; const n = k > 16 && r() < 0.35 ? 3 : k > 8 && r() < 0.45 ? 2 : 1; const cs = [];
      for (let i = 0; i < n; i++) cs.push((r() * R.velitas.candles) | 0);
      g.push({ t, cs }); t += Math.round(Math.max(330, 1050 - k * 32) * (0.7 + r() * 0.6));
    }
    return g;
  }

  function maze(seed) {
    const r = rng(mix(seed, 4)), N = R.maze.size, g = [];
    for (let y = 0; y < N; y++) { g.push([]); for (let x = 0; x < N; x++) g[y].push('#'); }
    const st = [[1, 1]]; g[1][1] = '.'; const D2 = [[0, -2], [2, 0], [0, 2], [-2, 0]];
    while (st.length) {
      const c = st[st.length - 1], x = c[0], y = c[1];
      const opts = D2.filter(function (d) { const nx = x + d[0], ny = y + d[1]; return nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && g[ny][nx] === '#'; });
      if (!opts.length) { st.pop(); continue; }
      const d = opts[(r() * opts.length) | 0]; g[y + d[1] / 2][x + d[0] / 2] = '.'; g[y + d[1]][x + d[0]] = '.'; st.push([x + d[0], y + d[1]]);
    }
    let loops = 0, guard = 0;
    while (loops < R.maze.loops && guard++ < 800) {
      const x = 1 + ((r() * (N - 2)) | 0), y = 1 + ((r() * (N - 2)) | 0); if (g[y][x] !== '#') continue;
      const h = g[y][x - 1] === '.' && g[y][x + 1] === '.' && g[y - 1][x] === '#' && g[y + 1][x] === '#';
      const v = g[y - 1][x] === '.' && g[y + 1][x] === '.' && g[y][x - 1] === '#' && g[y][x + 1] === '#';
      if (h || v) { g[y][x] = '.'; loops++; }
    }
    function dist(sx, sy, bx, by) {
      const d = g.map(function (row) { return row.map(function () { return -1; }); }); const q = [[sx, sy]]; d[sy][sx] = 0;
      for (let i = 0; i < q.length; i++) { const x = q[i][0], y = q[i][1]; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (s) { const nx = x + s[0], ny = y + s[1]; if (g[ny][nx] !== '#' && d[ny][nx] < 0 && !(nx === bx && ny === by)) { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); } }); }
      return d;
    }
    const d0 = dist(1, 1); let star = [1, 1], best = -1;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (d0[y][x] > best) { best = d0[y][x]; star = [x, y]; }
    // Salida: lejos de la estrella y del inicio, sin cortar nunca el camino inicio → estrella.
    const ds = dist(star[0], star[1]), cands = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (d0[y][x] < 4 || (x === star[0] && y === star[1])) continue; cands.push([ds[y][x] + d0[y][x] * 0.5, x, y]); }
    cands.sort(function (a, b) { return b[0] - a[0] || a[2] - b[2] || a[1] - b[1]; });
    let exit = null;
    for (let i = 0; i < cands.length && !exit; i++) { const x = cands[i][1], y = cands[i][2]; if (dist(1, 1, x, y)[star[1]][star[0]] >= 0) exit = [x, y]; }
    g[star[1]][star[0]] = '*'; g[exit[1]][exit[0]] = 'E';
    return { grid: g.map(function (row) { return row.join(''); }), start: [1, 1], star: star, exit: exit };
  }

  function quiz(seed) {
    const r = rng(mix(seed, 5)); const idx = shuffle(QBANK.map(function (_, i) { return i; }), r).slice(0, R.quiz.n);
    return idx.map(function (i) { const q = QBANK[i]; const order = shuffle([0, 1, 2, 3], r); return { id: i, q: q[0], options: order.map(function (o) { return q[1][o]; }), correct: order.indexOf(0) }; });
  }

  function generate(seed) { return { seed: seed >>> 0, version: VERSION, memory: memoryLayout(seed), catch: catchItems(seed), gusts: gusts(seed), maze: maze(seed), quiz: quiz(seed) }; }

  // ---------- verificación y puntaje por piso ----------
  const ok = function (points, ms, parts) { return { valid: true, points: Math.max(0, points), ms: ms, parts: parts }; };
  const bad = function (reason) { return { valid: false, reason: reason, points: 0, ms: 0 }; };
  const nums = function (ev, n) { return Array.isArray(ev) && ev.length <= R.maxEvents && ev.every(function (e) { return Array.isArray(e) && e.length === n && e.every(function (v) { return typeof v === 'number' && isFinite(v); }); }); };

  function scoreMemory(seed, ev) {
    if (!nums(ev, 2)) return bad('format');
    const L = memoryLayout(seed), M = R.memory, matched = {}; let open = [], lock = -1, pts = 0, pairs = 0, done = null, last = -Infinity;
    for (let i = 0; i < ev.length; i++) {
      const t = ev[i][0], c = ev[i][1];
      if (t < 0 || t < last) return bad('order'); if (t - last < M.minFlipMs) return bad('too_fast'); last = t;
      if (done !== null) return bad('after_done');
      if (lock >= 0) { if (t < lock) return bad('locked'); open = []; lock = -1; }
      if (!(c >= 0 && c < M.cards && c === (c | 0)) || matched[c] || open.indexOf(c) >= 0) return bad('card');
      open.push(c);
      if (open.length === 2) {
        if (L[open[0]] === L[open[1]]) { matched[open[0]] = matched[open[1]] = 1; open = []; pairs++; pts += M.pair; if (pairs === M.cards / 2) done = t; }
        else { pts += M.miss; lock = t + M.lockMs; }
      }
    }
    if (done === null) return bad('unfinished');
    const bonus = Math.max(0, M.bonusMax - Math.round((done / 1000) * M.bonusPerSec));
    return ok(R.floor + pts + bonus, done, { base: R.floor, actions: pts, bonus: bonus });
  }

  // Registro del piso 2: posición X de Jorge en cada tic de 50 ms (los choques se calculan en el tic).
  function catchTick(items, resolved, k, x) {
    const C = R.catch, t = k * C.tickMs; let pts = 0; const hits = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i]; if (resolved[it.id] || it.t0 > t) continue; const y = itemY(it, t);
      if (y > C.bandBot + 40) { resolved[it.id] = 'miss'; continue; }
      if (y >= C.bandTop && y <= C.bandBot && Math.abs(x - it.x) < C.reach) { resolved[it.id] = it.trap ? 'trap' : 'good'; pts += it.trap ? C.trap : C.good; hits.push(it); }
    }
    return { pts: pts, hits: hits };
  }
  function scoreCatch(seed, track) {
    const C = R.catch, n = C.durMs / C.tickMs;
    if (!Array.isArray(track) || track.length !== n + 1 || !track.every(function (v) { return typeof v === 'number' && isFinite(v); })) return bad('format');
    const items = catchItems(seed), resolved = {}; let pts = 0, prev = C.startX, good = 0, traps = 0;
    for (let k = 0; k <= n; k++) {
      const x = track[k]; if (x < C.minX || x > C.maxX) return bad('x');
      if (Math.abs(x - prev) > (C.speed * C.tickMs) / 1000 + 0.6) return bad('speed'); prev = x;
      const r = catchTick(items, resolved, k, x); pts += r.pts; r.hits.forEach(function (h) { if (h.trap) traps++; else good++; });
    }
    return ok(R.floor + pts, C.durMs, { base: R.floor, actions: pts, bonus: 0, good: good, traps: traps });
  }

  function scoreVelitas(seed, ev) {
    if (!nums(ev, 2)) return bad('format');
    const V = R.velitas, G = gusts(seed), lit = []; for (let i = 0; i < V.candles; i++) lit.push(true);
    let gi = 0, pts = 0, last = -Infinity, lock = -1;
    const blow = function (t) { while (gi < G.length && G[gi].t <= t) { G[gi].cs.forEach(function (c) { lit[c] = false; }); gi++; } };
    for (let i = 0; i < ev.length; i++) {
      const t = ev[i][0], c = ev[i][1];
      if (t < 0 || t > V.durMs || t < last) return bad('order'); if (t - last < V.minTapMs) return bad('too_fast'); last = t;
      if (!(c >= 0 && c < V.candles && c === (c | 0))) return bad('candle'); if (t < lock) return bad('locked');
      blow(t); if (lit[c]) { pts += V.wrongTap; lock = t + V.lockMs; } else { lit[c] = true; pts += V.relight; }
    }
    blow(V.durMs); const n = lit.filter(Boolean).length; const bonus = n * V.endPerLit;
    return ok(R.floor + pts + bonus, V.durMs, { base: R.floor, actions: pts, bonus: bonus, lit: n });
  }

  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  function scoreMaze(seed, ev) {
    if (!nums(ev, 2)) return bad('format');
    const Z = R.maze, m = maze(seed); let x = m.start[0], y = m.start[1], star = false, done = null, last = -Infinity, pts = 0;
    for (let i = 0; i < ev.length; i++) {
      const t = ev[i][0], d = ev[i][1];
      if (t < 0 || t < last || t > Z.maxMs) return bad('order'); if (t - last < Z.minStepMs) return bad('too_fast'); last = t;
      if (done !== null) return bad('after_done'); if (!(d >= 0 && d < 4 && d === (d | 0))) return bad('dir');
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1], c = m.grid[ny][nx];
      if (c === '#') return bad('wall');
      if (c === 'E' && !star) continue; // la salida sigue cerrada: no se mueve
      x = nx; y = ny; if (c === '*' && !star) { star = true; pts += Z.star; }
      if (c === 'E') done = t;
    }
    if (done === null) return bad('unfinished');
    const bonus = Math.max(0, Z.bonusMax - Math.round((done / 1000) * Z.bonusPerSec));
    return ok(R.floor + pts + bonus, done, { base: R.floor, actions: pts, bonus: bonus });
  }

  // Registro del piso 5: [índice de pregunta, opción elegida (-1 = se acabó el tiempo), ms usados]
  function scoreQuiz(seed, ev) {
    if (!nums(ev, 3) || ev.length !== R.quiz.n) return bad('format');
    const Q = R.quiz, qs = quiz(seed); let pts = 0, bonus = 0, ms = 0;
    for (let i = 0; i < ev.length; i++) {
      const qi = ev[i][0], o = ev[i][1], u = ev[i][2];
      if (qi !== i) return bad('order'); if (u > Q.ms + 500) return bad('too_long');
      if (o === -1) { if (u < Q.ms - 300) return bad('timeout'); pts += Q.bad; ms += Q.ms; continue; }
      if (!(o >= 0 && o < 4 && o === (o | 0))) return bad('option'); if (u < Q.minMs) return bad('too_fast');
      ms += u; if (o === qs[i].correct) { pts += Q.ok; bonus += Math.max(0, Math.round(((Q.ms - u) / 1000) * Q.bonusPerSec)); } else pts += Q.bad;
    }
    return ok(R.floor + pts + bonus, ms, { base: R.floor, actions: pts, bonus: bonus });
  }

  const FLOORS = [scoreMemory, scoreCatch, scoreVelitas, scoreMaze, scoreQuiz];
  function scoreFloor(f, seed, ev) { return FLOORS[f](seed >>> 0, ev); }

  /** Puntaje total verificado. log = { version, floors: [ev0..ev4] }. Desempate: menor tiempo activo (ms). */
  function score(seed, log) {
    if (!log || log.version !== VERSION || !Array.isArray(log.floors) || log.floors.length !== 5) return { valid: false, reason: 'format', total: 0 };
    const floors = []; let total = R.allFloors, ms = 0;
    for (let f = 0; f < 5; f++) { const r = scoreFloor(f, seed, log.floors[f]); if (!r.valid) return { valid: false, reason: 'piso' + (f + 1) + ':' + r.reason, total: 0 }; floors.push(r); total += r.points; ms += r.ms; }
    return { valid: true, total: total, activeMs: ms, floors: floors };
  }

  const api = { VERSION: VERSION, RULES: R, QBANK: QBANK, rng: rng, mix: mix, generate: generate, memoryLayout: memoryLayout, catchItems: catchItems, itemY: itemY, catchTick: catchTick, gusts: gusts, maze: maze, quiz: quiz, scoreFloor: scoreFloor, score: score };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AguinaldosEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
