'use strict';
/* =========================================================
   WŁADCY KRAIN — strategia turowa w przeglądarce
   PM MIKER STUDIO · „Pomysły zmieniam w kod”
   Zapis gry: localStorage przeglądarki (wyczyszczenie danych
   przeglądania = start od zera).
   ========================================================= */

const $ = s => document.querySelector(s);
const SAVE_KEY = 'wladcy_krain_save_v1';
const W = 36, H = 28, TS = 40, BW = 11, BH = 9;
const T = { GRASS: 0, ROAD: 1, FOREST: 2, SWAMP: 3, SAND: 4, WATER: 5, MOUNT: 6 };
const TCOST = [100, 70, 150, 175, 125, Infinity, Infinity];
const TNAME = ['Łąka', 'Droga', 'Las', 'Bagno', 'Piasek', 'Woda', 'Góry'];
const RES = { gold: { n: 'Złoto', i: '💰' }, wood: { n: 'Drewno', i: '🪵' }, ore: { n: 'Ruda', i: '🪨' }, gems: { n: 'Klejnoty', i: '💎' } };
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = Math.random;
const rnd = n => Math.floor(rng() * n);
const rr = (a, b) => a + rnd(b - a + 1);
const pick = a => a[rnd(a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= DANE ================= */
const UNITS = {
  pikinier: { n: 'Pikinier', p: 'Pikinierzy', i: '🔱', hp: 10, atk: 4, def: 5, min: 1, max: 3, spd: 4, cost: { gold: 60 }, grow: 14 },
  lucznik: { n: 'Łucznik', p: 'Łucznicy', i: '🏹', hp: 10, atk: 6, def: 3, min: 2, max: 3, spd: 4, shots: 12, cost: { gold: 100 }, grow: 9 },
  gryf: { n: 'Gryf', p: 'Gryfy', i: '🦅', hp: 25, atk: 8, def: 8, min: 3, max: 6, spd: 6, fly: 1, cost: { gold: 200 }, grow: 7 },
  mnich: { n: 'Mnich', p: 'Mnisi', i: '🧙', hp: 30, atk: 12, def: 7, min: 10, max: 12, spd: 5, shots: 12, cost: { gold: 400 }, grow: 4 },
  rycerz: { n: 'Rycerz', p: 'Rycerze', i: '🏇', hp: 100, atk: 15, def: 15, min: 15, max: 25, spd: 7, cost: { gold: 1000 }, grow: 2 },
  aniol: { n: 'Anioł', p: 'Anioły', i: '👼', hp: 200, atk: 20, def: 20, min: 50, max: 50, spd: 12, fly: 1, cost: { gold: 3000, gems: 1 }, grow: 1 },
  szkielet: { n: 'Szkielet', p: 'Szkielety', i: '💀', hp: 6, atk: 5, def: 4, min: 1, max: 3, spd: 4 },
  zombie: { n: 'Zombie', p: 'Zombie', i: '🧟', hp: 20, atk: 5, def: 5, min: 2, max: 3, spd: 3 },
  upior: { n: 'Upiór', p: 'Upiory', i: '👻', hp: 18, atk: 7, def: 7, min: 3, max: 5, spd: 5, fly: 1 },
  wampir: { n: 'Wampir', p: 'Wampiry', i: '🧛', hp: 30, atk: 10, def: 9, min: 5, max: 8, spd: 6, fly: 1, drain: 1 },
  lisz: { n: 'Lisz', p: 'Lisze', i: '☠️', hp: 30, atk: 13, def: 10, min: 11, max: 13, spd: 6, shots: 12 },
  mroczny: { n: 'Mroczny rycerz', p: 'Mroczni rycerze', i: '♞', hp: 120, atk: 16, def: 16, min: 15, max: 30, spd: 7 },
  goblin: { n: 'Goblin', p: 'Gobliny', i: '👺', hp: 5, atk: 4, def: 2, min: 1, max: 2, spd: 5 },
  wilk: { n: 'Wilk', p: 'Wilki', i: '🐺', hp: 12, atk: 6, def: 4, min: 2, max: 4, spd: 7 },
  ork: { n: 'Ork', p: 'Orkowie', i: '👹', hp: 15, atk: 8, def: 4, min: 2, max: 5, spd: 4, shots: 10 },
  ogr: { n: 'Ogr', p: 'Ogry', i: '🦍', hp: 40, atk: 13, def: 7, min: 6, max: 12, spd: 4 },
  smok: { n: 'Smok', p: 'Smoki', i: '🐉', hp: 200, atk: 25, def: 25, min: 40, max: 50, spd: 11, fly: 1 },
};
for (const k in UNITS) { const u = UNITS[k]; u.k = k; u.aiv = u.hp * (u.min + u.max) / 2 * (1 + u.atk * .05) * (1 + u.def * .05) * (u.shots ? 1.3 : 1) * (u.fly ? 1.15 : 1); }

const SPELLS = {
  strzala: { n: 'Magiczna strzała', i: '✨', mana: 5, tg: 'enemy', dmg: p => 10 + 10 * p, d: p => `Zadaje ${10 + 10 * p} obrażeń jednemu oddziałowi.` },
  leczenie: { n: 'Uzdrowienie', i: '💚', mana: 6, tg: 'ally', d: p => `Przywraca ${20 + 10 * p} PŻ (może wskrzesić poległych w tej bitwie).` },
  blogo: { n: 'Błogosławieństwo', i: '🌟', mana: 5, tg: 'ally', d: () => 'Oddział zadaje maksymalne obrażenia +20% przez 3 rundy.' },
  przysp: { n: 'Przyspieszenie', i: '💨', mana: 6, tg: 'ally', d: () => '+3 do szybkości przez 3 rundy.' },
  blysk: { n: 'Błyskawica', i: '⚡', mana: 10, tg: 'enemy', dmg: p => 25 + 20 * p, d: p => `Zadaje ${25 + 20 * p} obrażeń jednemu oddziałowi.` },
  kula: { n: 'Kula ognia', i: '🔥', mana: 15, tg: 'area', dmg: p => 15 + 12 * p, d: p => `Zadaje ${15 + 12 * p} obrażeń w polu 3×3 (uwaga na swoich!).` },
};
const GUILD_SPELLS = [[], ['strzala', 'leczenie'], ['blogo', 'przysp', 'blysk'], ['kula']];

const ARTS = {
  miecz: { n: 'Miecz Odwagi', i: '🗡️', atk: 2 },
  tarcza: { n: 'Tarcza Strażnika', i: '🛡️', def: 2 },
  helm: { n: 'Hełm Mędrca', i: '⛑️', know: 2 },
  rozdzka: { n: 'Różdżka Mocy', i: '🪄', pow: 2 },
  buty: { n: 'Buty Wędrowca', i: '👢', mp: 400 },
  amulet: { n: 'Amulet Równowagi', i: '📿', atk: 1, def: 1, pow: 1, know: 1 },
  pierscien: { n: 'Pierścień Wojownika', i: '💍', atk: 1, def: 2 },
  korona: { n: 'Korona Króla Smoków', i: '👑', atk: 4, def: 4, pow: 2 },
};
const STATN = { atk: 'Atak', def: 'Obrona', pow: 'Moc', know: 'Wiedza' };
const STATI = { atk: '⚔️', def: '🛡️', pow: '🔮', know: '📘' };

const DIFF = [
  { n: 'Łatwy', mon: .7, en: .7, start: 10000, rush: 15 },
  { n: 'Normalny', mon: 1, en: 1, start: 7500, rush: 11 },
  { n: 'Trudny', mon: 1.3, en: 1.4, start: 5000, rush: 8 },
];
const HALL_INC = [500, 1000, 2000, 3000];
const BLD = {
  ratusz: { n: 'Ratusz', i: '🏛️', max: 3, cost: [{ gold: 2500, wood: 5 }, { gold: 5000, wood: 5, ore: 5 }, { gold: 10000, wood: 10, ore: 10, gems: 5 }], d: l => `Dochód ${HALL_INC[l]} zł dziennie.` },
  gildia: { n: 'Gildia Magów', i: '🔮', max: 3, cost: [{ gold: 2000, wood: 5, ore: 5 }, { gold: 2500, wood: 5, ore: 5, gems: 4 }, { gold: 4000, wood: 5, ore: 5, gems: 8 }], d: l => l ? 'Czary: ' + GUILD_SPELLS.slice(1, l + 1).flat().map(k => SPELLS[k].n).join(', ') + '. Odnawia manę.' : 'Uczy bohatera czarów i odnawia manę.' },
  targ: { n: 'Targowisko', i: '⚖️', max: 1, cost: [{ gold: 500, wood: 5 }], d: () => 'Handel surowcami.' },
  d_pikinier: { n: 'Koszary', unit: 'pikinier', max: 1, cost: [{ gold: 500, wood: 5 }] },
  d_lucznik: { n: 'Wieża łuczników', unit: 'lucznik', max: 1, cost: [{ gold: 1000, wood: 5, ore: 5 }], req: { d_pikinier: 1 } },
  d_gryf: { n: 'Gniazdo gryfów', unit: 'gryf', max: 1, cost: [{ gold: 2000, wood: 10 }], req: { d_lucznik: 1 } },
  d_mnich: { n: 'Klasztor', unit: 'mnich', max: 1, cost: [{ gold: 3000, wood: 5, ore: 5, gems: 2 }], req: { d_gryf: 1, gildia: 1 } },
  d_rycerz: { n: 'Stajnie rycerskie', unit: 'rycerz', max: 1, cost: [{ gold: 5000, wood: 10, ore: 10 }], req: { d_gryf: 1, ratusz: 1 } },
  d_aniol: { n: 'Portal Chwały', unit: 'aniol', max: 1, cost: [{ gold: 10000, wood: 10, ore: 10, gems: 10 }], req: { d_rycerz: 1, d_mnich: 1, ratusz: 2 } },
};
const BLD_ORDER = ['ratusz', 'gildia', 'targ', 'd_pikinier', 'd_lucznik', 'd_gryf', 'd_mnich', 'd_rycerz', 'd_aniol'];
const MINE = { wood: { n: 'Tartak', i: '🪓', inc: 2 }, ore: { n: 'Kopalnia rudy', i: '⛏️', inc: 2 }, gold: { n: 'Kopalnia złota', i: '🏦', inc: 1000 }, gems: { n: 'Kopalnia klejnotów', i: '💠', inc: 1 } };
const OBJI = { chest: '🧰', art: '🏺', shrine: '⛩️', well: '⛲', altar: '🗿', stone: '🔷' };

/* ================= STAN ================= */
let S = null;               // cały stan gry (zapisywany)
let objIndex = new Map();   // idx -> obiekt
let zone = new Set();       // pola w strefie kontroli potworów
let terrainCv = null;
let busy = false;
let preview = null;         // {path,tx,ty}
let cam = { x: 0, y: 0 };
let dirty = true;
let menuDiff = 1;

/* ================= POMOCNICZE ================= */
function rebuildIndex() {
  objIndex = new Map(); zone = new Set();
  for (const o of S.objs) objIndex.set(idx(o.x, o.y), o);
  for (const o of S.objs) if (o.type === 'mon') for (const [dx, dy] of DIRS8) { const x = o.x + dx, y = o.y + dy; if (inMap(x, y)) zone.add(idx(x, y)); }
}
const objAt = (x, y) => objIndex.get(idx(x, y));
function removeObj(o) { S.objs = S.objs.filter(q => q !== o); rebuildIndex(); }
const playerTown = () => S.objs.find(o => o.type === 'town' && o.home === 0);
const enemyTownObj = () => S.objs.find(o => o.type === 'town' && o.home === 1);
const ownedTowns = side => S.objs.filter(o => o.type === 'town' && o.owner === side);
function hs(h, k) { let v = h[k] || 0; for (const a of h.arts) v += ARTS[a][k] || 0; return v; }
const maxMp = h => 1500 + hs(h, 'mp');
const maxMana = h => hs(h, 'know') * 10;
const xpFor = l => 500 * l * (l - 1);
function armyPower(army, hero) { let p = 0; for (const s of army) p += s.c * UNITS[s.t].aiv; if (hero) p *= 1 + .05 * (hs(hero, 'atk') + hs(hero, 'def')); return p; }
function addToArmy(army, t, c) { const s = army.find(q => q.t === t); if (s) { s.c += c; return true; } if (army.length >= 7) return false; army.push({ t, c }); return true; }
function costStr(cost, check) {
  return Object.entries(cost).map(([k, v]) => { const ok = !check || S.res[k] >= v; return `<span class="${ok ? '' : 'no'}">${RES[k].i}${v}</span>`; }).join(' ');
}
const canPay = cost => Object.entries(cost).every(([k, v]) => S.res[k] >= v);
function pay(cost) { for (const k in cost) S.res[k] -= cost[k]; }
function sizeWord(c) { return c < 5 ? 'kilka' : c < 10 ? 'garstka' : c < 20 ? 'grupa' : c < 50 ? 'sporo' : c < 100 ? 'horda' : c < 250 ? 'tłum' : 'legion'; }
function dateStr() { const d = S.day - 1; return `Miesiąc ${Math.floor(d / 28) + 1}, Tydzień ${Math.floor(d % 28 / 7) + 1}, Dzień ${d % 7 + 1}`; }
function seenAt(x, y) { return S.seen[idx(x, y)] === 1; }
function reveal(x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = y + j; if (inMap(a, b) && i * i + j * j <= r * r + 1) S.seen[idx(a, b)] = 1; } }
function revealAll() { if (S.hero) reveal(S.hero.x, S.hero.y, 5); for (const t of ownedTowns(0)) reveal(t.x, t.y, 6); }

/* ================= GENERATOR ŚWIATA ================= */
function makeNoise(R, scale) {
  const gw = Math.ceil(W / scale) + 3, gh = Math.ceil(H / scale) + 3, g = [];
  for (let i = 0; i < gw * gh; i++) g.push(R());
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / scale, fy = y / scale, ix = Math.floor(fx), iy = Math.floor(fy), u = s(fx - ix), v = s(fy - iy);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function genWorld(seed, diff) {
  const R = mulberry32(seed), oldR = rng; rng = R;
  const D = DIFF[diff];
  let tiles, P, E, reach;
  for (let attempt = 0; attempt < 20; attempt++) {
    const n1 = makeNoise(R, 6), n2 = makeNoise(R, 2.5), n3 = makeNoise(R, 4);
    tiles = new Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = n1(x, y) * .7 + n2(x, y) * .3, f = n3(x, y);
      let t = T.GRASS;
      if (e < .3) t = T.WATER; else if (e > .7) t = T.MOUNT; else if (e < .35) t = T.SAND; else if (f > .64) t = T.FOREST; else if (f < .3) t = T.SWAMP;
      tiles[idx(x, y)] = t;
    }
    P = { x: 3, y: 3 }; E = { x: W - 4, y: H - 4 };
    for (const c of [P, E]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) tiles[idx(c.x + i, c.y + j)] = T.GRASS;
    // drogi
    const carve = (a, b) => {
      const p = genPath(tiles, a, b, R);
      for (const i of p) tiles[i] = T.ROAD;
    };
    const mid = { x: (W >> 1) + rr(-3, 3), y: (H >> 1) + rr(-3, 3) };
    carve(P, mid); carve(mid, E);
    carve({ x: W - 4, y: 3 }, mid); carve({ x: 3, y: H - 4 }, mid);
    reach = flood(tiles, P, null);
    if (reach.size > W * H * .5) break;
  }
  const S0 = {
    ver: 1, seed, diff, day: 1, tiles, seen: new Array(W * H).fill(0), objs: [], nid: 1,
    res: { gold: D.start, wood: 20, ore: 20, gems: 5 }, hero: null,
    enemy: { hero: null, respawn: 0 }, over: null, stats: { battles: 0, won: 0 },
  };
  const occ = new Set();
  const perm = new Set();
  const place = o => { o.id = S0.nid++; S0.objs.push(o); occ.add(idx(o.x, o.y)); return o; };
  const dist0 = Math.hypot(E.x - P.x, E.y - P.y);
  const dfac = (x, y) => clamp(Math.hypot(x - P.x, y - P.y) / dist0, 0, 1.1);
  const dmid = (x, y) => clamp(Math.min(Math.hypot(x - P.x, y - P.y), Math.hypot(x - E.x, y - E.y)) / (dist0 / 2), 0, 1.1);
  const isFree = (x, y) => { const i = idx(x, y); return reach.has(i) && !occ.has(i) && cheb(x, y, P.x, P.y) > 2 && cheb(x, y, E.x, E.y) > 2; };
  const randFree = f => { for (let k = 0; k < 800; k++) { const x = rnd(W), y = rnd(H); if (isFree(x, y) && (!f || f(x, y))) return { x, y }; } return null; };
  const connOK = () => { const r = flood(tiles, P, perm); return r.size + perm.size >= reach.size; };
  const placePerm = (o, f) => {
    for (let k = 0; k < 60; k++) {
      const p = randFree((x, y) => tiles[idx(x, y)] !== T.ROAD && (!f || f(x, y))); if (!p) return null;
      perm.add(idx(p.x, p.y));
      if (connOK()) { o.x = p.x; o.y = p.y; return place(o); }
      perm.delete(idx(p.x, p.y));
    }
    return null;
  };
  const monFor = (d, bonus = 0) => {
    const target = (100 + Math.pow(d, 1.8) * 8000 + bonus) * D.mon * (.75 + R() * .5);
    let pool = target < 700 ? ['goblin', 'wilk'] : target < 2500 ? ['wilk', 'ork', 'goblin'] : target < 5000 ? ['ork', 'ogr'] : ['ogr', 'ork'];
    const t = pick(pool);
    return { type: 'mon', t, c: Math.max(2, Math.round(target / UNITS[t].aiv)) };
  };
  const guard = (o, bonus = 0) => {
    const opts = DIRS8.map(([dx, dy]) => ({ x: o.x + dx, y: o.y + dy })).filter(p => inMap(p.x, p.y) && isFree(p.x, p.y));
    if (!opts.length) return;
    const p = pick(opts), m = monFor(dmid(p.x, p.y), bonus); m.x = p.x; m.y = p.y; place(m);
  };
  // zamki
  const pt = place({ type: 'town', home: 0, owner: 0, name: 'Złotogród', x: P.x, y: P.y, b: { ratusz: 0, gildia: 0, targ: 0, d_pikinier: 1, d_lucznik: 0, d_gryf: 0, d_mnich: 0, d_rycerz: 0, d_aniol: 0 }, avail: { pikinier: 14 }, garrison: [], builtDay: 0 });
  const et = place({ type: 'town', home: 1, owner: 1, name: 'Mrokowice', x: E.x, y: E.y, garrison: [{ t: 'szkielet', c: Math.round(20 * D.en) }, { t: 'zombie', c: Math.round(6 * D.en) }] });
  perm.add(idx(pt.x, pt.y)); perm.add(idx(et.x, et.y));
  // kopalnie
  const mineSpec = [['wood', 0, .35], ['wood', .5, 1], ['ore', 0, .35], ['ore', .5, 1], ['gold', .35, .7], ['gems', .3, .6], ['gems', .6, 1.1], ['gold', .75, 1.1]];
  for (const [r, a, b] of mineSpec) {
    const o = placePerm({ type: 'mine', res: r, owner: -1 }, (x, y) => { const d = dfac(x, y); return d >= a && d <= b; });
    if (o) guard(o);
  }
  if (!S0.objs.some(o => o.type === 'mine' && o.res === 'wood' && dfac(o.x, o.y) < .4)) {
    const o = placePerm({ type: 'mine', res: 'wood', owner: -1 }, (x, y) => dfac(x, y) < .45); if (o) guard(o);
  }
  // budowle specjalne
  const spellKeys = Object.keys(SPELLS);
  for (let k = 0; k < 3; k++) placePerm({ type: 'shrine', spell: k === 2 ? 'kula' : pick(spellKeys.filter(s => s !== 'kula')) }, (x, y) => k < 2 ? true : dfac(x, y) > .55);
  for (let k = 0; k < 2; k++) placePerm({ type: 'well', lastDay: 0 });
  for (let k = 0; k < 2; k++) placePerm({ type: 'altar', v: [0, 0] });
  for (let k = 0; k < 2; k++) placePerm({ type: 'stone', v: [0, 0] });
  // artefakty (strzeżone)
  const artKeys = Object.keys(ARTS).filter(a => a !== 'korona').sort(() => R() - .5);
  for (const a of artKeys.slice(0, 6)) { const p = randFree(); if (!p) continue; const o = place({ type: 'art', art: a, x: p.x, y: p.y }); guard(o, 800); }
  // smok z koroną — najdalej od obu zamków
  let best = null, bs = -1;
  for (const i of reach) { const x = i % W, y = (i / W) | 0; if (!isFree(x, y)) continue; const s = Math.min(Math.hypot(x - P.x, y - P.y), Math.hypot(x - E.x, y - E.y)); if (s > bs) { bs = s; best = { x, y }; } }
  if (best) {
    place({ type: 'art', art: 'korona', x: best.x, y: best.y });
    const opts = DIRS8.map(([dx, dy]) => ({ x: best.x + dx, y: best.y + dy })).filter(p => inMap(p.x, p.y) && isFree(p.x, p.y));
    if (opts.length) { const p = pick(opts); place({ type: 'mon', t: 'smok', c: Math.max(1, Math.round(2 * D.mon)), x: p.x, y: p.y }); }
  }
  // skrzynie i surowce
  for (let k = 0; k < 9; k++) { const p = randFree(); if (!p) continue; const d = dmid(p.x, p.y); const o = place({ type: 'chest', gold: Math.round((1000 + R() * 1000) * (1 + d) / 500) * 500, x: p.x, y: p.y }); if (R() < .4) guard(o); }
  for (let k = 0; k < 24; k++) {
    const p = randFree(); if (!p) continue; const d = dmid(p.x, p.y); const r = pick(['gold', 'gold', 'wood', 'ore', 'wood', 'ore', 'gems']);
    const amt = r === 'gold' ? Math.round((500 + R() * 500) * (1 + d) / 100) * 100 : r === 'gems' ? rr(2, 5) : rr(5, 10);
    place({ type: 'pile', res: r, amt, x: p.x, y: p.y });
  }
  // wędrujące potwory / straże dróg
  for (let k = 0; k < 14; k++) { const p = randFree((x, y) => dmid(x, y) > .25); if (!p) continue; const m = monFor(dmid(p.x, p.y)); m.x = p.x; m.y = p.y; place(m); }

  // bohaterowie
  S0.hero = newHero('Rolan', P.x, P.y, [{ t: 'pikinier', c: 20 }, { t: 'lucznik', c: 6 }]);
  S0.enemy.hero = newHero('Mortis', E.x, E.y, [{ t: 'szkielet', c: Math.round(30 * D.en) }, { t: 'zombie', c: Math.round(10 * D.en) }]);
  S0.enemy.hero.spells = ['strzala'];
  rng = oldR;
  return S0;
}
function newHero(name, x, y, army) { return { name, x, y, atk: 2, def: 2, pow: 1, know: 1, lvl: 1, xp: 0, mana: 10, mp: 1500, army, spells: [], arts: [] }; }

function genPath(tiles, a, b, R) {
  const cost = i => { const t = tiles[i]; return (t === T.WATER || t === T.MOUNT ? 10 : t === T.FOREST || t === T.SWAMP ? 2.5 : 1) + R() * .6; };
  const dist = new Float64Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1);
  const s = idx(a.x, a.y), g = idx(b.x, b.y); dist[s] = 0;
  const pq = new Heap(); pq.push(s, 0);
  while (pq.size()) {
    const u = pq.pop(); if (u === g) break;
    const ux = u % W, uy = (u / W) | 0;
    for (const [dx, dy] of DIRS8.slice(0, 4)) {
      const x = ux + dx, y = uy + dy; if (!inMap(x, y)) continue; const v = idx(x, y), nd = dist[u] + cost(v);
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pq.push(v, nd); }
    }
  }
  const out = []; for (let v = g; v !== -1; v = prev[v]) out.push(v); return out;
}
function flood(tiles, start, blocked) {
  const seen = new Set([idx(start.x, start.y)]), q = [idx(start.x, start.y)];
  while (q.length) {
    const u = q.pop(), ux = u % W, uy = (u / W) | 0;
    for (const [dx, dy] of DIRS8) {
      const x = ux + dx, y = uy + dy; if (!inMap(x, y)) continue; const v = idx(x, y);
      if (seen.has(v) || TCOST[tiles[v]] === Infinity || (blocked && blocked.has(v))) continue;
      seen.add(v); q.push(v);
    }
  }
  return seen;
}

