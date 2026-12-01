// Pruebas del motor (sin dependencias): node tests/engine.test.cjs
const E = require('../engine.js');
const assert = (c, m) => { if (!c) { console.error('FALLA:', m); process.exitCode = 1; } else console.log('ok -', m); };
const R = E.RULES;

// Bots que juegan "bien" de forma legal para construir registros válidos.
function botMemory(seed) { const L = E.memoryLayout(seed), ev = []; let t = 500; const pos = {}; L.forEach((v, i) => (pos[v] = pos[v] || []).push(i));
  Object.values(pos).forEach(([a, b]) => { ev.push([t, a]); t += 300; ev.push([t, b]); t += 300; }); return ev; }
function botCatch(seed) { const items = E.catchItems(seed), C = R.catch, n = C.durMs / C.tickMs, res = {}, track = []; let x = C.startX;
  for (let k = 0; k <= n; k++) { const t = k * C.tickMs; const tgt = items.find((it) => !res[it.id] && !it.trap && it.t0 <= t && E.itemY(it, t) < C.bandBot);
    if (tgt) { const step = (C.speed * C.tickMs) / 1000; x += Math.max(-step, Math.min(step, tgt.x - x)); } x = Math.max(C.minX, Math.min(C.maxX, x)); x = Math.round(x * 10) / 10;
    track.push(x); E.catchTick(items, res, k, x); } return track; }
function botVelitas(seed, react = 350, gap = 150) { // jugador atento: reacciona y solo toca las apagadas
  const V = R.velitas, G = E.gusts(seed), lit = Array(V.candles).fill(true), outAt = Array(V.candles).fill(0), ev = []; let gi = 0, last = -1e9;
  for (let t = 0; t < V.durMs; t += 10) { while (gi < G.length && G[gi].t <= t) { G[gi].cs.forEach((c) => { if (lit[c]) { lit[c] = false; outAt[c] = G[gi].t; } }); gi++; }
    if (t - last < gap) continue; const c = lit.findIndex((l, i) => !l && t - outAt[i] >= react); if (c >= 0) { ev.push([t, c]); lit[c] = true; last = t; } }
  return ev; }
function botMaze(seed) { const m = E.maze(seed), D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const path = (from, to, blockE) => { const prev = {}, q = [from], key = (p) => p.join(','); prev[key(from)] = null;
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; if (x === to[0] && y === to[1]) break; D.forEach(([dx, dy], d) => { const n = [x + dx, y + dy], c = m.grid[n[1]][n[0]]; if (c !== '#' && !(blockE && c === 'E') && !(key(n) in prev)) { prev[key(n)] = [x, y, d]; q.push(n); } }); }
    const dirs = []; let p = to; while (prev[key(p)]) { const [px, py, d] = prev[key(p)]; dirs.unshift(d); p = [px, py]; } return dirs; };
  const dirs = path(m.start, m.star, true).concat(path(m.star, m.exit, false)); return dirs.map((d, i) => [300 + i * 120, d]); }
function botQuiz(seed) { return E.quiz(seed).map((q, i) => [i, q.correct, 2500]); }
const play = (seed) => ({ version: E.VERSION, floors: [botMemory(seed), botCatch(seed), botVelitas(seed), botMaze(seed), botQuiz(seed)] });

for (const seed of [1, 42, 123456789, 0xdeadbeef, 7777, ...Array.from({ length: 300 }, (_, i) => 1000 + i * 7919)]) {
  const r = E.score(seed, play(seed)); assert(r.valid, `semilla ${seed}: partida legal válida (${r.reason || r.total} pts, ${r.activeMs} ms)`);
  assert(JSON.stringify(E.generate(seed)) === JSON.stringify(E.generate(seed)), `semilla ${seed}: generación determinista`);
}
// Laberintos distintos por semilla
const ms = new Set([1, 2, 3, 4, 5].map((s) => E.maze(s).grid.join('')));
assert(ms.size === 5, 'cada semilla genera un laberinto distinto');
// Trampas
const s = 42, base = play(s);
const tamper = (f, fn, why) => { const l = JSON.parse(JSON.stringify(base)); fn(l.floors[f]); const r = E.score(s, l); assert(!r.valid, `rechaza: ${why} (${r.reason})`); };
tamper(0, (ev) => ev.forEach((e, i) => (e[0] = i * 10)), 'memoria demasiado rápida');
tamper(0, (ev) => ev.pop(), 'memoria sin terminar');
tamper(1, (tr) => { tr[100] = tr[99] + 80; }, 'teletransporte en el piso 2');
tamper(2, (ev) => ev.forEach((e, i) => (e[0] = i * 5)), 'toques de bot en velitas');
tamper(3, (ev) => ev.forEach((e, i) => (e[0] = i * 20)), 'laberinto a velocidad de bot');
tamper(3, (ev) => { ev[0][1] = (ev[0][1] + 2) % 4; }, 'atravesar paredes del laberinto');
tamper(4, (ev) => { ev[0][2] = 100; }, 'responder en 0,1 s');
assert(!E.score(s, { ...base, version: 'otra' }).valid, 'rechaza versión distinta del motor');
// Fallar en el quiz da menos puntos
const wrong = JSON.parse(JSON.stringify(base)); wrong.floors[4] = E.quiz(s).map((q, i) => [i, (q.correct + 1) % 4, 2500]);
assert(E.score(s, wrong).total < E.score(s, base).total, 'responder mal resta puntos');

// Equilibrio del piso 3: tocar a ciegas no debe rendir más que jugar atento.
{ const V = R.velitas; let blind = 0, skilled = 0; const N = 200;
  for (let sd = 1; sd <= N; sd++) { const G = E.gusts(sd), lit = Array(9).fill(true); let gi = 0, lock = -1, k = 0; const ev = [];
    for (let t = 300; t < V.durMs; t += 250) { if (t < lock) continue; while (gi < G.length && G[gi].t <= t) { G[gi].cs.forEach((c) => (lit[c] = false)); gi++; } const c = (k++ * 4 + sd) % 9; ev.push([t, c]); if (lit[c]) lock = t + V.lockMs; else lit[c] = true; }
    blind += E.scoreFloor(2, sd, ev).points; skilled += E.scoreFloor(2, sd, botVelitas(sd)).points; }
  console.log(`  piso 3 promedio: atento ${Math.round(skilled / N)} vs a ciegas ${Math.round(blind / N)}`);
  assert(skilled > blind * 1.3, 'velitas: jugar atento rinde claramente más que tocar a ciegas'); }
{ const sum = [0, 0, 0, 0, 0]; for (let sd = 1; sd <= 100; sd++) E.score(sd, play(sd)).floors.forEach((f, i) => (sum[i] += f.points));
  console.log('  promedio por piso (buen jugador simulado): ' + sum.map((x) => Math.round(x / 100)).join(' | ')); }