class Heap {
  constructor() { this.a = []; }
  size() { return this.a.length; }
  push(v, p) { const a = this.a; a.push([p, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break;[a[i], a[j]] = [a[j], a[i]]; i = j; } }
  pop() {
    const a = this.a, top = a[0][1], last = a.pop();
    if (a.length) { a[0] = last; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break;[a[i], a[m]] = [a[m], a[i]]; i = m; } }
    return top;
  }
}

/* ================= SZUKANIE DROGI ================= */
// side: 0 gracz, 1 wróg. Pola z obiektem / strefą potwora / bohaterem = tylko cel (nie można przez nie przejść).
function dijkstra(sx, sy, side, goal) {
  const dist = new Float64Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1);
  const s = idx(sx, sy); dist[s] = 0;
  const other = side === 0 ? S.enemy.hero : S.hero;
  const oi = other ? idx(other.x, other.y) : -1;
  const pq = new Heap(); pq.push(s, 0);
  while (pq.size()) {
    const u = pq.pop();
    if (u === goal) break;
    let onlyMon = false;
    if (u !== s && (objIndex.has(u) || zone.has(u) || u === oi)) { if (zone.has(u) && !objIndex.has(u) && u !== oi) onlyMon = true; else continue; }
    const ux = u % W, uy = (u / W) | 0;
    for (const [dx, dy] of DIRS8) {
      const x = ux + dx, y = uy + dy; if (!inMap(x, y)) continue;
      const v = idx(x, y), tc = TCOST[S.tiles[v]]; if (tc === Infinity) continue;
      if (onlyMon) { const o = objIndex.get(v); if (!o || o.type !== 'mon') continue; }
      const nd = dist[u] + tc * (dx && dy ? 1.41 : 1);
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pq.push(v, nd); }
    }
  }
  return { dist, prev };
}
function pathTo(d, sx, sy, tx, ty) {
  const g = idx(tx, ty); if (d.dist[g] === Infinity) return null;
  const out = []; for (let v = g; v !== idx(sx, sy); v = d.prev[v]) { if (v < 0) return null; out.push(v); }
  out.reverse();
  return out.map((v, i) => { const x = v % W, y = (v / W) | 0, p = i ? out[i - 1] : idx(sx, sy); const px = p % W, py = (p / W) | 0; return { x, y, cost: Math.round(TCOST[S.tiles[v]] * (x !== px && y !== py ? 1.41 : 1)) }; });
}

/* ================= RENDER MAPY ================= */
const cv = $('#map'), ctx = cv.getContext('2d');
const mini = $('#mini'), mctx = mini.getContext('2d');
let vw = 0, vh = 0, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = $('#mapWrap').getBoundingClientRect(); vw = r.width; vh = r.height;
  cv.width = vw * dpr; cv.height = vh * dpr;
  const ms = vw < 500 ? 3 : 4; mini.width = W * ms; mini.height = H * ms; mini.style.width = W * ms + 'px'; mini.style.height = H * ms + 'px';
  clampCam(); dirty = true;
  if (B && !$('#battle').classList.contains('hidden')) bResize();
}
function clampCam() { cam.x = clamp(cam.x, -40, Math.max(-40, W * TS - vw + 40)); cam.y = clamp(cam.y, -40, Math.max(-40, H * TS - vh + 40)); }
function centerOn(x, y) { cam.x = x * TS + TS / 2 - vw / 2; cam.y = y * TS + TS / 2 - vh / 2; clampCam(); dirty = true; }

function tileShade(x, y) { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); }
function buildTerrain() {
  terrainCv = document.createElement('canvas'); terrainCv.width = W * TS; terrainCv.height = H * TS;
  const c = terrainCv.getContext('2d');
  const base = ['#4f8a3a', '#a08250', '#3d7a34', '#465c3a', '#cdb672', '#2c5d8f', '#6f675c'];
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = S.tiles[idx(x, y)], s = tileShade(x, y), px = x * TS, py = y * TS;
    c.fillStyle = base[t]; c.fillRect(px, py, TS, TS);
    c.fillStyle = `rgba(${s > .5 ? '255,255,255' : '0,0,0'},${Math.abs(s - .5) * .12})`; c.fillRect(px, py, TS, TS);
    if (t === T.GRASS) { c.fillStyle = 'rgba(30,70,20,.5)'; for (let k = 0; k < 4; k++) { const a = tileShade(x + k, y * 3 + k); c.fillRect(px + a * 34 + 2, py + tileShade(x * 2 + k, y + k) * 34 + 2, 2, 4); } }
    if (t === T.ROAD) { c.fillStyle = 'rgba(80,55,25,.35)'; c.fillRect(px + 4, py + 4, TS - 8, TS - 8); }
    if (t === T.SAND) { c.fillStyle = 'rgba(150,120,60,.5)'; for (let k = 0; k < 6; k++) c.fillRect(px + tileShade(x + k, y) * 36, py + tileShade(x, y + k) * 36, 2, 2); }
    if (t === T.WATER) { c.strokeStyle = 'rgba(180,220,255,.35)'; c.lineWidth = 2; c.beginPath(); const o = s * 14; c.moveTo(px + 6 + o, py + 14); c.quadraticCurveTo(px + 12 + o, py + 9, px + 18 + o, py + 14); c.moveTo(px + 4, py + 28 - o / 3); c.quadraticCurveTo(px + 10, py + 23 - o / 3, px + 16, py + 28 - o / 3); c.stroke(); }
    if (t === T.SWAMP) { c.fillStyle = 'rgba(40,70,60,.8)'; c.beginPath(); c.ellipse(px + 14 + s * 10, py + 20, 9, 4, 0, 0, 7); c.fill(); c.font = '14px serif'; c.fillText('🌿', px + 28, py + 12); }
    if (t === T.FOREST) { c.font = '22px serif'; c.fillText('🌲', px + 13 + s * 4, py + 16); c.font = '18px serif'; c.fillText('🌲', px + 27 - s * 3, py + 27); }
    if (t === T.MOUNT) {
      const peak = (cx, w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx - w, py + TS - 3); c.lineTo(cx, py + TS - 3 - h); c.lineTo(cx + w, py + TS - 3); c.fill(); c.fillStyle = '#f2f2f2'; c.beginPath(); c.moveTo(cx - w * .28, py + TS - 3 - h * .72); c.lineTo(cx, py + TS - 3 - h); c.lineTo(cx + w * .28, py + TS - 3 - h * .72); c.fill(); };
      peak(px + 12 + s * 3, 13, 24 + s * 6, '#5a524a'); peak(px + 26, 15, 32 - s * 4, '#4a433c');
    }
  }
}

function drawEmoji(c, e, x, y, size) { c.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif`; c.fillText(e, x, y); }
function objIcon(o) {
  switch (o.type) {
    case 'town': return o.home === 0 ? '🏰' : '🏯';
    case 'mine': return MINE[o.res].i;
    case 'pile': return RES[o.res].i;
    case 'mon': return UNITS[o.t].i;
    default: return OBJI[o.type];
  }
}
function draw() {
  if (!S || !terrainCv) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, vw, vh);
  ctx.drawImage(terrainCv, -Math.round(cam.x), -Math.round(cam.y));
  const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS));
  const x1 = Math.min(W - 1, Math.ceil((cam.x + vw) / TS)), y1 = Math.min(H - 1, Math.ceil((cam.y + vh) / TS));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const o of S.objs) {
    if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1 || !seenAt(o.x, o.y)) continue;
    const px = o.x * TS - cam.x + TS / 2, py = o.y * TS - cam.y + TS / 2;
    if (o.type === 'town') { ctx.fillStyle = o.owner === 0 ? 'rgba(63,127,216,.45)' : 'rgba(210,74,58,.45)'; ctx.fillRect(px - TS / 2 + 2, py - TS / 2 + 2, TS - 4, TS - 4); }
    if (o.type === 'mon') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(px, py + 12, 14, 5, 0, 0, 7); ctx.fill(); }
    drawEmoji(ctx, objIcon(o), px, py, o.type === 'town' ? 32 : o.type === 'pile' ? 22 : 26);
    if (o.type === 'mine') { ctx.fillStyle = o.owner === 0 ? '#3f7fd8' : o.owner === 1 ? '#d24a3a' : '#999'; ctx.fillRect(px + 8, py - 18, 10, 7); ctx.fillStyle = '#222'; ctx.fillRect(px + 7, py - 18, 2, 16); }
  }
  // ścieżka
  if (preview && S.hero) {
    let mp = S.hero.mp;
    preview.path.forEach((s, i) => {
      mp -= s.cost; const ok = mp >= 0;
      const px = s.x * TS - cam.x + TS / 2, py = s.y * TS - cam.y + TS / 2;
      ctx.fillStyle = ok ? '#7dff6b' : '#ff6b5b'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (i === preview.path.length - 1) { ctx.arc(px, py, 7, 0, 7); } else ctx.arc(px, py, 4, 0, 7);
      ctx.fill(); ctx.stroke();
    });
  }
  // bohaterowie
  const drawHero = (h, col, icon) => {
    if (!h || !seenAt(h.x, h.y)) return;
    const onObj = objAt(h.x, h.y), k = onObj ? .62 : 1;
    const px = h.x * TS - cam.x + TS / 2 + (onObj ? 10 : 0), py = h.y * TS - cam.y + TS / 2 + (onObj ? 9 : 0);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py + 4 * k, 16 * k, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f0d27a'; ctx.lineWidth = 2; ctx.stroke();
    drawEmoji(ctx, icon, px, py + 2 * k, 26 * k);
  };
  drawHero(S.enemy.hero, 'rgba(210,74,58,.85)', '🦹');
  drawHero(S.hero, 'rgba(63,127,216,.9)', '🤴');
  // mgła
  ctx.fillStyle = '#05070a';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!seenAt(x, y)) ctx.fillRect(Math.floor(x * TS - cam.x), Math.floor(y * TS - cam.y), TS + 1, TS + 1);
  drawMini();
}
function drawMini() {
  const ms = mini.width / W;
  const col = ['#4f8a3a', '#a08250', '#2f6a2c', '#465c3a', '#cdb672', '#2c5d8f', '#6f675c'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { mctx.fillStyle = seenAt(x, y) ? col[S.tiles[idx(x, y)]] : '#000'; mctx.fillRect(x * ms, y * ms, ms, ms); }
  for (const o of S.objs) if (seenAt(o.x, o.y) && (o.type === 'town' || o.type === 'mine')) { mctx.fillStyle = o.owner === 0 ? '#5aa0ff' : o.owner === 1 ? '#ff5a4a' : '#ddd'; mctx.fillRect(o.x * ms - 1, o.y * ms - 1, ms + 2, ms + 2); }
  if (S.hero) { mctx.fillStyle = '#fff'; mctx.fillRect(S.hero.x * ms - 1, S.hero.y * ms - 1, ms + 2, ms + 2); }
  const eh = S.enemy.hero; if (eh && seenAt(eh.x, eh.y)) { mctx.fillStyle = '#ff2'; mctx.fillRect(eh.x * ms - 1, eh.y * ms - 1, ms + 2, ms + 2); }
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 1; mctx.strokeRect(cam.x / TS * ms, cam.y / TS * ms, vw / TS * ms, vh / TS * ms);
}
function loop() { if (dirty) { dirty = false; draw(); } requestAnimationFrame(loop); }

/* ================= UI MAPY ================= */
function updateUI() {
  if (!S) return;
  $('#resBar').innerHTML = Object.keys(RES).map(k => `<span title="${RES[k].n}">${RES[k].i} ${S.res[k].toLocaleString('pl-PL')}</span>`).join('');
  $('#dateBar').textContent = dateStr();
  const h = S.hero;
  $('#mpFill').style.width = h ? (h.mp / maxMp(h) * 100) + '%' : '0';
  $('#bHero').disabled = !h;
  dirty = true;
}
function setStatus(t) { $('#status').innerHTML = t || ''; }
function toast(t, ms = 2600) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = t; $('#toasts').appendChild(d); setTimeout(() => d.remove(), ms); }

function describeTile(x, y) {
  const o = objAt(x, y); const eh = S.enemy.hero;
  if (eh && eh.x === x && eh.y === y) return `🦹 Bohater wroga <b>${esc(eh.name)}</b> – armia: ${sizeWord(eh.army.reduce((a, s) => a + s.c, 0))}`;
  if (!o) return `${TNAME[S.tiles[idx(x, y)]]}${zone.has(idx(x, y)) ? ' – <b style="color:#ff8a7a">strefa potwora!</b>' : ''}`;
  switch (o.type) {
    case 'town': return o.owner === 0 ? `🏰 Twój zamek <b>${o.name}</b>` : `🏯 Wrogi zamek <b>${o.name}</b> – zdobądź go, aby wygrać! Garnizon: ${sizeWord(o.garrison.reduce((a, s) => a + s.c, 0))}`;
    case 'mine': return `${MINE[o.res].i} ${MINE[o.res].n} (+${MINE[o.res].inc} ${RES[o.res].i}/dzień) – ${o.owner === 0 ? 'twoja' : o.owner === 1 ? 'wroga' : 'niczyja'}`;
    case 'pile': return `${RES[o.res].i} ${RES[o.res].n}`;
    case 'mon': return `${UNITS[o.t].i} ${UNITS[o.t].p} – ${sizeWord(o.c)}`;
    case 'chest': return '🧰 Skrzynia ze skarbem';
    case 'art': return '🏺 Artefakt';
    case 'shrine': return `⛩️ Kapliczka magii (${SPELLS[o.spell].n})`;
    case 'well': return '⛲ Magiczna studnia – odnawia manę';
    case 'altar': return '🗿 Ołtarz siły – +1 do losowej cechy';
    case 'stone': return '🔷 Kamień wiedzy – +1000 doświadczenia';
  }
  return '';
}

function onTileTap(x, y) {
  if (busy || !S || S.over || !inMap(x, y)) return;
  const h = S.hero;
  if (!h) { setStatus('Nie masz bohatera. Zatrudnij nowego w Tawernie swojego zamku.'); return; }
  if (!seenAt(x, y)) { setStatus('Nieznany teren.'); return; }
  if (x === h.x && y === h.y) {
    const o = objAt(x, y);
    if (o && o.type === 'town' && o.owner === 0) openTown(o); else openHero();
    return;
  }
  if (preview && preview.tx === x && preview.ty === y) { moveHero(); return; }
  const d = dijkstra(h.x, h.y, 0, idx(x, y));
  const p = pathTo(d, h.x, h.y, x, y);
  if (!p) { preview = null; setStatus(describeTile(x, y) + ' – <i>nie można tam dojść</i>'); dirty = true; return; }
  preview = { path: p, tx: x, ty: y };
  const total = p.reduce((a, s) => a + s.cost, 0);
  const days = total <= h.mp ? 'dziś' : `ok. ${Math.ceil((total - h.mp) / maxMp(h)) + 1} dni`;
  setStatus(`${describeTile(x, y)}<br><small class="muted">Dotknij ponownie, aby ruszyć (${days})</small>`);
  dirty = true;
}

async function moveHero() {
  if (!preview || busy) return;
  const h = S.hero; busy = true;
  const path = preview.path; preview = null; setStatus('');
  for (let i = 0; i < path.length; i++) {
    const st = path[i];
    if (h.mp < st.cost) break;
    const o = objAt(st.x, st.y), eh = S.enemy.hero;
    const isEnemyHero = eh && eh.x === st.x && eh.y === st.y;
    // potwór / wróg na polu docelowym – walka przed wejściem
    if (o && o.type === 'mon') {
      const ok = await ask(`${UNITS[o.t].i} ${UNITS[o.t].p}`, `Na drodze stoi oddział: <b>${UNITS[o.t].p}</b> (${sizeWord(o.c)}).<br>Atakujesz?`, 'Do boju!', 'Wycofaj się');
      if (!ok) break;
      h.mp = Math.max(0, h.mp - st.cost);
      const won = await fightMonster(o); if (!won) break;
      h.x = st.x; h.y = st.y; reveal(h.x, h.y, 5); centerOn(h.x, h.y);
      continue;
    }
    if (isEnemyHero || (o && o.type === 'town' && o.owner !== 0)) {
      const town = o && o.type === 'town' ? o : null;
      const ok = await ask('Atak!', town ? `Atakujesz zamek <b>${town.name}</b>${isEnemyHero ? ' broniony przez bohatera ' + esc(eh.name) : ''}?` : `Atakujesz bohatera <b>${esc(eh.name)}</b>?`, 'Atakuj', 'Wycofaj się');
      if (!ok) break;
      h.mp = Math.max(0, h.mp - st.cost);
      const won = await attackEnemyAt(st.x, st.y); if (!won) break;
      h.x = st.x; h.y = st.y; reveal(h.x, h.y, 5); centerOn(h.x, h.y);
      if (town && !S.over) await visit(town);
      break;
    }
    // wejście w strefę potwora
    const zm = adjMonsters(st.x, st.y);
    if (zm.length) {
      const m = zm[0];
      const ok = await ask('Strefa potwora', `Wejście tutaj sprowokuje oddział: <b>${UNITS[m.t].p}</b> (${sizeWord(m.c)}).<br>Walczysz?`, 'Do boju!', 'Wycofaj się');
      if (!ok) break;
    }
    h.mp -= st.cost; h.x = st.x; h.y = st.y;
    reveal(h.x, h.y, 5); centerOn(h.x, h.y); updateUI();
    await sleep(80);
    let alive = true;
    for (const m of adjMonsters(h.x, h.y)) { if (!await fightMonster(m)) { alive = false; break; } }
    if (!alive || !S.hero) break;
    if (o) { await visit(o); break; }
  }
  if (S.hero && !S.over) { /* pozostała trasa */ }
  updateUI(); save(); busy = false; checkEnd();
}
function adjMonsters(x, y) { const out = []; for (const [dx, dy] of DIRS8) { const o = objAt(x + dx, y + dy); if (o && o.type === 'mon') out.push(o); } return out; }

async function visit(o) {
  const h = S.hero; if (!h) return;
  switch (o.type) {
    case 'pile': S.res[o.res] += o.amt; toast(`Zebrano ${RES[o.res].i} ${o.amt} (${RES[o.res].n})`); removeObj(o); break;
    case 'chest': {
      const xp = o.gold - 500;
      const c = await ask('🧰 Skrzynia', `Znajdujesz skrzynię. Co wybierasz?`, `💰 ${o.gold} złota`, `⭐ ${xp} doświadczenia`);
      removeObj(o);
      if (c) S.res.gold += o.gold; else await gainXp(h, xp);
      break;
    }
    case 'art': h.arts.push(o.art); removeObj(o); await info(`${ARTS[o.art].i} ${ARTS[o.art].n}`, `Zdobywasz artefakt!<br><b>${artDesc(o.art)}</b>`); break;
    case 'mine':
      if (o.owner !== 0) { o.owner = 0; toast(`Przejęto: ${MINE[o.res].n} (+${MINE[o.res].inc} ${RES[o.res].i}/dzień)`); }
      break;
    case 'shrine':
      if (!h.spells.includes(o.spell)) { h.spells.push(o.spell); await info('⛩️ Kapliczka', `Uczysz się czaru <b>${SPELLS[o.spell].i} ${SPELLS[o.spell].n}</b>.<br>${SPELLS[o.spell].d(hs(h, 'pow'))}`); }
      else toast('Znasz już ten czar.');
      break;
    case 'well':
      if (o.lastDay === S.day) toast('Studnia jest dziś pusta.');
      else { o.lastDay = S.day; h.mana = Math.max(h.mana, maxMana(h)); toast('🔮 Mana odnowiona!'); }
      break;
    case 'altar':
      if (o.v[0]) toast('Ten ołtarz już cię pobłogosławił.');
      else { o.v[0] = 1; const k = pick(['atk', 'def', 'pow', 'know']); h[k]++; await info('🗿 Ołtarz', `${STATI[k]} ${STATN[k]} +1`); }
      break;
    case 'stone':
      if (o.v[0]) toast('Już tu byłeś.'); else { o.v[0] = 1; await gainXp(h, 1000); }
      break;
    case 'town':
      if (o.owner === 0) openTown(o);
      break;
  }
  updateUI();
}
function artDesc(a) { const A = ARTS[a]; const p = []; for (const k of ['atk', 'def', 'pow', 'know']) if (A[k]) p.push(`${STATI[k]} ${STATN[k]} +${A[k]}`); if (A.mp) p.push(`👣 Ruch +${A.mp}`); return p.join(', '); }

async function gainXp(h, xp) {
  h.xp += Math.round(xp);
  toast(`⭐ +${Math.round(xp)} doświadczenia`);
  while (h.xp >= xpFor(h.lvl + 1)) {
    h.lvl++;
    const keys = ['atk', 'def', 'pow', 'know'].sort(() => Math.random() - .5).slice(0, 2);
    const c = await ask(`⭐ Poziom ${h.lvl}!`, `${esc(h.name)} awansuje. Wybierz rozwój:`, `${STATI[keys[0]]} ${STATN[keys[0]]} +1`, `${STATI[keys[1]]} ${STATN[keys[1]]} +1`);
    h[c ? keys[0] : keys[1]]++;
  }
}

/* ================= BITWY (wejście z mapy) ================= */
async function fightMonster(m) {
  const h = S.hero;
  const army = [{ t: m.t, c: m.c }];
  const res = await battle({ army: h.army, hero: h, name: h.name, ctrl: 'player' }, { army, hero: null, name: UNITS[m.t].p, ctrl: 'ai' }, { title: 'Potwory' });
  S.stats.battles++;
  if (res.winner === 0) {
    S.stats.won++; removeObj(m);
    await gainXp(h, res.xp[0]);
    updateUI(); return true;
  }
  m.c = army[0] ? army[0].c : m.c;
  heroDied();
  return false;
}
async function attackEnemyAt(x, y) {
  const h = S.hero, eh = S.enemy.hero, town = objAt(x, y);
  const isTown = town && town.type === 'town' && town.owner !== 0;
  const ehHere = eh && eh.x === x && eh.y === y;
  const srcs = []; if (ehHere) srcs.push(eh.army); if (isTown) srcs.push(town.garrison);
  if (srcs.every(a => !a.length)) { if (isTown) captureTown(town, 0); return true; }
  const res = await battle({ army: h.army, hero: h, name: h.name, ctrl: 'player' }, { armies: srcs, hero: ehHere ? eh : null, name: ehHere ? eh.name : town.name, ctrl: 'ai', necro: ehHere }, { title: isTown ? 'Oblężenie' : 'Bitwa bohaterów' });
  S.stats.battles++;
  if (res.winner === 0) {
    S.stats.won++;
    if (ehHere) { enemyHeroDied(); toast(`Bohater wroga ${esc(eh.name)} został pokonany!`); }
    await gainXp(h, res.xp[0]);
    if (isTown) captureTown(town, 0);
    return true;
  }
  heroDied(); return false;
}
function heroDied() {
  if (!S.hero) return;
  toast(`💀 Twój bohater ${esc(S.hero.name)} poległ!`, 4000);
  S.hero = null; preview = null; updateUI();
}
function enemyHeroDied() { S.enemy.hero = null; S.enemy.respawn = S.day + 7; }
function captureTown(t, side) {
  t.owner = side;
  if (side === 0) { t.garrison = []; if (t.home === 1) { S.over = 'win'; } }
  else { if (t.home === 0) S.over = 'lose'; }
}
function checkEnd() {
  if (!S || S.over === 'shown') return;
  const pt = playerTown();
  if (!S.over && pt && pt.owner !== 0) S.over = 'lose';
  if (S.over === 'win' || S.over === 'lose') {
    const win = S.over === 'win'; S.over = 'shown'; S.result = win ? 'win' : 'lose'; save();
    showEnd(win);
  }
}
async function showEnd(win) {
  await info(win ? '🏆 ZWYCIĘSTWO!' : '☠️ PORAŻKA',
    `<div class="big">${win ? '👑' : '🏚️'}</div><p class="center">${win ? 'Zdobyłeś Mrokowice! Krainy są wolne od nieumarłych.' : 'Twoje królestwo upadło.'}</p>
     <p class="center muted">${dateStr()} · Bitwy: ${S.stats.battles}, wygrane: ${S.stats.won}</p>`, 'Nowa gra');
  localStorage.removeItem(SAVE_KEY);
  showMenu();
}

/* ================= KONIEC TURY / AI ================= */
async function endTurn() {
  if (busy || !S || S.over) return;
  const h = S.hero;
  if (h && h.mp > 300 && !(await ask('Koniec tury', 'Bohater ma jeszcze punkty ruchu. Zakończyć turę?', 'Tak', 'Nie'))) return;
  busy = true; preview = null; setStatus('<i>Ruch przeciwnika…</i>');
  try { await enemyTurn(); } catch (e) { console.error(e); }
  setStatus('');
  checkEnd();
  if (S.over) { busy = false; return; }
  newDay();
  save(); busy = false; updateUI();
  if (S.hero) centerOn(S.hero.x, S.hero.y);
}
function newDay() {
  S.day++;
  const week = (S.day - 1) % 7 === 0;
  const inc = { gold: 0, wood: 0, ore: 0, gems: 0 };
  for (const t of ownedTowns(0)) inc.gold += t.home === 0 ? HALL_INC[t.b.ratusz] : 500;
  for (const o of S.objs) if (o.type === 'mine' && o.owner === 0) inc[o.res] += MINE[o.res].inc;
  for (const k in inc) S.res[k] += inc[k];
  const h = S.hero; if (h) { h.mp = maxMp(h); h.mana = Math.min(maxMana(h), h.mana + 2); }
  const eh = S.enemy.hero; if (eh) eh.mana = Math.min(maxMana(eh), eh.mana + 2);
  const pt = playerTown();
  if (week) {
    if (pt && pt.home === 0) for (const k of BLD_ORDER) if (BLD[k].unit && pt.b[k]) pt.avail[BLD[k].unit] = (pt.avail[BLD[k].unit] || 0) + UNITS[BLD[k].unit].grow;
    const et = enemyTownObj();
    if (et && et.owner === 1) {
      const w = Math.floor((S.day - 1) / 7), en = DIFF[S.diff].en;
      const add = [['szkielet', 10 + 2 * w], ['zombie', 6], ['upior', w >= 1 ? 4 : 0], ['wampir', w >= 2 ? 2 + (w >> 2) : 0], ['lisz', w >= 3 ? 2 : 0], ['mroczny', w >= 4 ? 1 + (w >> 3) : 0]];
      for (const [t, c] of add) if (c) addToArmy(et.garrison, t, Math.max(1, Math.round(c * en)));
      if (eh) { eh[pick(['atk', 'def', 'pow', 'know'])]++; if (w >= 2 && !eh.spells.includes('blysk')) eh.spells.push('blysk'); }
    }
    toast(`📅 Nowy tydzień! Przybyli nowi rekruci.`, 3200);
  }
  const msg = Object.entries(inc).filter(([, v]) => v).map(([k, v]) => `${RES[k].i}+${v}`).join(' ');
  toast(`${dateStr()}<br><small>${msg}</small>`);
}

async function enemyTurn() {
  const E = S.enemy, et = enemyTownObj();
  if (!E.hero) {
    if (et && et.owner === 1 && S.day >= E.respawn && et.garrison.length) {
      E.hero = newHero('Mortis', et.x, et.y, []); E.hero.spells = ['strzala'];
      const w = Math.floor((S.day - 1) / 7); E.hero.atk += w; E.hero.def += w;
      absorb(E.hero, et);
      if (seenAt(et.x, et.y)) toast('🦹 Wróg wystawił nowego bohatera!');
    } else return;
  }
  const h = E.hero; h.mp = maxMp(h);
  if (et && et.owner === 1 && h.x === et.x && h.y === et.y) absorb(h, et);
  for (let guard = 0; guard < 8 && S.enemy.hero === h && !S.over && h.mp > 0; guard++) {
    const tg = aiPickTarget(h); if (!tg) break;
    const cont = await aiMove(h, tg); if (!cont) break;
  }
}
function absorb(h, town) {
  // bohater AI zabiera najsilniejsze oddziały z garnizonu
  for (const s of town.garrison) addToArmy(h.army, s.t, s.c) || (s.keep = 1);
  town.garrison = town.garrison.filter(s => s.keep).map(s => ({ t: s.t, c: s.c }));
  if (h.mana < maxMana(h)) h.mana = maxMana(h);
}
function aiPickTarget(h) {
  const d = dijkstra(h.x, h.y, 1, -1);
  const my = armyPower(h.army, h);
  const et = enemyTownObj(), pt = playerTown(), ph = S.hero;
  let best = null, bs = 0;
  const consider = (x, y, val, kind, o) => {
    const c = d.dist[idx(x, y)]; if (c === Infinity || val <= 0) return;
    let danger = 0; for (const m of adjMonsters(x, y)) if (m !== o) danger += armyPower([{ t: m.t, c: m.c }]);
    if (kind === 'mon') danger += armyPower([{ t: o.t, c: o.c }]);
    if (danger > my * .55) return;
    const sc = val / (1 + c / 1200);
    if (sc > bs) { bs = sc; best = { x, y, kind, o }; }
  };
  for (const o of S.objs) {
    switch (o.type) {
      case 'pile': consider(o.x, o.y, o.res === 'gold' ? o.amt / 60 : o.res === 'gems' ? o.amt * 4 : o.amt * 1.5, 'obj', o); break;
      case 'chest': consider(o.x, o.y, 18, 'obj', o); break;
      case 'art': consider(o.x, o.y, 30, 'obj', o); break;
      case 'mine': if (o.owner !== 1) consider(o.x, o.y, o.res === 'gold' ? 45 : 28, 'obj', o); break;
      case 'shrine': if (!h.spells.includes(o.spell)) consider(o.x, o.y, 16, 'obj', o); break;
      case 'altar': case 'stone': if (!o.v[1]) consider(o.x, o.y, 16, 'obj', o); break;
      case 'mon': { const mp = armyPower([{ t: o.t, c: o.c }]); consider(o.x, o.y, 10 + mp / 120, 'mon', o); break; }
    }
  }
  if (ph) { const pp = armyPower(ph.army, ph); if (my > pp * 1.3 && (S.day >= DIFF[S.diff].rush - 4 || cheb(ph.x, ph.y, h.x, h.y) <= 6)) consider(ph.x, ph.y, 90, 'hero'); }
  if (pt && pt.owner === 0 && S.day >= DIFF[S.diff].rush) {
    const defP = armyPower(pt.garrison) + (ph && ph.x === pt.x && ph.y === pt.y ? armyPower(ph.army, ph) : 0);
    if (my > defP * 1.5) consider(pt.x, pt.y, 140, 'town', pt);
  }
  if (et && et.owner === 1 && !(h.x === et.x && h.y === et.y)) {
    const gp = armyPower(et.garrison);
    let v = gp > my * .3 ? 25 + gp / 200 : 0;
    if (ph && cheb(ph.x, ph.y, et.x, et.y) <= 7) v += 60;
    consider(et.x, et.y, v, 'home', et);
  }
  if (et && et.owner !== 1) consider(et.x, et.y, 200, 'retake', et);
  if (!best) return null;
  best.path = pathTo(d, h.x, h.y, best.x, best.y);
  return best.path && best.path.length ? best : null;
}
async function aiMove(h, tg) {
  for (const st of tg.path) {
    if (h.mp < st.cost) return false;
    const ph = S.hero, o = objAt(st.x, st.y);
    const visible = seenAt(st.x, st.y);
    if (ph && ph.x === st.x && ph.y === st.y) {
      h.mp = 0;
      const pt = playerTown(), inTown = pt && pt.x === st.x && pt.y === st.y && pt.owner === 0;
      await aiAttackPlayer(h, inTown ? pt : null); return false;
    }
    if (o && o.type === 'mon') {
      h.mp = Math.max(0, h.mp - st.cost);
      if (!aiFightMonster(h, o)) return false;
      h.x = st.x; h.y = st.y; continue;
    }
    if (o && o.type === 'town' && o.owner !== 1) { h.mp = 0; await aiAttackPlayer(h, o); return false; }
    h.mp -= st.cost; h.x = st.x; h.y = st.y;
    if (visible || seenAt(h.x, h.y)) { dirty = true; await sleep(110); }
    for (const m of adjMonsters(h.x, h.y)) if (!aiFightMonster(h, m)) return false;
    if (o) { aiVisit(h, o); return true; }
  }
  return true;
}
function aiFightMonster(h, m) {
  const army = [{ t: m.t, c: m.c }];
  const res = battleHeadless({ army: h.army, hero: h, necro: true }, { army });
  if (res.winner === 0) { removeObj(m); aiXp(h, res.xp[0]); return true; }
  m.c = army[0] ? army[0].c : m.c;
  if (seenAt(h.x, h.y)) toast(`🦹 Bohater wroga poległ w walce z potworami!`);
  enemyHeroDied(); dirty = true; return false;
}
function aiXp(h, xp) { h.xp += xp; while (h.xp >= xpFor(h.lvl + 1)) { h.lvl++; h[pick(['atk', 'def', 'pow', 'know'])]++; } }
function aiVisit(h, o) {
  switch (o.type) {
    case 'pile': case 'chest': removeObj(o); if (o.type === 'chest') aiXp(h, o.gold - 500); break;
    case 'art': h.arts.push(o.art); removeObj(o); break;
    case 'mine': if (o.owner === 0) toast(`⚠️ Wróg przejął: ${MINE[o.res].n}!`); o.owner = 1; break;
    case 'shrine': if (!h.spells.includes(o.spell)) h.spells.push(o.spell); break;
    case 'altar': o.v[1] = 1; h[pick(['atk', 'def', 'pow', 'know'])]++; break;
    case 'stone': o.v[1] = 1; aiXp(h, 1000); break;
    case 'well': h.mana = maxMana(h); break;
    case 'town': if (o.owner === 1) absorb(h, o); break;
  }
  dirty = true;
}
async function aiAttackPlayer(h, town) {
  const ph = S.hero;
  const pHere = ph && (town ? ph.x === town.x && ph.y === town.y : true);
  const srcs = []; if (pHere) srcs.push(ph.army); if (town) srcs.push(town.garrison);
  centerOn(h.x, h.y);
  if (srcs.every(a => !a.length)) {
    if (town) { captureTown(town, 1); h.x = town.x; h.y = town.y; await info('🏚️ Zamek stracony', `Wróg zajął <b>${town.name}</b> bez walki!`); }
    return;
  }
  await info('⚔️ Atak wroga!', `Bohater <b>${esc(h.name)}</b> atakuje ${town ? 'twój zamek <b>' + town.name + '</b>' : 'twojego bohatera'}!`, 'Do obrony!');
  const res = await battle({ armies: srcs, hero: pHere ? ph : null, name: pHere ? ph.name : town.name, ctrl: 'player' }, { army: h.army, hero: h, name: h.name, ctrl: 'ai', necro: true }, { title: town ? 'Obrona zamku' : 'Zasadzka' });
  S.stats.battles++;
  if (res.winner === 0) {
    S.stats.won++; enemyHeroDied(); toast('🏆 Odparłeś atak wroga!');
    if (pHere) await gainXp(ph, res.xp[0]);
  } else {
    if (pHere) heroDied();
    if (town) { captureTown(town, 1); h.x = town.x; h.y = town.y; }
    else if (ph) { h.x = ph.x; h.y = ph.y; }
  }
  updateUI();
}

/* ================= SILNIK BITWY ================= */
let B = null;
function makeBattle(L, R, opts = {}) {
  const b = { units: [], obst: new Set(), round: 1, queue: [], waitQ: [], heroes: [L.hero || null, R.hero || null], ctrl: [L.ctrl || 'ai', R.ctrl || 'ai'], spellUsed: [0, 0], log: [], fx: [], names: [L.name || '', R.name || ''], necro: [!!L.necro, !!R.necro], killed: [0, 0], headless: !!opts.headless, auto: false, title: opts.title || 'Bitwa' };
  let id = 1;
  [L, R].forEach((side, si) => {
    const arrs = side.armies || [side.army];
    const list = []; for (const arr of arrs) arr.forEach((s, i) => { if (s.c > 0) list.push({ arr, i, s }); });
    const n = list.length;
    list.forEach((e, k) => {
      let y = n === 1 ? 4 : Math.round(k * (BH - 1) / (n - 1)), x = si ? BW - 1 : 0;
      const taken = (xx, yy) => b.units.some(q => q.x === xx && q.y === yy);
      if (taken(x, y)) { outer: for (let c = 0; c < 3; c++) { const xx = si ? BW - 1 - c : c; for (let dy = 0; dy < BH; dy++) for (const yy of [y + dy, y - dy]) if (yy >= 0 && yy < BH && !taken(xx, yy)) { x = xx; y = yy; break outer; } } }
      const U = UNITS[e.s.t];
      b.units.push({ id: id++, side: si, t: e.s.t, count: e.s.c, hp: U.hp, start: e.s.c, x, y, retal: 1, shots: U.shots || 0, bless: 0, haste: 0, defending: false, waited: false, arr: e.arr, ai: e.i });
    });
  });
  // przeszkody
  const nObs = rr(3, 7);
  for (let k = 0; k < nObs; k++) { const x = rr(2, BW - 3), y = rr(0, BH - 1); b.obst.add(y * BW + x); }
  b.obstIcon = {}; for (const o of b.obst) b.obstIcon[o] = pick(['🪨', '🌳', '🪵']);
  buildQueue(b);
  return b;
}
const alive = (b, side) => b.units.filter(u => u.count > 0 && (side === undefined || u.side === side));
const spd = u => UNITS[u.t].spd + (u.haste > 0 ? 3 : 0);
function buildQueue(b) { b.queue = alive(b).sort((a, c) => spd(c) - spd(a) || a.side - c.side).map(u => u.id); b.waitQ = []; }
const unitById = (b, id) => b.units.find(u => u.id === id);
function unitAt(b, x, y) { return b.units.find(u => u.count > 0 && u.x === x && u.y === y); }
function cellFree(b, x, y, self) { if (x < 0 || y < 0 || x >= BW || y >= BH || b.obst.has(y * BW + x)) return false; const u = unitAt(b, x, y); return !u || u === self; }
function nextUnit(b) {
  for (let guard = 0; guard < 200; guard++) {
    let id = b.queue.shift(); if (id === undefined) id = b.waitQ.shift();
    if (id === undefined) { newRound(b); continue; }
    const u = unitById(b, id); if (u && u.count > 0) return u;
  }
  return null;
}
function newRound(b) {
  b.round++; b.spellUsed = [0, 0];
  for (const u of b.units) { u.retal = 1; u.defending = false; u.waited = false; if (u.bless > 0) u.bless--; if (u.haste > 0) u.haste--; }
  buildQueue(b);
}
function reach(b, u) {
  const m = new Map(), sp = spd(u), U = UNITS[u.t];
  m.set(u.y * BW + u.x, 0);
  if (U.fly) {
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const d = cheb(x, y, u.x, u.y); if (d > 0 && d <= sp && cellFree(b, x, y, u)) m.set(y * BW + x, d); }
    return m;
  }
  let fr = [[u.x, u.y]];
  for (let d = 1; d <= sp; d++) {
    const nf = [];
    for (const [cx, cy] of fr) for (const [dx, dy] of DIRS8) { const x = cx + dx, y = cy + dy, k = y * BW + x; if (!m.has(k) && cellFree(b, x, y, u)) { m.set(k, d); nf.push([x, y]); } }
    fr = nf;
  }
  return m;
}
function adjEnemy(b, u) { return alive(b, 1 - u.side).some(e => cheb(e.x, e.y, u.x, u.y) === 1); }
function canShoot(b, u) { return UNITS[u.t].shots && u.shots > 0 && !adjEnemy(b, u); }
function meleeCells(b, u, t, rm) { const out = []; for (const [dx, dy] of DIRS8) { const x = t.x + dx, y = t.y + dy, k = y * BW + x; if (x >= 0 && y >= 0 && x < BW && y < BH && rm.has(k)) out.push({ x, y, d: rm.get(k) }); } return out; }
function heroStat(b, side, k) { const h = b.heroes[side]; return h ? hs(h, k) : 0; }
function dmgRange(b, a, d, ranged) {
  const ua = UNITS[a.t], ud = UNITS[d.t];
  const A = ua.atk + heroStat(b, a.side, 'atk'); let D = ud.def + heroStat(b, d.side, 'def'); if (d.defending) D = Math.round(D * 1.3 + 1);
  const mod = A >= D ? 1 + .05 * Math.min(A - D, 60) : Math.max(.3, 1 - .025 * (D - A));
  const pen = (!ranged && ua.shots) ? .5 : 1;
  if (a.bless > 0) { const v = Math.round(ua.max * 1.2 * a.count * mod * pen); return [v, v]; }
  return [Math.max(1, Math.round(ua.min * a.count * mod * pen)), Math.max(1, Math.round(ua.max * a.count * mod * pen))];
}
function rollDmg(b, a, d, ranged) {
  const [lo, hi] = dmgRange(b, a, d, ranged); if (lo === hi) return lo;
  const ua = UNITS[a.t];
  if (a.count <= 10) { let s = 0; for (let i = 0; i < a.count; i++) s += rr(ua.min, ua.max); return Math.max(1, Math.round(s * (lo / (ua.min * a.count)))); }
  return Math.round(lo + rng() * (hi - lo));
}
function hit(b, u, dmg) {
  const mhp = UNITS[u.t].hp, before = u.count;
  let total = (u.count - 1) * mhp + u.hp - dmg;
  if (total <= 0) { u.count = 0; u.hp = 0; } else { u.count = Math.ceil(total / mhp); u.hp = total - (u.count - 1) * mhp; }
  const k = before - u.count; b.killed[u.side] += k * mhp;
  if (!b.headless) b.fx.push({ x: u.x, y: u.y, t: '-' + dmg, c: '#ff6b5b', s: performance.now() });
  return k;
}
function heal(b, u, amt) {
  const mhp = UNITS[u.t].hp; let total = Math.min(u.start * mhp, (u.count - 1) * mhp + u.hp + amt);
  const was = u.count; u.count = Math.ceil(total / mhp); u.hp = total - (u.count - 1) * mhp;
  b.killed[u.side] = Math.max(0, b.killed[u.side] - (u.count - was) * mhp);
  if (!b.headless) b.fx.push({ x: u.x, y: u.y, t: '+' + Math.round(amt), c: '#7dff6b', s: performance.now() });
}
function blog(b, t) { if (b.headless) return; b.log.unshift(t); if (b.log.length > 30) b.log.pop(); }
const uName = (u, c) => (c || u.count) === 1 ? UNITS[u.t].n : UNITS[u.t].p;
function doAttack(b, u, t, ranged) {
  const dmg = rollDmg(b, u, t, ranged); const k = hit(b, t, dmg);
  if (ranged) u.shots--;
  blog(b, `${UNITS[u.t].i} ${uName(u)} ${ranged ? '🏹' : '⚔️'} ${UNITS[t.t].i} ${UNITS[t.t].p}: ${dmg} obrażeń${k ? `, ginie ${k}` : ''}.`);
  if (UNITS[u.t].drain && !ranged) heal(b, u, dmg * .5);
  if (!ranged && t.count > 0 && t.retal) {
    t.retal = 0;
    const d2 = rollDmg(b, t, u, false); const k2 = hit(b, u, d2);
    blog(b, `↩ ${UNITS[t.t].p} kontratakują: ${d2}${k2 ? `, ginie ${k2}` : ''}.`);
  }
}
function castSpell(b, side, key, cell) {
  const h = b.heroes[side], Sp = SPELLS[key], p = hs(h, 'pow');
  h.mana -= Sp.mana; b.spellUsed[side] = 1;
  const t = unitAt(b, cell.x, cell.y);
  if (key === 'kula') {
    let tot = 0;
    for (const u of alive(b)) if (cheb(u.x, u.y, cell.x, cell.y) <= 1) { hit(b, u, Sp.dmg(p)); tot++; }
    blog(b, `🔥 ${esc(h.name)} rzuca Kulę ognia (${Sp.dmg(p)} obrażeń, trafione oddziały: ${tot}).`);
  } else if (Sp.dmg) { const k = hit(b, t, Sp.dmg(p)); blog(b, `${Sp.i} ${esc(h.name)}: ${Sp.n} → ${UNITS[t.t].p}, ${Sp.dmg(p)} obrażeń${k ? `, ginie ${k}` : ''}.`); }
  else if (key === 'leczenie') { heal(b, t, 20 + 10 * p); blog(b, `💚 ${esc(h.name)} uzdrawia ${UNITS[t.t].p}.`); }
  else if (key === 'blogo') { t.bless = 3; blog(b, `🌟 Błogosławieństwo na ${UNITS[t.t].p}.`); }
  else if (key === 'przysp') { t.haste = 3; blog(b, `💨 Przyspieszenie na ${UNITS[t.t].p}.`); }
}
function battleOver(b) { return !alive(b, 0).length || !alive(b, 1).length; }

// --- AI w bitwie ---
function estKill(b, a, t, ranged) { const [lo, hi] = dmgRange(b, a, t, ranged); const dmg = (lo + hi) / 2; const mhp = UNITS[t.t].hp; const totHp = (t.count - 1) * mhp + t.hp; return Math.min(dmg, totHp) / mhp * UNITS[t.t].aiv / UNITS[t.t].hp * mhp + (dmg >= totHp ? 50 : 0); }
function aiSpell(b, side) {
  const h = b.heroes[side]; if (!h || b.spellUsed[side]) return;
  const p = hs(h, 'pow'), foes = alive(b, 1 - side); if (!foes.length) return;
  let best = null, bv = 0;
  for (const k of h.spells) {
    const Sp = SPELLS[k]; if (h.mana < Sp.mana) continue;
    if (Sp.tg === 'enemy') for (const f of foes) { const v = Math.min(Sp.dmg(p), f.count * UNITS[f.t].hp) * UNITS[f.t].aiv / UNITS[f.t].hp; if (v > bv) { bv = v; best = [k, f]; } }
    if (k === 'kula') for (const f of foes) { let v = 0; for (const u of alive(b)) if (cheb(u.x, u.y, f.x, f.y) <= 1) v += (u.side === side ? -1.5 : 1) * Math.min(Sp.dmg(p), u.count * UNITS[u.t].hp) * UNITS[u.t].aiv / UNITS[u.t].hp; if (v > bv) { bv = v; best = [k, f]; } }
  }
  if (best && bv > 20) castSpell(b, side, best[0], best[1]);
}
function aiAct(b, u) {
  aiSpell(b, u.side);
  if (battleOver(b) || u.count <= 0) return;
  const foes = alive(b, 1 - u.side);
  if (canShoot(b, u)) { let bt = null, bv = -1; for (const f of foes) { const v = estKill(b, u, f, true); if (v > bv) { bv = v; bt = f; } } doAttack(b, u, bt, true); return; }
  const rm = reach(b, u);
  let best = null, bv = -1;
  for (const f of foes) { const cells = meleeCells(b, u, f, rm); if (!cells.length) continue; cells.sort((a, c) => a.d - c.d); const v = estKill(b, u, f, false) + (UNITS[f.t].shots ? 40 : 0); if (v > bv) { bv = v; best = { f, c: cells[0] }; } }
  if (best) { u.x = best.c.x; u.y = best.c.y; doAttack(b, u, best.f, false); return; }
  // podejdź bliżej
  let bc = null, bd = 1e9;
  for (const [k] of rm) { const x = k % BW, y = (k / BW) | 0; let d = 1e9; for (const f of foes) d = Math.min(d, cheb(x, y, f.x, f.y)); if (d < bd || (d === bd && rm.get(k) < rm.get(bc.y * BW + bc.x))) { bd = d; bc = { x, y }; } }
  if (bc && (bc.x !== u.x || bc.y !== u.y)) { u.x = bc.x; u.y = bc.y; } else u.defending = true;
}
function finishBattle(b) {
  const winner = alive(b, 0).length ? 0 : 1;
  // zapis strat do armii
  const arrs = new Set();
  for (const u of b.units) { u.arr[u.ai].c = u.count; arrs.add(u.arr); }
  for (const a of arrs) { const keep = a.filter(s => s.c > 0); a.length = 0; a.push(...keep); }
  // nekromancja
  if (b.necro[winner] && b.heroes[winner]) {
    const raised = Math.floor(b.killed[1 - winner] * .1 / UNITS.szkielet.hp);
    if (raised > 0) { addToArmy(b.heroes[winner].army, 'szkielet', raised); b.raised = raised; }
  }
  return { winner, xp: [b.killed[1], b.killed[0]], raised: b.raised || 0 };
}
function battleHeadless(L, R) {
  const b = makeBattle({ ...L, ctrl: 'ai' }, { ...R, ctrl: 'ai' }, { headless: true });
  for (let n = 0; n < 2000 && !battleOver(b); n++) { const u = nextUnit(b); if (!u) break; aiAct(b, u); }
  if (!battleOver(b)) alive(b, 1).forEach(u => u.count = 0); // remis -> atakujący wygrywa
  return finishBattle(b);
}

/* ================= BITWA – INTERFEJS ================= */
let bResolve = null, bcs = 40, bHover = null;
const bcv = $('#bcv'), bctx = bcv.getContext('2d');
function battle(L, R, opts) {
  return new Promise(res => {
    B = makeBattle(L, R, opts); bResolve = res; B.casting = null;
    $('#battle').classList.remove('hidden');
    $('#btAuto').classList.remove('on');
    bResize();
    B.active = nextUnit(B);
    bStep();
  });
}
function bResize() {
  const r = $('#bWrap').getBoundingClientRect();
  bcs = Math.floor(Math.min(r.width / BW, r.height / BH)); bcs = Math.max(26, Math.min(bcs, 72));
  const d = Math.min(window.devicePixelRatio || 1, 2);
  bcv.width = BW * bcs * d; bcv.height = BH * bcs * d; bcv.style.width = BW * bcs + 'px'; bcv.style.height = BH * bcs + 'px';
  bctx.setTransform(d, 0, 0, d, 0, 0);
  bDraw();
}
const isPlayerTurn = () => B && B.active && B.ctrl[B.active.side] === 'player' && !B.auto;
function bStep() {
  if (!B) return;
  if (battleOver(B)) { bDraw(); setTimeout(bEnd, 500); return; }
  bHeader();
  if (isPlayerTurn()) { bDraw(); bInfoActive(); return; }
  bDraw();
  if (B.pending) return;
  B.pending = true;
  setTimeout(() => {
    if (!B) return;
    B.pending = false;
    aiAct(B, B.active); B.active = nextUnit(B); bStep();
  }, B.auto ? 180 : 420);
}
function bAfterPlayer() { B.casting = null; if (!battleOver(B)) B.active = nextUnit(B); bStep(); }
function bHeader() {
  const side = (s) => { const h = B.heroes[s]; const tot = alive(B, s).reduce((a, u) => a + u.count, 0); return `${s ? '🔴' : '🔵'} <b>${esc(B.names[s])}</b>${h ? ` <small>⚔${hs(h, 'atk')} 🛡${hs(h, 'def')} 🔮${h.mana}</small>` : ''}<br><small>${tot} jedn.</small>`; };
  $('#bLeft').innerHTML = side(0); $('#bRight').innerHTML = side(1);
  $('#bRound').innerHTML = `${B.title}<br><small>Runda ${B.round}</small>`;
  const pt = isPlayerTurn(), h = B.heroes[B.active ? B.active.side : 0];
  $('#btWait').disabled = !pt || B.active.waited;
  $('#btDef').disabled = !pt;
  $('#btSpell').disabled = !pt || !h || !h.spells.length || B.spellUsed[B.active.side];
  $('#bLog').innerHTML = B.log.slice(0, 8).map(l => `<div>${l}</div>`).join('');
}
function bInfoActive(extra) {
  const u = B.active; if (!u) return;
  const U = UNITS[u.t];
  $('#bInfo').innerHTML = (extra ? extra + '<br>' : '') + `Ruch: <b>${U.i} ${uName(u)}</b> (${u.count}) · ⚔${U.atk} 🛡${U.def} ❤${u.hp}/${U.hp} 🗡${U.min}-${U.max} 👣${spd(u)}${U.shots ? ` 🏹${u.shots}` : ''}${U.fly ? ' 🪽' : ''}<br><small class="muted">${canShoot(B, u) ? 'Dotknij wroga, aby strzelić.' : 'Dotknij pola, aby się ruszyć, lub wroga, aby zaatakować (strona = miejsce dotknięcia).'}</small>`;
}
function unitInfo(u) {
  const U = UNITS[u.t];
  return `${u.side ? '🔴' : '🔵'} <b>${U.i} ${uName(u)}</b> ×${u.count} · ⚔${U.atk} 🛡${U.def} ❤${u.hp}/${U.hp} 🗡${U.min}-${U.max} 👣${spd(u)}${U.shots ? ` 🏹${u.shots}` : ''}${U.fly ? ' 🪽latający' : ''}${U.drain ? ' 🩸wysysa życie' : ''}${u.bless ? ' 🌟' : ''}${u.haste ? ' 💨' : ''}`;
}
function bDraw() {
  if (!B) return;
  const c = bctx, s = bcs;
  c.clearRect(0, 0, BW * s, BH * s);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { c.fillStyle = (x + y) % 2 ? '#3f6e2f' : '#467835'; c.fillRect(x * s, y * s, s, s); }
  const pt = isPlayerTurn();
  let rm = null;
  if (pt && !B.casting) {
    rm = reach(B, B.active);
    c.fillStyle = 'rgba(255,255,200,.18)';
    for (const [k] of rm) c.fillRect((k % BW) * s + 1, ((k / BW) | 0) * s + 1, s - 2, s - 2);
  }
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1;
  for (let x = 0; x <= BW; x++) { c.beginPath(); c.moveTo(x * s, 0); c.lineTo(x * s, BH * s); c.stroke(); }
  for (let y = 0; y <= BH; y++) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(BW * s, y * s); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const o of B.obst) drawEmoji(c, B.obstIcon[o], (o % BW) * s + s / 2, ((o / BW) | 0) * s + s / 2, s * .7);
  // cele
  if (pt && B.casting) {
    c.fillStyle = 'rgba(160,120,255,.25)';
    for (const u of alive(B)) { const tg = SPELLS[B.casting].tg; if (tg === 'area' || (tg === 'enemy') === (u.side !== B.active.side)) c.fillRect(u.x * s, u.y * s, s, s); }
  }
  for (const u of alive(B)) {
    const px = u.x * s, py = u.y * s;
    if (u === B.active) { c.strokeStyle = '#ffe066'; c.lineWidth = 3; c.strokeRect(px + 2, py + 2, s - 4, s - 4); }
    if (pt && !B.casting && u.side !== B.active.side && (canShoot(B, B.active) || meleeCells(B, B.active, u, rm).length)) { c.fillStyle = 'rgba(255,60,40,.3)'; c.fillRect(px + 2, py + 2, s - 4, s - 4); }
    if (u.side === 1) { c.save(); c.translate(px + s / 2, 0); c.scale(-1, 1); drawEmoji(c, UNITS[u.t].i, 0, py + s / 2 - 2, s * .66); c.restore(); }
    else drawEmoji(c, UNITS[u.t].i, px + s / 2, py + s / 2 - 2, s * .66);
    const lab = String(u.count); c.font = `bold ${Math.max(10, s * .26)}px system-ui`;
    const tw = c.measureText(lab).width + 6;
    c.fillStyle = u.side ? '#a8392c' : '#2c5fa8'; c.fillRect(px + s - tw - 1, py + s - s * .32, tw, s * .3);
    c.fillStyle = '#fff'; c.fillText(lab, px + s - tw / 2 - 1, py + s - s * .17);
    if (u.defending) drawEmoji(c, '🛡️', px + 8, py + 9, s * .25);
  }
  // efekty
  const now = performance.now();
  B.fx = B.fx.filter(f => now - f.s < 900);
  for (const f of B.fx) { const a = (now - f.s) / 900; c.globalAlpha = 1 - a; c.font = `bold ${s * .32}px system-ui`; c.fillStyle = f.c; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText(f.t, f.x * s + s / 2, f.y * s + s * .3 - a * s * .5); c.fillText(f.t, f.x * s + s / 2, f.y * s + s * .3 - a * s * .5); c.globalAlpha = 1; }
  if (B.fx.length) requestAnimationFrame(bDraw);
}
function bCellFromEvent(e) { const r = bcv.getBoundingClientRect(); const fx = (e.clientX - r.left) / bcs, fy = (e.clientY - r.top) / bcs; return { x: Math.floor(fx), y: Math.floor(fy), fx, fy }; }
bcv.addEventListener('pointerup', e => {
  if (!B) return;
  const { x, y, fx, fy } = bCellFromEvent(e);
  if (x < 0 || y < 0 || x >= BW || y >= BH) return;
  const t = unitAt(B, x, y);
  if (!isPlayerTurn()) { if (t) $('#bInfo').innerHTML = unitInfo(t); return; }
  const u = B.active;
  if (B.casting) {
    const Sp = SPELLS[B.casting];
    const okT = Sp.tg === 'area' || (t && ((Sp.tg === 'enemy') === (t.side !== u.side)));
    if (!okT) { bInfoActive('<b style="color:#ff8a7a">Nieprawidłowy cel czaru.</b>'); return; }
    castSpell(B, u.side, B.casting, { x, y }); B.casting = null;
    bHeader(); bDraw();
    if (battleOver(B)) { bStep(); return; }
    bInfoActive(); return;
  }
  if (t && t.side !== u.side) {
    if (canShoot(B, u)) { doAttack(B, u, t, true); bAfterPlayer(); return; }
    const rm = reach(B, u); const cells = meleeCells(B, u, t, rm);
    if (!cells.length) { bInfoActive('<b style="color:#ff8a7a">Za daleko, by zaatakować.</b>'); return; }
    cells.sort((a, c) => Math.hypot(a.x + .5 - fx, a.y + .5 - fy) - Math.hypot(c.x + .5 - fx, c.y + .5 - fy));
    u.x = cells[0].x; u.y = cells[0].y; doAttack(B, u, t, false); bAfterPlayer(); return;
  }
  if (t) { $('#bInfo').innerHTML = unitInfo(t); return; }
  const rm = reach(B, u);
  if (rm.has(y * BW + x) && (x !== u.x || y !== u.y)) { u.x = x; u.y = y; blog(B, `${UNITS[u.t].i} ${uName(u)} przemieszczają się.`); bAfterPlayer(); }
});
bcv.addEventListener('pointermove', e => {
  if (!B || !isPlayerTurn() || e.pointerType !== 'mouse') return;
  const { x, y } = bCellFromEvent(e); const t = unitAt(B, x, y);
  if (t && t.side !== B.active.side && !B.casting) { const r = canShoot(B, B.active); const [lo, hi] = dmgRange(B, B.active, t, r); const mhp = UNITS[t.t].hp; $('#bInfo').innerHTML = unitInfo(t) + `<br>${r ? '🏹 Strzał' : '⚔️ Atak'}: ${lo}–${hi} obrażeń (zabije ok. ${Math.floor(lo / mhp)}–${Math.min(t.count, Math.floor(hi / mhp))})`; }
  else if (t) $('#bInfo').innerHTML = unitInfo(t);
});
$('#btWait').onclick = () => { if (!isPlayerTurn() || B.active.waited) return; B.active.waited = true; B.waitQ.push(B.active.id); blog(B, `${uName(B.active)} czekają.`); bAfterPlayer(); };
$('#btDef').onclick = () => { if (!isPlayerTurn()) return; B.active.defending = true; blog(B, `${uName(B.active)} bronią się.`); bAfterPlayer(); };
$('#btAuto').onclick = () => { if (!B) return; B.auto = !B.auto; $('#btAuto').classList.toggle('on', B.auto); if (B.auto && !B.pending) bStep(); else if (!B.auto) bStep(); };
$('#btSpell').onclick = async () => {
  if (!isPlayerTurn()) return;
  const h = B.heroes[B.active.side]; if (!h) return;
  const p = hs(h, 'pow');
  const list = h.spells.map(k => { const Sp = SPELLS[k]; return `<div class="row"><div class="ic">${Sp.i}</div><div class="grow"><div class="t">${Sp.n}</div><div class="d">${Sp.d(p)}</div></div><button data-sp="${k}" ${h.mana < Sp.mana ? 'disabled' : ''}>🔮${Sp.mana}</button></div>`; }).join('');
  const k = await modal({ title: `📖 Księga czarów (mana ${h.mana})`, body: list, buttons: [{ t: 'Anuluj', v: null }], onBody: (el, done) => el.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => done(b.dataset.sp)) });
  if (!k) return;
  B.casting = k; bDraw(); bInfoActive(`<b style="color:#c9a8ff">${SPELLS[k].i} ${SPELLS[k].n}: wybierz cel.</b>`);
};
async function bEnd() {
  if (!B) return;
  const b = B; const res = finishBattle(b); B = null;
  const pSide = b.ctrl[0] === 'player' ? 0 : 1;
  const won = res.winner === pSide;
  const loss = (side) => { const m = {}; for (const u of b.units) if (u.side === side && u.start > u.count) m[u.t] = (m[u.t] || 0) + u.start - u.count; return Object.entries(m).map(([t, c]) => `${UNITS[t].i}${c}`).join(' ') || 'brak'; };
  await info(won ? '🏆 Zwycięstwo!' : '💀 Porażka', `<div class="big">${won ? '🏆' : '💀'}</div>
    <p><b>Twoje straty:</b> ${loss(pSide)}</p><p><b>Straty wroga:</b> ${loss(1 - pSide)}</p>
    ${won ? `<p>⭐ Doświadczenie: +${res.xp[pSide]}</p>` : ''}${res.raised && res.winner !== pSide ? `<p class="muted">Nekromanta wskrzesił ${res.raised} szkieletów.</p>` : ''}`, 'Dalej');
  $('#battle').classList.add('hidden');
  const r = bResolve; bResolve = null;
  r({ winner: won ? 0 : 1, xp: [res.xp[pSide], res.xp[1 - pSide]] });
}

/* ================= MODALE ================= */
function modal({ title, body, buttons = [], wide = false, onBody, closable = true }) {
  return new Promise(res => {
    const back = document.createElement('div'); back.className = 'mback';
    back.innerHTML = `<div class="modal ${wide ? 'wide' : ''}"><div class="mhead"><h2>${title}</h2>${closable ? '<button class="x">✕</button>' : ''}</div><div class="mbody">${body}</div>${buttons.length ? `<div class="mfoot">${buttons.map((b, i) => `<button data-i="${i}" class="${b.cls || ''}">${b.t}</button>`).join('')}</div>` : ''}</div>`;
    $('#modalRoot').appendChild(back);
    let fin = false;
    const done = v => { if (fin) return; fin = true; back.remove(); res(v); };
    back.querySelectorAll('.mfoot button').forEach(b => b.onclick = () => done(buttons[+b.dataset.i].v));
    const x = back.querySelector('.x'); if (x) x.onclick = () => done(null);
    if (onBody) onBody(back.querySelector('.mbody'), done, back);
  });
}
const ask = (title, body, yes = 'Tak', no = 'Nie') => modal({ title, body, buttons: [{ t: no, v: false }, { t: yes, v: true, cls: 'gold' }], closable: false });
const info = (title, body, ok = 'OK') => modal({ title, body, buttons: [{ t: ok, v: true, cls: 'gold' }], closable: false });

/* ================= PANEL BOHATERA ================= */
function armyHTML(army, selId) {
  return army.map((s, i) => `<div class="stack ${selId === i ? 'sel' : ''}" data-i="${i}" title="${UNITS[s.t].p}">${UNITS[s.t].i}<b>${s.c}</b></div>`).join('') || '<span class="muted">brak oddziałów</span>';
}
function unitCard(t) {
  const U = UNITS[t];
  return `<b>${U.i} ${U.n}</b> · ⚔${U.atk} 🛡${U.def} ❤${U.hp} 🗡${U.min}-${U.max} 👣${U.spd}${U.shots ? ` 🏹${U.shots}` : ''}${U.fly ? ' 🪽' : ''}`;
}
function openHero() {
  const h = S.hero; if (!h) return;
  const nx = xpFor(h.lvl + 1), px = xpFor(h.lvl);
  const body = `<div class="center"><span style="font-size:44px">🤴</span><h3>${esc(h.name)} · poziom ${h.lvl}</h3></div>
    <div class="muted">Doświadczenie: ${h.xp} / ${nx}</div><div class="bar2"><div style="width:${(h.xp - px) / (nx - px) * 100}%"></div></div>
    <div class="stats">${['atk', 'def', 'pow', 'know'].map(k => `<div>${STATI[k]} ${STATN[k]}<b>${hs(h, k)}</b></div>`).join('')}</div>
    <div class="chips"><span class="chip">🔮 Mana ${h.mana}/${maxMana(h)}</span><span class="chip">👣 Ruch ${h.mp}/${maxMp(h)}</span><span class="chip">💪 Siła armii ${Math.round(armyPower(h.army, h))}</span></div>
    <h3>Armia</h3><div class="army" id="hArmy">${armyHTML(h.army)}</div><div id="hUnit" class="note">Dotknij oddziału, aby zobaczyć statystyki.</div>
    <h3>Czary</h3><div class="chips">${h.spells.map(k => `<span class="chip">${SPELLS[k].i} ${SPELLS[k].n}</span>`).join('') || '<span class="muted">brak – zbuduj Gildię Magów lub odwiedź kapliczkę</span>'}</div>
    <h3>Artefakty</h3><div class="chips">${h.arts.map(a => `<span class="chip">${ARTS[a].i} ${ARTS[a].n} <small class="muted">(${artDesc(a)})</small></span>`).join('') || '<span class="muted">brak</span>'}</div>`;
  modal({ title: 'Bohater', body, buttons: [{ t: 'Zamknij', v: 1 }], onBody: el => el.querySelectorAll('#hArmy .stack').forEach(d => d.onclick = () => { el.querySelector('#hUnit').innerHTML = unitCard(h.army[+d.dataset.i].t); }) });
}

/* ================= ZAMEK ================= */
let townTab = 'build';
function heroInTown(t) { const h = S.hero; return h && h.x === t.x && h.y === t.y; }
function reqMet(t, k) { const r = BLD[k].req; if (!r) return true; return Object.entries(r).every(([q, l]) => t.b[q] >= l); }
function reqStr(k) { const r = BLD[k].req; if (!r) return ''; return 'Wymaga: ' + Object.entries(r).map(([q, l]) => BLD[q].n + (BLD[q].max > 1 ? ` (poz. ${l})` : '')).join(', '); }
function openTown(t) {
  if (t.home !== 0) { // zdobyty zamek wroga – tylko garnizon
    townTab = 'army';
  }
  // nauka czarów i odnowienie many
  const h = S.hero;
  if (heroInTown(t) && t.b && t.b.gildia) {
    const learn = GUILD_SPELLS.slice(1, t.b.gildia + 1).flat().filter(k => !h.spells.includes(k));
    if (learn.length) { h.spells.push(...learn); toast('📖 Nowe czary: ' + learn.map(k => SPELLS[k].n).join(', ')); }
    h.mana = Math.max(h.mana, maxMana(h));
  }
  let sel = null; // {row:'h'|'g', i}
  modal({
    title: `${t.home === 0 ? '🏰' : '🏯'} ${t.name}`, body: '<div id="townBody"></div>', wide: true, buttons: [{ t: 'Opuść zamek', v: 1, cls: 'gold' }],
    onBody: (el, done, back) => {
      const tabsEl = document.createElement('div'); tabsEl.className = 'tabs';
      back.querySelector('.mhead').after(tabsEl);
      const render = () => {
        const tabs = t.home === 0 ? [['build', '🔨 Budowa'], ['rec', '⚔️ Rekrutacja'], ['army', '👥 Armia'], ...(t.b.targ ? [['market', '⚖️ Targ']] : []), ...(!S.hero ? [['tavern', '🍺 Tawerna']] : [])] : [['army', '👥 Armia'], ...(!S.hero ? [['tavern', '🍺 Tawerna']] : [])];
        if (!tabs.some(x => x[0] === townTab)) townTab = tabs[0][0];
        tabsEl.innerHTML = tabs.map(([k, n]) => `<button data-tab="${k}" class="${townTab === k ? 'sel' : ''}">${n}</button>`).join('');
        tabsEl.querySelectorAll('button').forEach(b => b.onclick = () => { townTab = b.dataset.tab; sel = null; render(); });
        const resLine = `<div class="note">${Object.keys(RES).map(k => `${RES[k].i} ${S.res[k]}`).join(' · ')}</div>`;
        let html = resLine;
        if (townTab === 'build') {
          html += t.builtDay === S.day ? '<div class="note">Dziś już coś zbudowano. Kolejna budowa jutro.</div>' : '<div class="note">Możesz wznieść jedną budowlę dziennie.</div>';
          for (const k of BLD_ORDER) {
            const D = BLD[k], lvl = t.b[k], maxed = lvl >= D.max;
            const icon = D.unit ? UNITS[D.unit].i : D.i;
            const desc = D.unit ? `Rekrutacja: ${UNITS[D.unit].p} (+${UNITS[D.unit].grow}/tydz.) · ${costStr(UNITS[D.unit].cost)}/szt.` : D.d(Math.min(lvl + (maxed ? 0 : 1), D.max));
            const cost = maxed ? null : D.cost[lvl];
            const can = !maxed && reqMet(t, k) && canPay(cost) && t.builtDay !== S.day;
            html += `<div class="row ${maxed ? 'done' : ''}"><div class="ic">${icon}</div><div class="grow"><div class="t">${D.n}${D.max > 1 ? ` <small>(poz. ${lvl}/${D.max})</small>` : ''}</div><div class="d">${desc}</div>
              ${maxed ? '<div class="d">✅ Zbudowano</div>' : `<div class="cost">${costStr(cost, true)}</div>${reqMet(t, k) ? '' : `<div class="d" style="color:#ff9a7a">${reqStr(k)}</div>`}`}</div>
              ${maxed ? '' : `<button data-b="${k}" ${can ? 'class="gold"' : 'disabled'}>${lvl && D.max > 1 ? 'Rozbuduj' : 'Buduj'}</button>`}</div>`;
          }
        } else if (townTab === 'rec') {
          const dest = heroInTown(t) ? 'Rekruci dołączą do armii bohatera (lub garnizonu, gdy brak miejsca).' : 'Rekruci trafią do garnizonu.';
          html += `<div class="note">${dest} Nowi rekruci przybywają co tydzień.</div>`;
          let any = false;
          for (const k of BLD_ORDER) {
            const D = BLD[k]; if (!D.unit || !t.b[k]) continue; any = true;
            const U = UNITS[D.unit], av = t.avail[D.unit] || 0;
            const maxAff = Math.min(av, ...Object.entries(U.cost).map(([r, v]) => Math.floor(S.res[r] / v)));
            html += `<div class="row"><div class="ic">${U.i}</div><div class="grow"><div class="t">${U.p}</div><div class="d">${unitCard(D.unit)}</div><div class="cost">Koszt: ${costStr(U.cost)} · Dostępne: <b>${av}</b></div>
              <div class="recRow"><button data-r="${D.unit}" data-n="1" ${maxAff >= 1 ? '' : 'disabled'}>+1</button><button data-r="${D.unit}" data-n="5" ${maxAff >= 5 ? '' : 'disabled'}>+5</button><button class="gold" data-r="${D.unit}" data-n="${maxAff}" ${maxAff ? '' : 'disabled'}>Kup max (${maxAff})</button></div></div></div>`;
          }
          if (!any) html += '<p class="muted">Najpierw zbuduj siedziby jednostek.</p>';
        } else if (townTab === 'army') {
          const h = S.hero, hin = heroInTown(t);
          html += `<div class="note">Dotknij oddziału, potem drugiego rzędu (lub oddziału tego samego typu), aby przenieść. Bohater musi mieć co najmniej jeden oddział.</div>`;
          html += `<h3>🤴 ${hin ? esc(h.name) : 'Brak bohatera w zamku'}</h3>`;
          html += hin ? `<div class="army" data-row="h">${armyHTML(h.army, sel && sel.row === 'h' ? sel.i : null)}</div>` : '';
          html += `<h3>🏰 Garnizon</h3><div class="army" data-row="g">${armyHTML(t.garrison, sel && sel.row === 'g' ? sel.i : null)}</div>`;
          html += `<div class="note" id="armyInfo">${sel ? unitCard((sel.row === 'h' ? h.army : t.garrison)[sel.i].t) : 'Garnizon broni zamku, gdy bohatera nie ma w środku.'}</div>`;
        } else if (townTab === 'market') {
          html += `<div class="note">Kurs: sprzedaż drewna/rudy 100 zł, zakup 300 zł. Klejnoty: sprzedaż 250 zł, zakup 700 zł.</div>`;
          for (const r of ['wood', 'ore', 'gems']) {
            const sell = r === 'gems' ? 250 : 100, buy = r === 'gems' ? 700 : 300;
            html += `<div class="row"><div class="ic">${RES[r].i}</div><div class="grow"><div class="t">${RES[r].n}: ${S.res[r]}</div>
              <div class="recRow"><button data-sell="${r}" data-p="${sell}" ${S.res[r] >= 1 ? '' : 'disabled'}>Sprzedaj 1 (+${sell})</button><button data-buy="${r}" data-p="${buy}" ${S.res.gold >= buy ? '' : 'disabled'}>Kup 1 (−${buy})</button></div></div></div>`;
          }
        } else if (townTab === 'tavern') {
          html += `<div class="row"><div class="ic">🤴</div><div class="grow"><div class="t">Zatrudnij bohatera</div><div class="d">Nowy bohater (poziom 1) z oddziałem 10 pikinierów.</div><div class="cost">${costStr({ gold: 2500 }, true)}</div></div><button id="hire" ${S.res.gold >= 2500 ? 'class="gold"' : 'disabled'}>Zatrudnij</button></div>`;
        }
        el.querySelector('#townBody').innerHTML = html;
        // handlers
        el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
          const k = b.dataset.b, D = BLD[k], cost = D.cost[t.b[k]]; if (!canPay(cost)) return;
          pay(cost); t.b[k]++; t.builtDay = S.day;
          if (D.unit) t.avail[D.unit] = (t.avail[D.unit] || 0) + UNITS[D.unit].grow;
          if (k === 'gildia' && heroInTown(t)) { const learn = GUILD_SPELLS[t.b.gildia].filter(s => !S.hero.spells.includes(s)); S.hero.spells.push(...learn); S.hero.mana = maxMana(S.hero); if (learn.length) toast('📖 Nowe czary: ' + learn.map(s => SPELLS[s].n).join(', ')); }
          toast(`🔨 Zbudowano: ${D.n}`); save(); updateUI(); render();
        });
        el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
          const u = b.dataset.r, n = +b.dataset.n, U = UNITS[u]; if (!n) return;
          const cost = {}; for (const r in U.cost) cost[r] = U.cost[r] * n; if (!canPay(cost) || (t.avail[u] || 0) < n) return;
          const ok = (heroInTown(t) && addToArmy(S.hero.army, u, n)) || addToArmy(t.garrison, u, n);
          if (!ok) { toast('Brak wolnych miejsc w armii i garnizonie (max 7 typów).'); return; }
          pay(cost); t.avail[u] -= n; toast(`Zrekrutowano: ${U.i} ${n} ${U.p}`); save(); updateUI(); render();
        });
        el.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { const r = b.dataset.sell; if (S.res[r] < 1) return; S.res[r]--; S.res.gold += +b.dataset.p; save(); updateUI(); render(); });
        el.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const r = b.dataset.buy, p = +b.dataset.p; if (S.res.gold < p) return; S.res.gold -= p; S.res[r]++; save(); updateUI(); render(); });
        const hire = el.querySelector('#hire'); if (hire) hire.onclick = () => {
          if (S.res.gold < 2500 || S.hero) return; S.res.gold -= 2500;
          S.hero = newHero(pick(['Edric', 'Lorelei', 'Sorsha', 'Kaspar', 'Wiesław', 'Dobrava']), t.x, t.y, [{ t: 'pikinier', c: 10 }]);
          S.hero.mp = maxMp(S.hero); revealAll(); toast('🤴 Nowy bohater gotowy do drogi!'); townTab = 'army'; save(); updateUI(); render();
        };
        el.querySelectorAll('.army').forEach(row => {
          row.onclick = (ev) => {
            const st = ev.target.closest('.stack'); const r = row.dataset.row; const h = S.hero;
            const arr = r === 'h' ? h.army : t.garrison;
            if (!sel) { if (st) { sel = { row: r, i: +st.dataset.i }; } render(); return; }
            if (sel.row === r && st && +st.dataset.i === sel.i) { sel = null; render(); return; }
            const from = sel.row === 'h' ? h.army : t.garrison;
            const s = from[sel.i];
            if (sel.row === r) { // ten sam rząd – zaznacz inny
              sel = st ? { row: r, i: +st.dataset.i } : null; render(); return;
            }
            if (sel.row === 'h' && h.army.length <= 1) { toast('Bohater musi mieć przynajmniej jeden oddział.'); sel = null; render(); return; }
            if (!addToArmy(arr, s.t, s.c)) { toast('Brak miejsca (max 7 typów oddziałów).'); sel = null; render(); return; }
            from.splice(sel.i, 1); sel = null; save(); render();
          };
        });
      };
      render();
    }
  }).then(() => { updateUI(); save(); });
}

/* ================= ZAPIS / ODCZYT ================= */
function save() { if (!S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { console.warn('Zapis nieudany', e); } }
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const o = JSON.parse(s); if (o && o.ver === 1 && o.tiles && !o.result) return o; } catch (e) { } return null; }
function startGame(state) {
  S = state; rebuildIndex(); buildTerrain(); revealAll();
  $('#menu').classList.add('hidden'); $('#app').classList.remove('hidden');
  resize();
  const h = S.hero || playerTown() || S.objs[0]; centerOn(h.x, h.y);
  preview = null; setStatus(''); updateUI(); save();
}
function exportSave() {
  if (!S) return;
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `wladcy-krain-zapis-dzien-${S.day}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (o.ver !== 1 || !o.tiles) throw 0; delete o.result; if (o.over === 'shown') o.over = null; startGame(o); toast('Wczytano zapis z pliku.'); }
  catch { toast('Nieprawidłowy plik zapisu.'); }
  e.target.value = '';
});

/* ================= MENU ================= */
const HELP = `<p><b>Cel:</b> zdobądź wrogi zamek <b>Mrokowice</b> 🏯 (prawy dolny róg mapy). Przegrywasz, gdy stracisz swój zamek.</p>
<p><b>Mapa:</b> dotknij pola, aby wyznaczyć trasę (zielone kropki – dziś, czerwone – kolejne dni). Dotknij ponownie, aby ruszyć. Przeciągnij palcem, aby przesuwać mapę. Mini-mapa w rogu też działa.</p>
<p><b>Zbieraj:</b> surowce 💰🪵🪨💎, skrzynie 🧰, artefakty 🏺. Przejmuj kopalnie (codzienny dochód). Kapliczki ⛩️ uczą czarów, ołtarze 🗿 i kamienie 🔷 wzmacniają bohatera, studnie ⛲ odnawiają manę.</p>
<p><b>Potwory</b> pilnują pól wokół siebie – wejście obok nich wywołuje walkę.</p>
<p><b>Zamek:</b> jedna budowla dziennie. Co 7 dni przybywają rekruci. Gildia Magów uczy czarów. Garnizon broni zamku pod nieobecność bohatera – wróg zaatakuje!</p>
<p><b>Bitwa:</b> dotknij pola, aby ruszyć oddział, albo wroga, aby zaatakować (oddział podejdzie od strony, którą dotkniesz). Łucznicy strzelają z dystansu (w zwarciu tracą połowę siły). Każdy oddział oddaje jeden kontratak na rundę. Raz na rundę bohater może rzucić czar.</p>
<p><b>Zapis:</b> gra zapisuje się automatycznie w pamięci przeglądarki na tym komputerze. Wyczyszczenie historii/danych przeglądania usuwa zapis – zaczynasz od zera. W menu możesz też pobrać zapis do pliku.</p>`;
function showMenu() {
  S = null; B = null;
  $('#app').classList.add('hidden'); $('#battle').classList.add('hidden'); $('#menu').classList.remove('hidden');
  $('#modalRoot').innerHTML = '';
  const sv = loadSave();
  const el = $('#menuButtons');
  el.innerHTML = `${sv ? `<button class="gold" id="mCont">▶ Kontynuuj <small>(${dateFor(sv.day)})</small></button>` : ''}
    <div class="muted" style="font-size:13px;margin-top:4px">Poziom trudności nowej gry:</div>
    <div class="diffRow">${DIFF.map((d, i) => `<button data-d="${i}" class="${i === menuDiff ? 'sel' : ''}">${d.n}</button>`).join('')}</div>
    <button id="mNew" ${sv ? '' : 'class="gold"'}>⚔️ Nowa gra</button>
    <button id="mImp">📂 Wczytaj zapis z pliku</button>
    <button id="mHelp">❓ Jak grać</button>`;
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { menuDiff = +b.dataset.d; showMenu(); });
  if (sv) $('#mCont').onclick = () => startGame(sv);
  $('#mNew').onclick = async () => {
    if (sv && !(await ask('Nowa gra', 'Rozpocząć nową grę? Obecny zapis zostanie usunięty.', 'Tak, od zera', 'Anuluj'))) return;
    localStorage.removeItem(SAVE_KEY);
    startGame(genWorld((Math.random() * 2 ** 31) | 0, menuDiff));
    info('⚔️ Witaj, władco!', `<p>Jesteś panem zamku <b>Złotogród</b> 🏰. Na południowym wschodzie nekromanta <b>Mortis</b> 🦹 gromadzi armię nieumarłych w <b>Mrokowicach</b> 🏯.</p><p>Rozbuduj zamek, zbieraj surowce, werbuj wojsko i zdobądź twierdzę wroga!</p><div class="note">Wskazówka: dotknij swojego zamku, aby budować i rekrutować. Na początek zbuduj Wieżę łuczników.</div>`, 'Do dzieła!');
  };
  $('#mImp').onclick = () => $('#importFile').click();
  $('#mHelp').onclick = () => info('❓ Jak grać', HELP);
}
function dateFor(day) { const d = day - 1; return `M${Math.floor(d / 28) + 1} T${Math.floor(d % 28 / 7) + 1} D${d % 7 + 1}`; }
async function openMenu() {
  if (busy) return;
  const v = await modal({
    title: '☰ Menu', body: `<div class="note">Gra zapisuje się automatycznie w pamięci tej przeglądarki (localStorage). Wyczyszczenie danych przeglądania = start od zera.</div><p class="center muted"><b style="color:var(--gold)">PM MIKER STUDIO</b><br>Pomysły zmieniam w kod</p>`,
    buttons: [{ t: '💾 Pobierz zapis (plik)', v: 'exp' }, { t: '❓ Pomoc', v: 'help' }, { t: '🏠 Menu główne', v: 'main' }, { t: '🗑️ Nowa gra od zera', v: 'new', cls: 'red' }]
  });
  if (v === 'exp') exportSave();
  if (v === 'help') info('❓ Jak grać', HELP);
  if (v === 'main') { save(); showMenu(); }
  if (v === 'new' && await ask('Nowa gra', 'Usunąć bieżący zapis i zacząć od zera?', 'Usuń i zacznij', 'Anuluj')) { localStorage.removeItem(SAVE_KEY); showMenu(); }
}

/* ================= WEJŚCIE ================= */
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 8) drag.moved = true;
  if (drag.moved) { cam.x = drag.cx - dx; cam.y = drag.cy - dy; clampCam(); dirty = true; }
});
cv.addEventListener('pointerup', e => {
  if (!drag) return; const moved = drag.moved; drag = null;
  if (moved) return;
  const r = cv.getBoundingClientRect();
  onTileTap(Math.floor((e.clientX - r.left + cam.x) / TS), Math.floor((e.clientY - r.top + cam.y) / TS));
});
cv.addEventListener('pointercancel', () => drag = null);
const miniMove = e => { const r = mini.getBoundingClientRect(); centerOn((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); };
mini.addEventListener('pointerdown', e => { e.stopPropagation(); miniMove(e); mini.setPointerCapture(e.pointerId); mini._d = 1; });
mini.addEventListener('pointermove', e => { if (mini._d) miniMove(e); });
mini.addEventListener('pointerup', () => mini._d = 0);
window.addEventListener('keydown', e => {
  if (!S || $('#app').classList.contains('hidden') || $('#modalRoot').children.length || B) return;
  const st = 80;
  if (e.key === 'ArrowLeft') cam.x -= st; else if (e.key === 'ArrowRight') cam.x += st; else if (e.key === 'ArrowUp') cam.y -= st; else if (e.key === 'ArrowDown') cam.y += st;
  else if (e.key === 'e' || e.key === 'E') { endTurn(); return; } else if (e.key === 'h' || e.key === 'H') { openHero(); return; } else return;
  clampCam(); dirty = true;
});
$('#bHero').onclick = () => { if (!busy) openHero(); };
$('#bTown').onclick = () => { if (busy || !S) return; const t = ownedTowns(0)[0]; if (!t) return; centerOn(t.x, t.y); if (heroInTown(t) || t.home === 0) openTown(t); };
$('#bCenter').onclick = () => { if (!S) return; const h = S.hero || ownedTowns(0)[0]; if (h) centerOn(h.x, h.y); };
$('#bEnd').onclick = () => endTurn();
$('#bMenu').onclick = () => openMenu();
window.addEventListener('resize', resize);
window.addEventListener('beforeunload', () => { if (S && !B) save(); });

showMenu();
requestAnimationFrame(loop);

// eksport dla testów
window.__game = { aiPickTarget, battle, openTown, playerTown, get S() { return S; }, genWorld, battleHeadless, startGame, endTurn, onTileTap, get B() { return B; } };
