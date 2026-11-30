/**
 * LightTillDawnLevels - the pure rules of "Light Till Dawn" (L03-09-07). No imports, no DOM:
 * node tests drive this module directly (untracked/november-impl/P-120/tests/science.mjs).
 * Spec: LightTillDawnGame.design.md section 1 (science), 2 (house), 6 (hours), 7 (hint checks).
 *
 *   METALS, ELECTROLYTES, LOADS      the two metal ladders, electrolyte r0 and charge, load curves
 *   makeJar(spec)                    a jar from { a, b, el, sa, sb, warm, diluted, catalyst, wall, bridge, f }
 *   jarE(jar), jarR(jar)             a jar's EMF now (Levelling) and its internal resistance
 *   packFrom(jars, links)            normalise slots + links into parallel groups of series strings
 *   solve(pack, load, short)         the load voltage and every current (bisection, 60 steps)
 *   deviceState(load, mA)            dark/faint/glow/bright, silent/crackle/plays, fan off/on
 *   newNight(hour), stepNight(s, dt) the night: clock (game hours), drain, ledger, goal tracking
 *   chargeStep(s, crank, dt)         the 4 AM dynamo recharge (effort vs stored)
 *   HOURS, HOUSE, STOCK              hour presets and the one house map (KH units)
 *   goalState(s), scoreHour(log)     goal flags per hour; stars 1..3
 *   HINT_CHECKS                      pure trouble checks for Ajji's hints (state -> bool)
 *   jarLabel(jar), packLabel(s)      the failure label at the jar / on the pack
 *   ROUTES, playRoute(s, name)       autopilot routes as abstract ops; the pure player for node
 *   seeded(seed)                     mulberry32 PRNG (no crypto)
 *
 * Units: volts; ohms; currents in mA (1000 V / R); charge in game mAh
 * (mA x game hours); time in game hours (1 game hour = 40 s of play, CLOCK.realPerHour).
 * State is plain JSON.
 */

// -- 1.1 Metals and electrolytes ---------------------------------------------------------------

/** Height on the fruit ladder (volts above copper); the Daniell ladder is separate. */
export const METALS = {
  zinc: { name: 'zinc', h: 0.95, daniell: 1.1, Q: 6 },
  iron: { name: 'iron', h: 0.5, Q: 6 },
  foil: { name: 'foil', h: 0.5, Q: 6 },
  copper: { name: 'copper', h: 0, daniell: 0, Q: Infinity },
};
/** r0 (plate size 1) and the charge the liquid side holds (game mAh, plate size 1). */
export const ELECTROLYTES = {
  lemon: { name: 'lemon', r0: 400, Q: 4, ions: true },
  vinegar: { name: 'vinegar', r0: 300, Q: 6, ions: true },
  salt: { name: 'salt water', r0: 150, Q: Infinity, ions: true },
  daniell: { name: 'Daniell', r0: 40, Q: 14, ions: true },
  sugar: { name: 'sugar water', r0: 20000, Q: Infinity, ions: false },
  water: { name: 'clean water', r0: 20000, Q: Infinity, ions: false },
};
export const NOWALL_EAT = 8;       // mA: the zinc eaten locally in a one-jar Daniell mix (all heat)
export const NOBRIDGE_T = 1 / 40;  // game hours of flow before a bridgeless Daniell stops (1 s of play)

export function makeJar(spec = {}) {
  const el = spec.el || null;
  const j = {
    a: spec.a || null, b: spec.b || null, el,
    sa: spec.sa || spec.s || 1, sb: spec.sb || spec.s || 1,
    warm: !!spec.warm, diluted: !!spec.diluted, catalyst: !!spec.catalyst,
    wall: spec.wall !== false, bridge: spec.bridge !== false,
    temp: 25, nbT: 0,
  };
  j.Q0 = jarQ0(j);
  j.Q = j.Q0 * (spec.f ?? 1);
  return j;
}

export function jarComplete(j) { return !!(j && j.a && j.b && j.el && !j.away); }   // away: carried off the bench (hour 4)
export function jarSize(j) { return Math.min(j.sa || 1, j.sb || 1); }

/** The plate that is eaten (the more active metal): 'a' | 'b' | null (same height). */
function anode(j) {
  const ha = METALS[j.a]?.h ?? 0, hb = METALS[j.b]?.h ?? 0;
  return ha > hb ? 'a' : hb > ha ? 'b' : null;
}

export function jarQ0(j) {
  if (!jarComplete(j)) return 0;
  const an = anode(j);
  if (!an) return 0;
  const m = METALS[j[an]], s = an === 'a' ? j.sa : j.sb;
  const metalQ = m.Q * s;
  const elQ = ELECTROLYTES[j.el].Q * jarSize(j) * (j.el === 'daniell' ? 1 : 1);
  return Math.min(metalQ, elQ);
}

/** Full-charge EMF: |h(a) - h(b)|; Daniell uses its own ladder (zinc-copper only: 1.10 V). */
export function jarE0(j) {
  if (!jarComplete(j)) return 0;
  if (j.el === 'daniell') {
    const da = METALS[j.a].daniell, db = METALS[j.b].daniell;
    if (da == null || db == null) return 0;
    return Math.abs(da - db);
  }
  return Math.abs(METALS[j.a].h - METALS[j.b].h);
}

/** The Levelling: E falls as the jar runs (f = Q / Q0); at Q = 0 the Hill is flat. */
export function levelK(f) {
  if (f > 0.1) return 0.85 + 0.15 * f;
  return Math.max(0, (f / 0.1) * 0.85);
}

/** EMF now, as the outside circuit sees it (no wall: 0; no bridge: 0 after its first second). */
export function jarE(j) {
  if (!jarComplete(j)) return 0;
  if (j.el === 'daniell' && !j.wall) return 0;
  if (j.el === 'daniell' && !j.bridge && j.nbT >= NOBRIDGE_T) return 0;
  const f = j.Q0 > 0 ? j.Q / j.Q0 : 0;
  return jarE0(j) * levelK(f);
}

export function jarR(j) {
  if (!jarComplete(j)) return Infinity;
  let r = ELECTROLYTES[j.el].r0 / jarSize(j);
  if (j.warm) r *= 0.5;
  if (j.diluted) r *= 2;
  else if (j.dil > 0) r *= 1 + j.dil;   // the roof drip (hour 2): r grows as rain fills the jar
  return r;            // catalyst: no change at all
}

/** The Hill card's volts (what the jar would give, before any outside rule hides it). */
export function jarHill(j) { return jarComplete(j) ? jarE(j) : 0; }

// -- 1.2 Pack and solve ------------------------------------------------------------------------

export const LOADS = {
  none: () => 0,
  led: (V) => (V <= 1.8 ? 0 : (1000 * (V - 1.8)) / 100),
  radio: (V) => (1000 * Math.max(0, V)) / 350,
  fan: (V) => (1000 * Math.max(0, V)) / 10,
};
const SHORT_R = 0.5;
/** A load name, or an array of loads in parallel (hour 2: the radio and the fan on one pack). */
function loadFn(load) {
  if (Array.isArray(load)) { const fs = load.map((q) => LOADS[q] || LOADS.none); return (V) => fs.reduce((a, f) => a + f(V), 0); }
  return LOADS[load] || LOADS.none;
}

/**
 * jars: slot array (null = empty); links: between slot i and i+1: 'row' | 'side' | 'none'.
 * The pack is the linked group holding the first complete jar (the terminals sit there).
 * Strings = maximal row-linked runs; side links put the strings in parallel. A string with a
 * missing part is open (carries nothing). Returns { slots, strings: [{ slots, E, R, open }] }.
 */
export function packFrom(jars, links = []) {
  const n = jars.length;
  const first = jars.findIndex((j) => jarComplete(j));
  if (first < 0) return { slots: [], strings: [] };
  // the linked group around `first`
  let lo = first, hi = first;
  const linked = (i) => i >= 0 && i < n - 1 && (links[i] === 'row' || links[i] === 'side') && jars[i] && jars[i + 1];
  while (linked(lo - 1)) lo--;
  while (linked(hi)) hi++;
  const strings = [];
  let cur = [lo];
  for (let i = lo; i < hi; i++) {
    if (links[i] === 'row') cur.push(i + 1);
    else { strings.push(cur); cur = [i + 1]; }
  }
  strings.push(cur);
  const slots = [];
  for (let i = lo; i <= hi; i++) slots.push(i);
  return {
    slots,
    strings: strings.map((ss) => {
      const open = ss.some((i) => !jarComplete(jars[i]));
      return { slots: ss, open, E: open ? 0 : ss.reduce((a, i) => a + jarE(jars[i]), 0), R: open ? Infinity : ss.reduce((a, i) => a + jarR(jars[i]), 0) };
    }),
  };
}

/**
 * Solve the pack on a load (+ an optional bare wire across the terminals).
 * sum over closed strings (E_s - V) / R_s = I_load(V) + I_short(V). A weak string can run
 * backwards (negative current). Returns { V, I (load mA), Ishort, strings: [mA per string], total }.
 */
export function solve(pack, load = 'led', short = false) {
  const live = pack.strings.filter((s) => !s.open && Number.isFinite(s.R));
  const L = loadFn(load);
  const Is = (V) => (short ? (1000 * Math.max(0, V)) / SHORT_R : 0);
  if (!live.length) return { V: 0, I: 0, Ishort: 0, strings: pack.strings.map(() => 0), total: 0 };
  const f = (V) => live.reduce((a, s) => a + (1000 * (s.E - V)) / s.R, 0) - L(V) - Is(V);
  let lo = 0, hi = Math.max(0.0001, ...live.map((s) => s.E));
  if (f(lo) <= 0) hi = 0;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  const V = (lo + hi) / 2;
  const strings = pack.strings.map((s) => (!s.open && Number.isFinite(s.R) ? (1000 * (s.E - V)) / s.R : 0));
  const I = L(V), Ishort = Is(V);
  return { V, I, Ishort, strings, total: I + Ishort };
}

export function deviceState(load, mA) {
  if (load === 'led') return mA < 0.05 ? 'dark' : mA < 0.3 ? 'faint' : mA < 1.5 ? 'glow' : 'bright';
  if (load === 'radio') return mA < 2 ? 'silent' : mA < 6 ? 'crackle' : 'plays';
  if (load === 'fan') return mA < 300 ? 'off' : 'on';
  return 'none';
}
export const ROOM_LIGHT = { dark: 0, faint: 0.2, glow: 0.6, bright: 1 };
export const FAN_NEEDS = 300;
export const RADIO_NEEDS = 6;
export const LED_NEEDS = 1.8;

/** Current through each slot of the pack (mA; same along a string). */
export function slotCurrents(pack, sol) {
  const out = {};
  pack.strings.forEach((s, k) => s.slots.forEach((i) => { out[i] = sol.strings[k] || 0; }));
  return out;
}

/** One-line readout of a pack on its load: { V, mA, state, word }. */
export function readout(jars, links, load = 'led', short = false) {
  const pack = packFrom(jars, links);
  const sol = solve(pack, load, short);
  const st = deviceState(load, sol.I);
  return { V: sol.V, mA: sol.I, Ishort: sol.Ishort, state: st, jars: pack.slots.length, strings: pack.strings.length, pack, sol };
}

// -- 1.4 Clock + 2 House ---------------------------------------------------------------------

export const CLOCK = { realPerHour: 40, ff: 6, start: 20 };   // 8 PM = 20.0 h on the wall clock

/** One house map for all hours (KH, x right, y up; ground floor y = 0). */
export const HOUSE = {
  W: 34, floorH: 3.2, loftY: 3.2, roofY: 5.6,
  ladder: { x: 7, x0: 6.75, x1: 7.25 },
  loft: { x0: 6.2, x1: 15.8 },
  rooms: [
    { id: 'room', name: 'Kabir\u2019s room', x0: 0, x1: 6, y0: 0, y1: 3.2 },
    { id: 'kitchen', name: 'kitchen', x0: 6, x1: 16, y0: 0, y1: 3.2 },
    { id: 'loft', name: 'loft', x0: 6.2, x1: 15.8, y0: 3.2, y1: 5.4 },
    { id: 'verandah', name: 'verandah', x0: 16, x1: 27, y0: 0, y1: 3.2, open: true },
    { id: 'outside', name: 'outside', x0: 27, x1: 34, y0: 0, y1: 6, outside: true },
  ],
  walls: [{ x: 6, door: true }, { x: 16, door: true }],
  bench: { x0: 9, x1: 13, act: 10.6, top: 1.0 },
  lanternBench: 12.55,
  hook: { x: 2.6, y: 2.05 },
  bed: { x0: 0.4, x1: 2.9 },
  window: { x: 4.4, y: 1.7 },
  stove: 14.5, bucket: 15.5,
  shelf: { x0: 13.4, x1: 15.9, y: 2.15 },
  drips: [10.5, 12.5],
  labBox: 11,
  chair: 18.2, radio: 22, fan: 25, dynamo: 19.6,
  gate: 30.5,
  start: { x: 8.2, y: 0 },
};

export function roomAt(x, y) {
  if (y >= HOUSE.loftY - 0.01 && x >= HOUSE.loft.x0 && x <= HOUSE.loft.x1) return 'loft';
  for (const r of HOUSE.rooms) if (r.id !== 'loft' && x >= r.x0 && x < r.x1) return r.id;
  return 'outside';
}

// -- 6 Hours (presets) -------------------------------------------------------------------------

/** Bench stock item ids: metal-size, or an electrolyte. */
export const STOCK = {
  'zinc-s': { kind: 'metal', metal: 'zinc', s: 1, name: 'small zinc' },
  'zinc-b': { kind: 'metal', metal: 'zinc', s: 2, name: 'big zinc' },
  'copper-s': { kind: 'metal', metal: 'copper', s: 1, name: 'small copper' },
  'copper-b': { kind: 'metal', metal: 'copper', s: 2, name: 'big copper' },
  'iron-s': { kind: 'metal', metal: 'iron', s: 1, name: 'iron nail' },
  'foil-s': { kind: 'metal', metal: 'foil', s: 1, name: 'foil' },
  lemon: { kind: 'el', el: 'lemon', name: 'lemon' },
  vinegar: { kind: 'el', el: 'vinegar', name: 'vinegar' },
  salt: { kind: 'el', el: 'salt', name: 'salt water' },
  sugar: { kind: 'el', el: 'sugar', name: 'sugar water' },
  daniell: { kind: 'el', el: 'daniell', name: 'copper sulfate' },
};

export const HOURS = {
  1: {
    n: 1, name: 'Light your room', clock: '8 PM', t0: 0, t1: 2, ready: true,
    // the order on the bench: copper sits next to copper (the temptation)
    stock: [['zinc-s', 3], ['copper-s', 3], ['iron-s', 2], ['zinc-b', 1], ['copper-b', 1], ['lemon', 4], ['sugar', 1]],
    slots: 6, load: 'led',
    objectives: ['Build a jar at the bench', 'The LED needs 1.8 V', 'Hang the lantern in Kabir\u2019s room', 'Keep it lit till 10'],
    zincLine: null,
  },
  // Hours 2 and 3: two packs on one bench. Slots 0-2 = the lantern's own jars (it hangs in Kabir's
  // room on its cable); slots 3-8 = the wire pack, which feeds whatever the spool wires reach.
  // The link between slot 2 and 3 is locked (the two packs never join).
  2: {
    n: 2, name: 'The storm warning', clock: '10 PM', t0: 2, t1: 4, ready: true,
    slots: 9, groups: [{ id: 'lamp', slots: [0, 1, 2], load: 'led' }, { id: 'wire', slots: [3, 4, 5, 6, 7, 8] }], lock: [2],
    stock: [['zinc-s', 6], ['copper-s', 6], ['zinc-b', 2], ['copper-b', 2], ['lemon', 3], ['salt', 2], ['daniell', 0]],
    preset: { jars: { 0: 'lemonZC', 1: 'lemonZC', 2: 'lemonZC' }, links: { 0: 'row', 1: 'row' } },
    loftKits: 6, bucket: true, spools: 2, radioOn: false, start: 8.2,
    broadcast: [2.5, 3.5], reachK: 0.75, holdK: 0.9,
    drip: { slot: 5, t: 2 + 40 / 60, k: 0.25 },
    objectives: ['The radio needs 6 mA', 'Lay a wire to the radio', 'Keep it on till 11:30', 'Keep Kabir\u2019s room lit'],
    zincLine: 0.25,
  },
  3: {
    n: 3, name: 'Kabir\u2019s shortcuts', clock: 'Midnight', t0: 4, t1: 6, ready: true,
    slots: 9, groups: [{ id: 'lamp', slots: [0, 1, 2], load: 'led' }, { id: 'wire', slots: [3, 4, 5, 6, 7, 8] }], lock: [2],
    stock: [['zinc-b', 0], ['copper-s', 0], ['daniell', 0], ['lemon', 2], ['salt', 1]],
    preset: {
      jars: { 0: 'lemonZC', 1: 'lemonZC', 2: 'lemonZC', 3: 'danB', 4: 'danB', 5: 'danB', 6: 'danB', 7: 'danB', 8: 'danB' },
      links: { 0: 'row', 1: 'row', 3: 'row', 4: 'row', 5: 'side', 6: 'row', 7: 'row' }, spools: ['radio', 'bench'],
    },
    loftKits: 1, bucket: false, spools: 2, radioOn: false, start: 20.2,
    broadcast: [4.5, 5.5], reachK: 0.6, holdK: 0.8,
    race: { t: 4 + 8 / 60, slot: 4 }, trip: 4 + 40 / 60, shortGrace: 0.2,
    objectives: ['Kabir is at the bench!', 'Take the bare wire off', 'Rebuild the jar with a wall', 'Radio on till 1:30'],
    zincLine: 0.3,
  },
  // Hour 4: half-spent jars. The lantern burns on its own tired lemons (slots 0-2); the wire pack
  // (2 strings of 3 Daniell at 35%) feeds the radio. The second spool can carry the wire pack to the
  // lantern (clipLamp): then the LED runs on the wire pack. No fresh parts (spent: a cleared jar is gone).
  4: {
    n: 4, name: 'Make it last till morning', clock: '2 AM', t0: 6, t1: 8, ready: true, spent: true,
    slots: 9, groups: [{ id: 'lamp', slots: [0, 1, 2], load: 'led' }, { id: 'wire', slots: [3, 4, 5, 6, 7, 8] }], lock: [2],
    stock: [['daniell', 0], ['lemon', 0]],
    preset: {
      jars: { 0: 'lemonSpent', 1: 'lemonSpent', 2: 'lemonSpent', 3: 'danSpent', 4: 'danSpent', 5: 'danSpent', 6: 'danSpent', 7: 'danSpent', 8: 'danSpent' },
      links: { 0: 'row', 1: 'row', 3: 'row', 4: 'row', 5: 'side', 6: 'row', 7: 'row' }, spools: ['radio', 'bench'],
    },
    loftKits: 0, bucket: false, spools: 2, radioOn: true, start: 12.2,
    forecast: true, lampWire: true, stove: true, takeSlot: 3, catalyst: 6 + 1 / 60, warmOffer: 6 + 30 / 60, warmFor: 0.6,
    objectives: ['Kabir\u2019s light must reach 4 AM', 'Forecast: dark at {fc}', 'Save the zinc', 'Hold till 4'],
    zincLine: 0.1,
  },
  // Hour 5: the Daniell strings nearly flat (10%), the lantern wired to them; the lantern's lemons dead.
  // Kabir has put a dead lemon jar into the charge set (slot 2, side by side). The bicycle dynamo on
  // the verandah charges the wire pack while Kabir is on the bike (the charge switch; the LED waits).
  5: {
    n: 5, name: 'Charge it again', clock: '4 AM', t0: 8, t1: 10, ready: true, spent: true,
    slots: 9, groups: [{ id: 'lamp', slots: [0, 1], load: 'led' }, { id: 'wire', slots: [2, 3, 4, 5, 6, 7, 8] }], lock: [1],
    stock: [['daniell', 0], ['lemon', 0]],
    preset: {
      jars: { 0: 'lemonDead', 1: 'lemonDead', 2: 'lemonDead', 3: 'danSpent', 4: 'danSpent', 5: 'danSpent', 6: 'danSpent', 7: 'danSpent', 8: 'danSpent' },
      links: { 0: 'row', 2: 'side', 3: 'row', 4: 'row', 5: 'side', 6: 'row', 7: 'row' }, spools: ['lamp'],
    },
    loftKits: 0, bucket: false, spools: 1, radioOn: false, start: 17.2,
    forecast: true, lampWire: true, dynamo: true, laddoos: 16,
    objectives: ['Get on the bike (Act)', 'Push above the Hill', 'Store enough for 2 hours', 'Back to the LED'],
    zincLine: null,
  },
};

/** A fresh night state for an hour (plain JSON). */
export function newNight(n = 1) {
  const h = HOURS[n] || HOURS[1];
  const stock = {};
  for (const [id, k] of h.stock || []) stock[id] = k;
  const st = {
    v: 1, hour: h.n, t: h.t0, t0: h.t0, t1: h.t1,
    stockOrder: (h.stock || []).map((q) => q[0]), stock,
    jars: Array.from({ length: h.slots || 6 }, () => null),
    links: Array.from({ length: (h.slots || 6) - 1 }, () => 'none'),
    load: h.load || 'led', short: false,
    lantern: 'bench',               // bench | carry | hook
    ledger: { job: 0, heat: 0, zinc: 0, heatShort: 0, heatMix: 0 },
    led: { V: 0, mA: 0, state: 'dark' },
    goal: { reached: false, at: null, held: true, lostAt: null, litHung: 0 },
    seen: {},                       // failure kinds met (samemetal, sugar, onejar, twojars, bigjar, ...)
    done: false,
  };
  if (h.groups) Object.assign(st, groupNight(h, st));
  return st;
}

/** Wall-clock text for game time t (hours since 8 PM). */
export function clockText(t) {
  const h24 = (CLOCK.start + Math.floor(t + 1e-6)) % 24;
  const m = Math.floor(((t + 1e-6) % 1) * 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return h12 + ':' + String(m).padStart(2, '0') + (h24 >= 12 && h24 < 24 ? ' PM' : ' AM');
}

// -- Bench operations (pure; the scene calls these, so do the routes) -------------------------------

/** Put a stock item into a slot: a metal fills plate a then b; a liquid fills the jar. false = no room. */
export function place(s, item, slot) {
  const it = STOCK[item];
  if (!it || !(s.stock[item] > 0) || slot < 0 || slot >= s.jars.length) return false;
  if (HOURS[s.hour] && HOURS[s.hour].spent) {
    if (s.jars[slot]) return false;
    const k = (s.aside || []).findIndex((q) => (item === 'daniell') === (q.el === 'daniell'));
    if (k < 0) return false;
    s.jars[slot] = s.aside.splice(k, 1)[0]; s.stock[item]--; s.fc = null; noteSeen(s);
    return true;
  }
  let j = s.jars[slot];
  const parts = j ? { a: j.a, b: j.b, el: j.el, sa: j.sa, sb: j.sb } : { a: null, b: null, el: null, sa: 1, sb: 1 };
  if (it.kind === 'metal') {
    if (!parts.a) { parts.a = it.metal; parts.sa = it.s; } else if (!parts.b) { parts.b = it.metal; parts.sb = it.s; } else return false;
  } else {
    if (parts.el) return false;
    parts.el = it.el;
  }
  s.stock[item]--;
  s.jars[slot] = makeJar(parts);
  noteSeen(s);
  return true;
}

/** Empty a slot back into the stock (a spent part comes back as it was). */
export function clearSlot(s, slot) {
  const j = s.jars[slot];
  if (!j) return false;
  if (HOURS[s.hour] && HOURS[s.hour].spent) {
    // hours 4-5: a used jar is set aside whole (its charge stays in it); placing that kind again brings it back
    const id = j.el === 'daniell' ? 'daniell' : 'lemon';
    (s.aside || (s.aside = [])).push(j); s.stock[id] = (s.stock[id] || 0) + 1;
    s.jars[slot] = null; s.fc = null; noteSeen(s); return true;
  }
  const back = (metal, size) => { const id = metal + '-' + (size > 1 ? 'b' : 's'); if (STOCK[id]) s.stock[id] = (s.stock[id] || 0) + 1; };
  if (j.a) back(j.a, j.sa);
  if (j.b) back(j.b, j.sb);
  // a one-jar mix (no wall) spoils its copper sulfate: it does not go back (hour 3: fetch a new kit)
  if (j.el && !(j.el === 'daniell' && !j.wall)) { const id = Object.keys(STOCK).find((k) => STOCK[k].kind === 'el' && STOCK[k].el === j.el); if (id) s.stock[id] = (s.stock[id] || 0) + 1; }
  s.jars[slot] = null;
  // hour 1 clears the links too; later hours keep the bench wires (refill the slot and the string is back)
  if (!s.groups) {
    if (slot > 0) s.links[slot - 1] = 'none';
    if (slot < s.links.length) s.links[slot] = 'none';
  }
  noteSeen(s);
  return true;
}

export const LINK_CYCLE = ['none', 'row', 'side'];
export function cycleLink(s, i) {
  if (i < 0 || i >= s.links.length || (s.lock && s.lock.includes(i))) return null;
  const k = LINK_CYCLE.indexOf(s.links[i]);
  s.links[i] = LINK_CYCLE[(k + 1) % LINK_CYCLE.length];
  noteSeen(s);
  return s.links[i];
}
export function setLink(s, i, to) {
  if (i < 0 || i >= s.links.length || !LINK_CYCLE.includes(to) || (s.lock && s.lock.includes(i))) return false;
  s.links[i] = to; noteSeen(s); return true;
}

/** Remember which failure kinds the learner met (for the end card's Try-again line). */
function noteSeen(s) {
  for (const j of s.jars) {
    if (!j) continue;
    if (j.a && j.b && j.a === j.b) s.seen.samemetal = true;
    if (j.el === 'sugar' || j.el === 'water') s.seen.sugar = true;
  }
  const r = readout(s.jars, s.links, s.load, s.short);
  if (r.jars === 1 && r.state === 'dark' && jarComplete(s.jars[r.pack.slots[0]]) && jarSize(s.jars[r.pack.slots[0]]) > 1) s.seen.bigjar = true;
  if (r.jars === 1 && r.state === 'dark') s.seen.onejar = true;
  if (r.state === 'faint') s.seen.twojars = true;
}

// -- 1.3 The night step ------------------------------------------------------------------------

/**
 * Advance the night by dt game hours: solve, drain each jar by its current, keep the ledger,
 * track the goal. s.lantern decides where the LED is (only 'hook' lights Kabir's room).
 */
export function stepNight(s, dt) {
  if (s.done || dt <= 0) return s;
  if (s.groups) return stepNight2(s, dt);
  const jars = s.jars;
  const pack = packFrom(jars, s.links);
  const sol = solve(pack, s.load, s.short);
  const cur = slotCurrents(pack, sol);
  for (let i = 0; i < jars.length; i++) {
    const j = jars[i];
    if (!jarComplete(j)) continue;
    const I = cur[i] || 0;
    let eat = Math.abs(I);
    if (j.el === 'daniell' && !j.wall) { eat += NOWALL_EAT; s.ledger.heat += NOWALL_EAT * dt; s.ledger.heatMix += NOWALL_EAT * dt; }
    if (j.el === 'daniell' && !j.bridge && Math.abs(I) > 1e-6) j.nbT += dt;
    const take = Math.min(j.Q, eat * dt);
    j.Q -= take;
    if (Number.isFinite(take)) s.ledger.zinc += take;
    // temperature: internal losses, local eating, the stove
    const P = (I * I * jarR(j)) / 1000 + (j.el === 'daniell' && !j.wall ? 3 : 0);
    const target = 25 + Math.min(60, P * 10) + (j.warm ? 30 : 0);
    j.temp += (target - j.temp) * Math.min(1, dt / 0.1);
  }
  s.ledger.job += sol.I * dt;
  s.ledger.heat += sol.Ishort * dt;
  s.ledger.heatShort += sol.Ishort * dt;
  const st = deviceState(s.load, sol.I);
  s.led = { V: sol.V, mA: sol.I, state: st };
  // the goal (hour 1): the lantern on its hook, glowing
  const lit = s.lantern === 'hook' && (st === 'glow' || st === 'bright');
  const G = s.goal;
  if (lit) { G.litHung += dt; if (!G.reached) { G.reached = true; G.at = s.t; } }
  else if (G.reached && G.lostAt == null) G.lostAt = s.t;
  s.t = Math.min(s.t1, s.t + dt);
  if (s.t >= s.t1 - 1e-9) { s.done = true; G.held = G.reached && lit; }
  return s;
}

/** Goal flags for the scene's objective line and the stars. */
export function goalState(s) {
  if (s.groups) return goalState2(s);
  const r = readout(s.jars, s.links, s.load, s.short);
  const built = s.jars.some((j) => jarComplete(j));
  const lit = r.state === 'glow' || r.state === 'bright';
  const hung = s.lantern === 'hook';
  const step = !built ? 0 : !lit ? 1 : !hung ? 2 : 3;
  return { built, lit, hung, step, reached: s.goal.reached, held: s.goal.reached && hung && lit, state: r.state, V: r.V, mA: r.mA };
}

/** The log the end card scores: from a finished (or running) night state. */
export function hourLog(s) {
  const fh = HOURS[s.hour] && HOURS[s.hour].forecast;
  const zl = s.jars.filter((j) => jarComplete(j) && j.Q0 > 0 && (!fh || j.el === 'daniell'));
  const left = zl.length ? zl.reduce((a, j) => a + j.Q, 0) / zl.reduce((a, j) => a + j.Q0, 0) : 1;
  const bc = s.bc || null;
  return {
    hour: s.hour, reached: !!s.goal.reached, held: !!(s.done ? s.goal.held : s.goal.reached && s.goal.lostAt == null),
    heatBad: (s.groups ? s.ledger.heatShortLate || 0 : s.ledger.heatShort) + s.ledger.heatMix + (s.ledger.heatLemon || 0), zincLeft: left,
    eff: s.charge ? s.charge.effort / LADDOO : 0, st: s.charge ? s.charge.stored / LADDOO : 0, fcEnd: s.fc ? s.fc.end : null, onBike: !!s.onBike,
    heard: bc && bc.total > 0 ? bc.heard / bc.total : 0, ma: bc && bc.heard > 0 ? bc.mAs / bc.heard : (s.radio ? s.radio.mA : 0),
    roomLit: s.led.state === 'glow' || s.led.state === 'bright', tripped: !!s.tripped, shortOn: !!s.short, mixed: !!(s.seen && s.seen.mixed), zincLine: HOURS[s.hour]?.zincLine ?? null,
    job: s.ledger.job, heat: s.ledger.heat, zinc: s.ledger.zinc, litHung: s.goal.litHung, seen: { ...s.seen }, V: s.led.V, state: s.led.state,
  };
}

export function scoreHour(log) {
  if (!log.reached) return 0;
  let st = 1;
  if (log.held) st = 2;
  if (st === 2 && log.heatBad < 1e-6 && (log.zincLine == null || log.zincLeft >= log.zincLine)) st = 3;
  return st;
}

// -- 1.5 Recharge (4 AM) ----------------------------------------------------------------------

/** Effort units per laddoo (Kabir eats one per LADDOO units of effort; the cards count laddoos). */
export const LADDOO = 5;
export const DYNAMO_R = 20;

/**
 * The bicycle dynamo on the pack: crank c in 0..1 (Vd = 5 c), dt game hours. The dynamo (Vd, 20 ohm)
 * and every closed string meet at one node V; a string takes (V - E) / R when V is above its Hill,
 * else nothing goes back. Only Daniell jars store (their zinc regrows); a lemon jar's current goes to
 * bubbles (the hydrogen has gone). s.charge = { effort, stored, heat, I, Vd, E (the Hill), lemon }.
 * pack: the pack to charge (default: the whole bench, packFrom(s.jars, s.links)).
 */
export function chargeStep(s, c, dt, pack = null) {
  const ch = s.charge || (s.charge = { effort: 0, stored: 0, heat: 0, I: 0, Vd: 0, E: 0, lemon: 0 });
  const pk = pack || packFrom(s.jars, s.links);
  const live = pk.strings.filter((q) => !q.open && Number.isFinite(q.R));
  const cc = Math.max(0, Math.min(1, c || 0)), Vd = 5.0 * cc;
  let G = 1 / DYNAMO_R, J = Vd / DYNAMO_R;
  for (const q of live) { G += 1 / q.R; J += q.E / q.R; }
  const V = J / G;
  let I = 0, st = 0, lem = 0, hill = 0;
  ch.flow = {};
  for (const q of live) {
    const dan = q.slots.some((i) => s.jars[i].el === 'daniell');
    if (dan) hill = Math.max(hill, q.E);
    const Is = Math.max(0, (1000 * (V - q.E)) / q.R);
    if (Is <= 0) continue;
    I += Is;
    for (const i of q.slots) {
      ch.flow[i] = Is;
      const j = s.jars[i];
      if (j.el === 'daniell') { const add = Math.min(Math.max(0, j.Q0 - j.Q), Is * dt); j.Q += add; st += jarE(j) * add; }
      else lem += Is * dt;
    }
  }
  if (!live.length) hill = 0;
  ch.Vd = Vd; ch.I = I; ch.E = hill; ch.V = V; ch.lemonNow = lem;
  ch.stored += st;
  ch.effort += Vd * I * dt + 0.3 * cc * dt;
  ch.heat = ch.effort - ch.stored;
  ch.lemon = (ch.lemon || 0) + lem;
  return ch;
}

/**
 * Hours 4-5: when does Kabir's light go out at the present settings? Runs a copy of the night
 * (no events from the player; off the bike) until the lantern drops below glow or the hour ends.
 * Returns { at (game h now), end (game h; >= t1 = lasts), left (zinc left 0..1 at the end) }.
 */
export function forecast(s) {
  const c = JSON.parse(JSON.stringify(s));
  c.noFc = true; c.onBike = false; c.crank = 0; c.fc = null;
  const lit = () => { const st = readouts(c).lamp.state; return st === 'glow' || st === 'bright'; };
  let end = null;
  for (let g = 0; g < 400 && !c.done; g++) {
    if (!lit()) { end = c.t; break; }
    stepNight2(c, Math.min(1 / 60, c.t1 - c.t + 1e-9));
  }
  if (end == null) end = lit() ? c.t1 : c.t;
  const zl = c.jars.filter((j) => jarComplete(j) && j.Q0 > 0 && j.el === 'daniell');
  const left = zl.length ? zl.reduce((a, j) => a + j.Q, 0) / zl.reduce((a, j) => a + j.Q0, 0) : 0;
  return { at: s.t, end, left };
}

// -- 7 Hint checks (pure: state -> bool) --------------------------------------------------------

export const HINT_CHECKS = {
  samemetal: (s) => s.jars.some((j) => j && j.a && j.b && j.a === j.b),
  sugar: (s) => s.jars.some((j) => j && (j.el === 'sugar' || j.el === 'water')),
  onejar: (s) => { const r = readout(s.jars, s.links, s.load); return r.jars === 1 && r.state === 'dark'; },
  twojars: (s) => { const r = readout(s.jars, s.links, s.load); return r.jars === 2 && r.strings === 1 && r.state === 'faint'; },
  nothang: (s) => { const r = readout(s.jars, s.links, s.load); return (r.state === 'glow' || r.state === 'bright') && s.lantern === 'bench'; },
};

/** The big label at a jar (bench panel + world), or null. */
export function jarLabel(j) {
  if (!j) return null;
  if (j.a && j.b && j.a === j.b) return 'Same metal: no Hill, 0 V';
  if (j.el === 'sugar' || j.el === 'water') return 'Sugar water: no ions, no flow';
  if (j.el === 'daniell' && !j.wall) return 'No wall: copper coats the zinc, all heat';
  if (jarComplete(j) && (j.diluted || j.dil > 0.3)) return 'Rain in the jar: weaker water';
  return null;
}

/** The pack's label on the LED (hour 1), or null when it glows. */
export function packLabel(s) {
  if (s.groups) return packLabel2(s);
  const r = readout(s.jars, s.links, s.load);
  if (!r.jars) return null;
  const bad = r.pack.slots.map((i) => jarLabel(s.jars[i])).find(Boolean);
  if (bad) return bad;
  if (r.state === 'glow' || r.state === 'bright') return null;
  if (r.jars === 1 && jarSize(s.jars[r.pack.slots[0]]) > 1) return 'Big jar: same volts (' + fmtV(r.V) + ' V)';
  if (r.strings > 1 && r.state === 'dark') return 'Side by side: same volts (' + fmtV(r.V) + ' V)';
  if (r.state === 'faint') return fmtV(r.V) + ' V: just a flicker';
  if (r.state === 'dark') return fmtV(r.V) + ' V: under 1.8 V';
  return null;
}
export function fmtV(v) { return (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, ''); }

/** The end card's "Try again" line from the run's worst failure. */
export function tryAgain(log) {
  if (log.hour >= 2) return tryAgain2(log);
  if (log.reached && log.held) return log.seen.samemetal || log.seen.sugar ? 'Try again: build it with no wrong jar on the way.' : 'Try again: can you reach the hook before 8:15?';
  if (log.state === 'faint') return 'Try again: add a third jar to the row.';
  if (log.seen.bigjar && !log.reached) return 'Try again: three small jars in a row, not one big one.';
  if (!log.reached && (log.state === 'glow' || log.state === 'bright')) return 'Try again: carry the lantern to the hook in Kabir\u2019s room.';
  if (log.seen.samemetal) return 'Try again: zinc on one side, copper on the other.';
  if (log.seen.sugar) return 'Try again: use a lemon, not sugar water.';
  if (log.reached && !log.held) return 'Try again: keep the lantern lit till 10.';
  return 'Try again: link three zinc-copper lemon jars in a row.';
}

/** The end card's big compare line, from the sim's own numbers. */
export function compareLine(hour = 1) {
  if (hour >= 2) return compareLine2(hour);
  const big = readout([makeJar({ a: 'zinc', b: 'copper', el: 'lemon', s: 2 })], [], 'led');
  const three = readout([0, 1, 2].map(() => makeJar({ a: 'zinc', b: 'copper', el: 'lemon' })), ['row', 'row'], 'led');
  return 'One big jar: ' + fmtV(big.V) + ' V, ' + (big.state === 'dark' ? 'dark' : big.state) + '. Three small in a row: ' + fmtV(packEmf(three.pack)) + ' V, lit.';
}
export function packEmf(pack) { return pack.strings.length ? Math.max(...pack.strings.map((q) => q.E)) : 0; }

// -- Hours 2 and 3: two packs, wires, the loft, drip, broadcast, Kabir's shortcuts (WP-3) -------------

const PRESET_JARS = {
  lemonZC: (n) => ({ a: 'zinc', b: 'copper', el: 'lemon', f: n === 2 ? 0.7 : 1 }),   // the lantern's jars (ran since 8 PM in hour 2)
  danB: () => ({ a: 'zinc', b: 'copper', el: 'daniell', sa: 2, sb: 1 }),           // hour 3: big zinc, small copper (r 40, Q 12)
  lemonSpent: () => ({ a: 'zinc', b: 'copper', el: 'lemon', f: 0.2 }),             // hour 4: the lantern's tired lemons
  danSpent: (n) => ({ a: 'zinc', b: 'copper', el: 'daniell', sa: 2, sb: 1, f: n === 4 ? 0.35 : 0.1 }),
  lemonDead: () => ({ a: 'zinc', b: 'copper', el: 'lemon', f: 0 }),
};

/** The extra state of a two-pack hour (merged into newNight). */
function groupNight(h, st) {
  st.ledger.heatShortLate = 0; st.ledger.heatFan = 0; st.ledger.heatLemon = 0;
  for (const [k, kind] of Object.entries((h.preset && h.preset.jars) || {})) st.jars[k] = makeJar(PRESET_JARS[kind](h.n));
  for (const [k, to] of Object.entries((h.preset && h.preset.links) || {})) st.links[k] = to;
  const ps = (h.preset && h.preset.spools) || [];
  return {
    groups: h.groups.map((g) => ({ ...g, slots: [...g.slots] })), lock: [...(h.lock || [])],
    lantern: 'hook', carry: null, start: h.start ?? HOUSE.start.x,
    spools: Array.from({ length: h.spools || 0 }, (_, i) => ({ at: ps[i] || 'bench' })),
    radioOn: !!h.radioOn, loftKits: h.loftKits || 0, kitsCarry: 0, bucket: h.bucket ? 'shelf' : null, dripping: false,
    radio: { V: 0, mA: 0, state: 'unwired', fanMA: 0 }, bc: { heard: 0, total: 0, mAs: 0 },
    race: null, tripped: false, shortAt: null, shortOffAt: null, ev: {},
    onBike: false, crank: 0, charge: null, carryJar: null, fc: null, laddoos: h.laddoos || 0,
  };
}

export function groupOf(s, id) { return (s.groups || []).find((g) => g.id === id) || null; }

/** A group's pack, in bench slot numbers (the group's slots and the links inside it only). */
export function groupPack(s, g) {
  if (!g) return { slots: [], strings: [] };
  const jars = g.slots.map((i) => s.jars[i]);
  const links = g.slots.slice(0, -1).map((i) => s.links[i]);
  const p = packFrom(jars, links);
  const map = (k) => g.slots[k];
  return { slots: p.slots.map(map), strings: p.strings.map((q) => ({ ...q, slots: q.slots.map(map) })) };
}

/** Which devices the spool wires reach. */
export function wireOf(s) {
  const sp = s.spools || [];
  return { radio: sp.some((q) => q.at === 'radio'), fan: sp.some((q) => q.at === 'fan'), lamp: sp.some((q) => q.at === 'lamp') };
}
function wireLoads(s) {
  const w = wireOf(s), out = [];
  if (w.radio && s.radioOn) out.push('radio');
  if (w.fan) out.push('fan');
  if (w.lamp && !s.onBike) out.push('led');   // hours 4-5: the lantern on the wire pack (on the bike: the charge switch)
  return out.length ? out : 'none';
}
function hasDaniell(s, slots) { return slots.some((i) => s.jars[i] && s.jars[i].el === 'daniell'); }

/** Both packs on their loads now: { lamp, wire }. wire.canMA = what the pack would give the radio alone. */
export function readouts(s) {
  const lp = groupPack(s, groupOf(s, 'lamp')), ls = solve(lp, 'led', false);
  const wp = groupPack(s, groupOf(s, 'wire')), ws = solve(wp, wireLoads(s), !!s.short);
  const w = wireOf(s);
  const radioMA = w.radio && s.radioOn ? LOADS.radio(ws.V) : 0, fanMA = w.fan ? LOADS.fan(ws.V) : 0;
  const can = solve(wp, 'radio', false);
  const ledMA = w.lamp && !s.onBike ? LOADS.led(ws.V) : 0;
  const lamp = w.lamp
    ? { V: s.onBike ? 0 : ws.V, mA: ledMA, state: deviceState('led', ledMA), jars: wp.slots.length, strings: wp.strings.length, pack: wp, sol: ws, viaWire: true }
    : { V: ls.V, mA: ls.I, state: deviceState('led', ls.I), jars: lp.slots.length, strings: lp.strings.length, pack: lp, sol: ls };
  return {
    lamp,
    wire: {
      V: ws.V, mA: radioMA, fanMA, Ishort: ws.Ishort, state: w.radio ? (s.radioOn ? deviceState('radio', radioMA) : 'off') : 'unwired',
      jars: wp.slots.length, strings: wp.strings.length, pack: wp, sol: ws, canMA: can.I, canV: can.V, wired: w, daniell: hasDaniell(s, wp.slots),
    },
  };
}

/** Drain one pack's jars by their currents (the same rule as hour 1's night step). */
function drain(s, pack, sol, slots, dt) {
  const cur = slotCurrents(pack, sol);
  for (const i of slots) {
    const j = s.jars[i];
    if (!jarComplete(j)) continue;
    const I = cur[i] || 0;
    let eat = Math.abs(I);
    if (j.el === 'daniell' && !j.wall) { eat += NOWALL_EAT; s.ledger.heat += NOWALL_EAT * dt; s.ledger.heatMix += NOWALL_EAT * dt; }
    if (j.el === 'daniell' && !j.bridge && Math.abs(I) > 1e-6) j.nbT += dt;
    const take = Math.min(j.Q, eat * dt);
    j.Q -= take;
    if (Number.isFinite(take)) s.ledger.zinc += take;
    const shortP = s.short && pack.slots.includes(i) ? (I * I * jarR(j)) / 1000 * 0.5 : 0;
    const P = (I * I * jarR(j)) / 1000 + (j.el === 'daniell' && !j.wall ? 3 : 0) + shortP;
    const target = 25 + Math.min(60, P * 10) + (j.warm ? 30 : 0);
    j.temp += (target - j.temp) * Math.min(1, dt / 0.1);
  }
}

/** The two-pack night step: timed events (broadcast, drip, the 12:40 trip), both packs, ledger, goal. */
function stepNight2(s, dt) {
  const H = HOURS[s.hour], t = s.t;
  s.ev = s.ev || {};
  const w = wireOf(s);
  if (H.broadcast) {
    const [b0, b1] = H.broadcast;
    // Ajji switches her radio on for the broadcast (when a wire reaches it) and off after it
    if (s.ev.bcOn == null && t >= b0 - 1e-9) { s.ev.bcOn = t; if (w.radio && !s.radioOn) { s.radioOn = true; s.ev.ajjiOn = t; } }
    if (s.ev.bcOff == null && t >= b1 - 1e-9) { s.ev.bcOff = t; if (s.radioOn) { s.radioOn = false; s.ev.ajjiOff = t; } }
  }
  if (H.drip && t >= H.drip.t && s.bucket !== 'drip') {
    s.dripping = true;
    const j = s.jars[H.drip.slot];
    if (jarComplete(j)) { j.dil = Math.min(1, (j.dil || 0) + dt / H.drip.k); if (j.dil > 0.3) s.seen.drip = true; }
  } else s.dripping = false;
  if (H.trip != null && !s.tripped && t >= H.trip - 1e-9) { s.tripped = true; s.short = true; s.shortAt = t; s.seen.short = true; s.ev.trip = t; }
  // hour 4: Kabir's catalyst powder (2:01, on every wire jar: it changes nothing); warm jars cool again
  if (H.catalyst != null && s.ev.catalyst == null && t >= H.catalyst - 1e-9) {
    s.ev.catalyst = t; s.seen.catalyst = true;
    for (const i of groupOf(s, 'wire').slots) if (s.jars[i]) s.jars[i].catalyst = true;
  }
  if (H.warmOffer != null && s.ev.warmOffer == null && t >= H.warmOffer - 1e-9) s.ev.warmOffer = t;
  if (H.warmFor) for (const j of s.jars) if (j && j.warm && j.warmAt != null && t - j.warmAt > H.warmFor) { j.warm = false; s.fc = null; }
  const R = readouts(s);
  if (!R.lamp.viaWire) drain(s, R.lamp.pack, R.lamp.sol, groupOf(s, 'lamp').slots, dt);
  if (s.onBike) {
    // the charge switch: the dynamo pushes the wire pack (design 1.5); nothing drains it meanwhile
    const ch = chargeStep(s, s.crank || 0, dt, R.wire.pack);
    if (ch.lemonNow > 0) s.seen.lemoncharge = true;
    if ((s.crank || 0) > 0.05 && ch.Vd <= ch.E + 1e-9) s.seen.slowcrank = true;
    s.ledger.heatLemon += ch.lemonNow;
    s.laddoos = Math.max(0, (H.laddoos || 0) - Math.floor(ch.effort / LADDOO));
  } else drain(s, R.wire.pack, R.wire.sol, groupOf(s, 'wire').slots, dt);
  const L = s.ledger;
  L.job += (R.lamp.mA + R.wire.mA) * dt;
  L.heat += (R.wire.Ishort + R.wire.fanMA) * dt;   // a fan that never turns only warms its coil
  L.heatFan += R.wire.fanMA * dt;
  L.heatShort += R.wire.Ishort * dt;
  if (s.short && s.shortAt != null && t - s.shortAt > (H.shortGrace ?? 0)) L.heatShortLate += R.wire.Ishort * dt;
  s.led = { V: R.lamp.V, mA: R.lamp.mA, state: R.lamp.state };
  s.radio = { V: R.wire.V, mA: R.wire.mA, state: R.wire.state, fanMA: R.wire.fanMA };
  if (R.wire.fanMA > 0) s.seen.fan = true;
  if (w.radio && s.radioOn && R.wire.jars && R.wire.state !== 'plays' && !R.wire.daniell) s.seen.lemonradio = true;
  if (R.lamp.state === 'dark') s.seen.starve = true;
  const G = s.goal, lit = R.lamp.state === 'glow' || R.lamp.state === 'bright';
  if (H.broadcast) {
    const [b0, b1] = H.broadcast, span = b1 - b0;
    if (t >= b0 - 1e-9 && t < b1 - 1e-9) {
      const d = Math.min(dt, b1 - t);
      s.bc.total += d;
      if (R.wire.state === 'plays') { s.bc.heard += d; s.bc.mAs += R.wire.mA * d; }
    }
    if (!G.reached && s.bc.heard >= H.reachK * span - 1e-9) { G.reached = true; G.at = t; }
  }
  if (H.forecast) {
    // the forecast (the hero gauge): refreshed every 0.05 game h, or at once after a change (fc = null)
    if (!s.noFc && (!s.fc || Math.abs(t - s.fc.at) >= 0.05)) s.fc = forecast(s);
    if (!G.reached && lit && !s.onBike && s.fc && s.fc.end >= s.t1 - 1e-9) { G.reached = true; G.at = t; }
  }
  if (G.reached && !lit && G.lostAt == null) G.lostAt = t;
  s.t = Math.min(s.t1, t + dt);
  if (s.t >= s.t1 - 1e-9) {
    s.done = true;
    if (H.forecast) { if (lit && !s.onBike) G.reached = true; G.held = G.reached && lit && !s.onBike; return s; }
    const span = H.broadcast ? H.broadcast[1] - H.broadcast[0] : 1;
    G.held = G.reached && s.bc.heard >= H.holdK * span - 1e-6 && lit;
  }
  return s;
}

function goalState2(s) {
  const H = HOURS[s.hour], R = readouts(s);
  const lit = R.lamp.state === 'glow' || R.lamp.state === 'bright';
  let step;
  if (H.forecast) {
    const fc = s.fc || forecast(s), ok = fc.end >= s.t1 - 1e-9;
    if (s.hour === 4) step = !ok ? (s.t - s.t0 < 0.02 ? 0 : 1) : H.zincLine != null && fc.left < H.zincLine ? 2 : 3;
    else step = ok ? 3 : !s.onBike ? 0 : s.charge && s.charge.Vd <= s.charge.E ? 1 : 2;
    return { built: true, lit, step, reached: s.goal.reached, held: s.goal.reached && lit, state: R.lamp.state, V: R.lamp.V, mA: R.lamp.mA, room: lit, fc };
  }
  if (s.hour === 2) {
    step = R.wire.canMA < RADIO_NEEDS && !(R.wire.wired.radio && R.wire.state === 'plays') ? 0 : !R.wire.wired.radio ? 1 : s.t < H.broadcast[1] ? 2 : 3;
    if (!lit) step = 3;
  } else {
    const ws = groupOf(s, 'wire').slots;
    const broken = ws.some((i) => s.jars[i] && s.jars[i].el === 'daniell' && !s.jars[i].wall) || ws.some((i) => !jarComplete(s.jars[i]));
    step = HINT_CHECKS.race(s) ? 0 : s.short ? 1 : broken ? 2 : 3;
  }
  return { built: R.wire.jars > 0, lit, step, reached: s.goal.reached, held: s.goal.reached && lit, state: R.wire.state, V: R.wire.V, mA: R.wire.mA, room: lit };
}

export function fmtMA(x) { const v = Math.max(0, x || 0); return String(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10); }

/** The wire pack's label (at the bench pack in the world), or null. */
function packLabel2(s) {
  if (s.hour === 4 || s.hour === 5) return packLabel45(s);
  const R = readouts(s), wp = R.wire.pack;
  if (s.short) return 'Wire straight across: all heat, job 0';
  const labs = groupOf(s, 'wire').slots.map((i) => jarLabel(s.jars[i])).filter(Boolean);
  const rain = 'Rain in the jar: weaker water';
  const bad = labs.find((q) => q !== rain);
  if (bad) return bad;
  if (R.wire.wired.fan) return 'Fan needs 300 mA, you give ' + fmtMA(R.wire.fanMA);
  if (R.wire.wired.radio && wp.slots.length && R.wire.canMA < RADIO_NEEDS && !R.wire.daniell && packEmf(wp) > 1.5) return 'Lemons: volts yes, current tiny';
  if (labs.length) return rain;
  if (R.wire.wired.radio && s.radioOn && wp.slots.length && R.wire.state !== 'plays') return fmtMA(R.wire.mA) + ' mA: the radio needs 6';
  return null;
}

/** The label at the lantern in Kabir's room (hours 2+), or null. */
export function roomLabel(s) {
  if (!s.groups) return null;
  if (HOURS[s.hour].forecast) return null;   // hours 4-5: the pack label says it ("Ran down")
  const R = readouts(s);
  return R.lamp.state === 'dark' ? 'You took the room\u2019s zinc' : null;
}

/** Hours 4-5: the label at the bench pack. */
function packLabel45(s) {
  const wire = groupOf(s, 'wire').slots;
  const warm = wire.some((i) => s.jars[i] && s.jars[i].warm) || (s.carry === 'jar' && s.jars[s.carryJar] && s.jars[s.carryJar].warm);
  if (s.hour === 4) {
    if (warm) return 'Warm: brighter, dies sooner (same total)';
    if (s.ev && s.ev.catalyst != null && s.t - s.ev.catalyst < 0.3) return 'Catalyst: same volts, same total';
  } else if (s.onBike) {
    const ch = s.charge;
    if (ch && ch.Vd > 0.05 && ch.Vd <= ch.E + 1e-9) return 'Below the Hill: nothing goes back';
    if (wire.some((i) => s.jars[i] && s.jars[i].el !== 'daniell')) return 'Lemon jar: the hydrogen has gone';
    return null;
  }
  const R = readouts(s);
  if (R.lamp.state === 'dark') return 'Ran down: the Hill is flat';
  return null;
}

function tryAgain2(log) {
  const sn = log.seen || {}, H = HOURS[log.hour] || {};
  const zincOk = log.zincLine == null || log.zincLeft >= log.zincLine;
  if (log.hour === 4) {
    if (!log.reached && sn.warm) return 'Try again: keep the jars off the stove. Warm jars die sooner.';
    if (!log.reached) return 'Try again: switch the radio off and wire the lantern to the bench pack, two jars in a row.';
    if (!log.held) return 'Try again: keep the lantern lit till 4.';
    if (!zincOk) return 'Try again: keep 10% of the zinc for the morning.';
    return 'Try again: can you save the light before 2:20?';
  }
  if (log.hour === 5) {
    if (!log.reached && sn.slowcrank && !(log.st > 0.5)) return 'Try again: crank faster, past the Hill line.';
    if (!log.reached && !sn.bike) return 'Try again: sit on the bike and press Act.';
    if (!log.reached) return 'Try again: store more before you get off the bike.';
    if (log.heatBad > 1e-6) return 'Try again: take the lemon jar out before you crank.';
    return 'Try again: can you store enough with fewer laddoos?';
  }
  if (log.hour === 2) {
    if (!log.reached && sn.lemonradio) return 'Try again: Daniell jars from the loft, not lemons, for the radio.';
    if (!log.reached) return 'Try again: wire a Daniell pack to the radio before 10:30.';
    if (!log.roomLit) return 'Try again: leave the lantern its own three jars.';
    if (!log.held) return sn.drip ? 'Try again: put the bucket under the drip.' : 'Try again: two strings side by side share the work and last longer.';
    if (!zincOk) return 'Try again: switch the radio off until 10:30 to save zinc.';
    if (sn.fan || sn.lemonradio) return 'Try again: Daniell jars on the radio from the start.';
    return 'Try again: can you wire the radio before 10:15?';
  }
  if (!log.reached && log.shortOn) return 'Try again: take the bare wire off the jars at once.';
  if (!log.reached) return 'Try again: keep the halves apart and the bare wire off the pack.';
  if (log.mixed || sn.mixed) return 'Try again: stop Kabir before he pours both halves together.';
  if (log.heatBad > 1e-6) return 'Try again: take the bare wire off faster.';
  if (!log.held) return 'Try again: keep the radio playing till 1:30.';
  if (!zincOk) return 'Try again: save zinc: ' + Math.round((H.zincLine || 0) * 100) + '% left at 2:00.';
  return 'Try again: can you take the wire off in two seconds?';
}

/** Hour 4's compare: three half-spent lemon jars on the LED from 2:00, warm vs cool (the sim's own run). */
export function warmVsCool(f = 0.4) {
  const run = (warm) => {
    const s = newNight(1); s.t = 6; s.t0 = 6; s.t1 = 8;
    s.jars = [0, 1, 2].map(() => makeJar({ a: 'zinc', b: 'copper', el: 'lemon', warm, f })); s.links = ['row', 'row']; s.lantern = 'hook';
    const I0 = readout(s.jars, s.links, 'led').mA;
    let dark = null;
    while (!s.done) { stepNight(s, 1 / 240); if (dark == null && s.led.state !== 'glow' && s.led.state !== 'bright') dark = s.t; }
    return { I0, dark, job: s.ledger.job };
  };
  return { warm: run(true), cool: run(false) };
}
/** Hour 5's compare: crank a 10% pack (2 strings of 3 Daniell) at full speed until 10 laddoos of effort. */
export function crankTen() {
  const s = newNight(5);
  const pk = groupPack(s, groupOf(s, 'wire'));
  const dan = { ...pk, strings: pk.strings.filter((q) => q.slots.every((i) => s.jars[i].el === 'daniell')) };
  let g = 0;
  while ((!s.charge || s.charge.effort < 10 * LADDOO) && g++ < 100000) chargeStep(s, 1, 1 / 2400, { ...dan, strings: dan.strings.map((q) => ({ ...q, E: q.slots.reduce((a, i) => a + jarE(s.jars[i]), 0) })) });
  return { eff: s.charge.effort / LADDOO, st: s.charge.stored / LADDOO };
}

function compareLine2(hour) {
  const J = (o) => makeJar({ a: 'zinc', b: 'copper', ...o });
  const three = (o) => [0, 1, 2].map(() => J(o));
  if (hour === 4) {
    const { warm, cool } = warmVsCool();
    const k = Math.round((warm.I0 / cool.I0) * 10) / 10;
    return 'Warm jars: ' + k + 'x brighter, dark at ' + clockText(warm.dark ?? 8) + '. Cool jars: ' + (cool.dark == null ? 'lit till 4.' : 'dark at ' + clockText(cool.dark) + '.');
  }
  if (hour === 5) {
    const r = crankTen();
    return 'Effort ' + Math.round(r.eff) + ' laddoos, stored about ' + Math.round(r.st) + '. Uphill costs more than it gives.';
  }
  if (hour === 2) {
    const lem = readout(three({ el: 'lemon', s: 2 }), ['row', 'row'], 'radio');
    const dan = readout(three({ el: 'daniell' }), ['row', 'row'], 'radio');
    return 'Lemons: ' + fmtMA(lem.mA) + ' mA, ' + lem.state + '. Daniell jars: ' + fmtMA(dan.mA) + ' mA, the warning played.';
  }
  const sh = readout(three({ el: 'daniell' }), ['row', 'row'], 'radio', true);
  const ok = readout(three({ el: 'daniell' }), ['row', 'row'], 'radio');
  return 'Bare wire: ' + fmtMA(sh.Ishort) + ' mA, all heat, radio ' + fmtMA(sh.mA) + '. Through the radio: ' + fmtMA(ok.mA) + ' mA, all to the job.';
}

// Hint checks for hours 2 and 3 (pure; the scene holds the times, design section 7)
Object.assign(HINT_CHECKS, {
  lemonradio: (s) => { if (!s.groups) return false; const R = readouts(s); return R.wire.wired.radio && !!s.radioOn && R.wire.jars > 0 && R.wire.state !== 'plays' && !R.wire.daniell; },
  nowire: (s) => { if (!s.groups || s.hour !== 2) return false; const R = readouts(s); return R.wire.canMA >= RADIO_NEEDS && !R.wire.wired.radio; },
  drip: (s) => !!(s.groups && s.dripping && HOURS[s.hour].drip && jarComplete(s.jars[HOURS[s.hour].drip.slot])),
  starve: (s) => !!s.groups && readouts(s).lamp.state === 'dark',
  fan: (s) => !!s.groups && wireOf(s).fan,
  mixed: (s) => !!s.groups && groupOf(s, 'wire').slots.some((i) => s.jars[i] && s.jars[i].el === 'daniell' && !s.jars[i].wall),
  short: (s) => !!s.short,
  race: (s) => !!(s.race && (s.race.phase === 'wind' || s.race.phase === 'run' || s.race.phase === 'pour')),
  // hours 4-5 (s.fc: the forecast the night step keeps; computed here when missing)
  warm: (s) => s.hour === 4 && (s.jars.some((j) => j && j.warm) || s.carry === 'jar'),
  forecast: (s) => s.hour === 4 && (s.fc || forecast(s)).end < s.t1 - 1e-6,
  catalyst: (s) => s.hour === 4 && !!(s.ev && s.ev.catalyst != null && s.t - s.ev.catalyst < 0.3),
  slowcrank: (s) => s.hour === 5 && !!s.onBike && !!s.charge && s.charge.Vd <= s.charge.E + 1e-9,
  lemoncharge: (s) => s.hour === 5 && groupOf(s, 'wire').slots.some((i) => s.jars[i] && s.jars[i].el === 'lemon'),
  notbike: (s) => s.hour === 5 && !s.onBike && (s.fc || forecast(s)).end < s.t1 - 1e-6,
});

// -- Acting in the house (hours 2+; pure: the scene and the routes both call these) -----------------

/** World spots (KH) on the bench for hours 2+: the wire pack's jars, the spools, the bare wire. */
export const SPOT = { spool: 12.85, bareWire: 10.9, packX0: 9.35, packDx: 0.62, socketR: 1.0 };
export function slotX(i) { return SPOT.packX0 + (i - 3) * SPOT.packDx; }

/** What Act can do near Kabir (k = { floor }): [{ id, x, r, text, floor }]. */
export function targets(s, k = {}) {
  const out = [], H = HOURS[s.hour], c = s.carry;
  if ((k.floor || 'ground') === 'loft') {
    if (!c && s.loftKits > 0) out.push({ id: 'kits', x: HOUSE.labBox, r: 1.3, floor: 'loft', text: s.loftKits > 1 ? 'Take the ' + s.loftKits + ' Daniell kits' : 'Take the Daniell kit' });
    return out;
  }
  const w = wireOf(s);
  if (!c) {
    if (s.short) out.push({ id: 'bareWire', x: SPOT.bareWire, r: 1.6, text: 'Take the bare wire off' });
    else out.push({ id: 'bench', x: HOUSE.bench.act, r: 1.6, text: 'Open the bench' });
    if ((s.spools || []).some((q) => q.at === 'bench')) out.push({ id: 'spool', x: SPOT.spool, r: 0.8, text: 'Pick up the wire spool' });
    if (s.bucket === 'shelf') out.push({ id: 'bucket', x: HOUSE.bucket, r: 0.9, text: 'Pick up the bucket' });
    if (w.radio) out.push({ id: 'switch', x: HOUSE.radio, r: 1.0, text: s.radioOn ? 'Switch the radio off' : 'Switch the radio on' });
    if (w.fan) out.push({ id: 'unclipFan', x: HOUSE.fan, r: 1.0, text: 'Unclip the wire' });
    if (H.stove && jarComplete(s.jars[H.takeSlot])) out.push({ id: 'takeJar', x: SPOT.packX0 - 0.45, r: 0.8, text: 'Take a jar to the stove' });
    if (H.dynamo) out.push(s.onBike ? { id: 'offBike', x: HOUSE.dynamo, r: 1.2, text: 'Get off the bike' } : { id: 'bike', x: HOUSE.dynamo, r: 1.0, text: 'Get on the bike' });
  } else if (c === 'jar') {
    const j = s.jars[s.carryJar];
    if (j && !j.warm) out.push({ id: 'warmJar', x: HOUSE.stove, r: 0.9, text: 'Warm the jar on the stove' });
    out.push({ id: 'jarBack', x: HOUSE.bench.act - 0.6, r: 2.0, text: 'Put the jar back' });
  } else if (c === 'spool') {
    if (H.lampWire && !w.lamp) out.push({ id: 'clipLamp', x: HOUSE.hook.x, r: SPOT.socketR, text: 'Clip the wire to the lantern' });
    if (!w.radio) out.push({ id: 'clipRadio', x: HOUSE.radio, r: SPOT.socketR, text: 'Clip the wire to the radio' });
    if (!w.fan) out.push({ id: 'clipFan', x: HOUSE.fan, r: SPOT.socketR, text: 'Clip the wire to the fan' });
    out.push({ id: 'reel', x: (HOUSE.bench.act + SPOT.spool) / 2, r: 1.9, text: 'Reel the wire back' });
  } else if (c === 'kits') out.push({ id: 'dropKits', x: HOUSE.bench.act, r: 2.0, text: 'Put the kits on the bench' });
  else if (c === 'bucket') {
    if (H.drip) out.push({ id: 'placeBucket', x: slotX(H.drip.slot), r: 1.0, text: 'Put the bucket under the drip' });
    out.push({ id: 'bucketBack', x: HOUSE.bucket, r: 0.9, text: 'Put the bucket back' });
  }
  return out;
}

/** The nearest target in reach of x (or null). */
export function nearTarget(s, x, floor = 'ground') {
  let best = null;
  for (const q of targets(s, { floor })) { const d = Math.abs(q.x - x); if (d <= q.r && (!best || d < Math.abs(best.x - x))) best = q; }
  return best;
}

/** Do target id. Returns what happened (a word) or null. 'bench' only says so (the scene opens the card). */
export function act(s, id) {
  const sp = s.spools || [];
  const find = (at) => sp.find((q) => q.at === at);
  if (id === 'kits') { if (s.carry || !(s.loftKits > 0)) return null; s.carry = 'kits'; s.kitsCarry = s.loftKits; s.loftKits = 0; return 'kits'; }
  if (id === 'dropKits') { if (s.carry !== 'kits') return null; s.stock.daniell = (s.stock.daniell || 0) + s.kitsCarry; s.kitsCarry = 0; s.carry = null; return 'dropKits'; }
  if (id === 'spool') { const q = find('bench'); if (!q || s.carry) return null; q.at = 'carry'; s.carry = 'spool'; return 'spool'; }
  if (id === 'clipRadio' || id === 'clipFan') {
    const q = find('carry'); if (!q) return null;
    q.at = id === 'clipRadio' ? 'radio' : 'fan'; s.carry = null;
    if (id === 'clipRadio') s.radioOn = true;
    return id;
  }
  if (id === 'reel') { const q = find('carry'); if (!q) return null; q.at = 'bench'; s.carry = null; return 'reel'; }
  if (id === 'unclipFan') { const q = find('fan'); if (!q || s.carry) return null; q.at = 'carry'; s.carry = 'spool'; return 'unclipFan'; }
  if (id === 'switch') { if (!wireOf(s).radio) return null; s.radioOn = !s.radioOn; s.fc = null; return s.radioOn ? 'on' : 'off'; }
  if (id === 'clipLamp') { const q = find('carry'); if (!q) return null; q.at = 'lamp'; s.carry = null; s.fc = null; return 'clipLamp'; }
  if (id === 'takeJar') {
    const i = HOURS[s.hour].takeSlot, j = s.jars[i];
    if (s.carry || !jarComplete(j)) return null;
    j.away = true; s.carry = 'jar'; s.carryJar = i; s.fc = null; return 'takeJar';
  }
  if (id === 'warmJar') { const j = s.jars[s.carryJar]; if (s.carry !== 'jar' || !j) return null; j.warm = true; j.warmAt = s.t; s.seen.warm = true; return 'warmJar'; }
  if (id === 'jarBack') { const j = s.jars[s.carryJar]; if (s.carry !== 'jar' || !j) return null; j.away = false; s.carry = null; s.carryJar = null; s.fc = null; return 'jarBack'; }
  if (id === 'bike') { if (s.carry || s.onBike) return null; s.onBike = true; s.seen.bike = true; s.fc = null; return 'bike'; }
  if (id === 'offBike') { if (!s.onBike) return null; s.onBike = false; s.crank = 0; s.fc = null; return 'offBike'; }
  if (id === 'bucket') { if (s.carry || s.bucket !== 'shelf') return null; s.bucket = 'carry'; s.carry = 'bucket'; return 'bucket'; }
  if (id === 'placeBucket') { if (s.carry !== 'bucket') return null; s.bucket = 'drip'; s.carry = null; return 'placeBucket'; }
  if (id === 'bucketBack') { if (s.carry !== 'bucket') return null; s.bucket = 'shelf'; s.carry = null; return 'bucketBack'; }
  if (id === 'bareWire') { if (!s.short) return null; s.short = false; s.shortOffAt = s.t; return 'bareWire'; }
  if (id === 'bench') return s.carry ? null : 'bench';
  return null;
}

/** Hour 3: Kabir's race to the bench (the scene runs him; these keep the rules pure). */
export function raceStart(s) { if (!s.race) s.race = { phase: 'wind', at: s.t }; return s.race; }
export function raceStop(s) {
  if (!HINT_CHECKS.race(s)) return false;
  s.race.phase = 'stopped'; s.seen.raceStopped = true;
  return true;
}
/** He pours both halves of the slot into one jar: the wall is gone. */
export function mixSlot(s) {
  const H = HOURS[s.hour];
  if (s.race) s.race.phase = 'done';
  const j = H.race ? s.jars[H.race.slot] : null;
  if (j && j.el === 'daniell' && j.wall) { j.wall = false; s.seen.mixed = true; return true; }
  return false;
}

// -- Autopilot routes (abstract ops; the scene drives real inputs, node applies them here) ------------

/**
 * ops: { op: 'goto', x } walk; 'act' (pick up / hang / open the bench); 'place' { item, slot };
 * 'clear' { slot }; 'link' { i, to }; 'close' (the bench panel); 'wait' { s } real seconds.
 */
const buildJar = (slot, a, b, el) => [{ op: 'place', item: a, slot }, { op: 'place', item: b, slot }, { op: 'place', item: el, slot }];
const H1_THREE = [
  ...buildJar(0, 'zinc-s', 'copper-s', 'lemon'), ...buildJar(1, 'zinc-s', 'copper-s', 'lemon'), ...buildJar(2, 'zinc-s', 'copper-s', 'lemon'),
  { op: 'link', i: 0, to: 'row' }, { op: 'link', i: 1, to: 'row' },
];
const H2_LOFT = [{ op: 'goto', x: HOUSE.ladder.x }, { op: 'climb', to: 'loft' }, { op: 'goto', x: HOUSE.labBox }, { op: 'act' }, { op: 'goto', x: HOUSE.ladder.x + 0.3 }, { op: 'climb', to: 'ground' }];
const H2_KITS = [...H2_LOFT, { op: 'goto', x: HOUSE.bench.act }, { op: 'act' }];
const H2_DANIELL = [3, 4, 5, 6, 7, 8].flatMap((i) => buildJar(i, 'zinc-s', 'copper-s', 'daniell')).concat(
  [[3, 'row'], [4, 'row'], [5, 'side'], [6, 'row'], [7, 'row']].map(([i, to]) => ({ op: 'link', i, to })));
const H2_LEMONS = [3, 4, 5].flatMap((i) => buildJar(i, 'zinc-s', 'copper-s', 'lemon')).concat([{ op: 'link', i: 3, to: 'row' }, { op: 'link', i: 4, to: 'row' }]);
const H2_BUCKET = [{ op: 'goto', x: HOUSE.bucket }, { op: 'act' }, { op: 'goto', x: SPOT.packX0 + 2 * SPOT.packDx }, { op: 'act' }];
const H2_WIRE = [{ op: 'goto', x: SPOT.spool }, { op: 'act' }, { op: 'goto', x: HOUSE.radio }, { op: 'act' }];
const H3_TRIP = 4 + 40 / 60;
const H4_RADIO_OFF = [{ op: 'goto', x: HOUSE.radio }, { op: 'act' }];
const H4_LAMP = [{ op: 'goto', x: SPOT.spool }, { op: 'act' }, { op: 'goto', x: HOUSE.hook.x }, { op: 'act' }];
const H4_RELINK = [{ op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, { op: 'link', i: 4, to: 'side' }, { op: 'link', i: 5, to: 'row' }, { op: 'link', i: 6, to: 'side' }, { op: 'close' }];
const H5_CRANK = (c, sec) => [{ op: 'goto', x: HOUSE.dynamo }, { op: 'act' }, { op: 'crank', c, s: sec }, { op: 'act' }];
const H1_HANG = [{ op: 'close' }, { op: 'goto', x: HOUSE.lanternBench }, { op: 'act' }, { op: 'goto', x: HOUSE.hook.x }, { op: 'act' }];
export const ROUTES = {
  1: {
    main: [{ op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, ...H1_THREE, ...H1_HANG],
    tempt: [
      { op: 'goto', x: HOUSE.bench.act }, { op: 'act' },
      ...buildJar(0, 'copper-s', 'copper-s', 'lemon'), { op: 'wait', s: 1.5 }, { op: 'clear', slot: 0 },
      ...buildJar(0, 'zinc-s', 'copper-s', 'sugar'), { op: 'wait', s: 1.5 }, { op: 'clear', slot: 0 },
      ...H1_THREE, ...H1_HANG,
    ],
    fail: [{ op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, ...buildJar(0, 'zinc-b', 'copper-b', 'lemon'), ...H1_HANG],
  },
  2: {
    main: [...H2_KITS, { op: 'act' }, ...H2_DANIELL, { op: 'close' }, ...H2_BUCKET, ...H2_WIRE, { op: 'act' }],
    tempt: [
      { op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, ...H2_LEMONS, { op: 'close' }, ...H2_WIRE, { op: 'wait', s: 1.0 },
      { op: 'goto', x: SPOT.spool }, { op: 'act' }, { op: 'goto', x: HOUSE.fan }, { op: 'act' }, { op: 'wait', s: 1.0 },
      { op: 'act' }, { op: 'goto', x: 11.7 }, { op: 'act' },
      ...H2_KITS, { op: 'act' }, { op: 'clear', slot: 3 }, { op: 'clear', slot: 4 }, { op: 'clear', slot: 5 }, ...H2_DANIELL, { op: 'close' }, ...H2_BUCKET,
    ],
    fail: [{ op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, ...H2_LEMONS, { op: 'close' }, ...H2_WIRE],
  },
  3: {
    main: [{ op: 'stop' }, { op: 'until', t: H3_TRIP + 0.005 }, { op: 'goto', x: SPOT.bareWire }, { op: 'act' }],
    tempt: [
      { op: 'until', ev: 'mixed' }, { op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, { op: 'clear', slot: 4 }, { op: 'close' },
      ...H2_LOFT, { op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, { op: 'act' }, ...buildJar(4, 'zinc-b', 'copper-s', 'daniell'), { op: 'close' },
      { op: 'until', t: H3_TRIP + 0.005 }, { op: 'goto', x: SPOT.bareWire }, { op: 'act' },
    ],
    fail: [{ op: 'until', ev: 'mixed' }, { op: 'goto', x: 15.2 }],
  },
  4: {
    // radio off, the second spool to the lantern, then two jars in a row, three strings side by side
    main: [...H4_RADIO_OFF, ...H4_LAMP, ...H4_RELINK],
    // meets the catalyst (2:01) and Kabir's stove, then recovers the same way
    tempt: [{ op: 'until', ev: 'catalyst' }, { op: 'goto', x: SPOT.packX0 - 0.45 }, { op: 'act' }, { op: 'goto', x: HOUSE.stove }, { op: 'act' },
      { op: 'goto', x: HOUSE.bench.act - 0.6 }, { op: 'act' }, { op: 'wait', s: 2 }, ...H4_RADIO_OFF, ...H4_LAMP, ...H4_RELINK],
    fail: [{ op: 'goto', x: 11.6 }],
  },
  5: {
    // the lemon out of the charge set, then crank hard, then back to the LED
    main: [{ op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, { op: 'clear', slot: 2 }, { op: 'close' }, ...H5_CRANK(1, 14)],
    tempt: [...H5_CRANK(1, 3), { op: 'goto', x: HOUSE.bench.act }, { op: 'act' }, { op: 'clear', slot: 2 }, { op: 'close' }, ...H5_CRANK(1, 14)],
    fail: [{ op: 'goto', x: HOUSE.dynamo }, { op: 'act' }, { op: 'crank', c: 0.25, s: 200 }],
  },
};
export const RUN_V = 4.2;         // KH per real second (Kabir's top run speed)

/**
 * The pure player for node tests: applies a route's ops to a night state with real-time costs
 * (walking at RUN_V; the bench panel pauses the clock), then runs the night to its end.
 * Returns { s, log, stars, label }.
 */
export function playRoute(s, name) {
  const ops = (ROUTES[s.hour] || {})[name];
  if (!ops) throw new Error('no route ' + name);
  let x = s.start ?? HOUSE.start.x, floor = 'ground';
  const H = HOURS[s.hour];
  // hour 3: Kabir's race starts at 12:08; unless stopped he pours about 4 s later (the scene runs him there)
  const race = () => {
    if (!H.race) return;
    if (!s.race && s.t >= H.race.t) raceStart(s);
    if (s.race && s.race.phase === 'wind' && s.t >= s.race.at + 4 / CLOCK.realPerHour) mixSlot(s);
  };
  const step = (dt) => { stepNight(s, dt); race(); };
  const real = (sec) => { const n = Math.ceil(sec * 20); for (let i = 0; i < n; i++) step(sec / n / CLOCK.realPerHour); };
  const until = (f) => { let g = 0; while (!s.done && !f() && g++ < 100000) step(1 / 2400); };
  let panel = false;
  for (const o of ops) {
    if (o.op === 'goto') { const k = s.carry === 'jar' ? 0.6 : s.lantern === 'carry' || s.carry === 'kits' || s.carry === 'bucket' ? 0.8 : 1; real(Math.abs(o.x - x) / (RUN_V * k)); x = o.x; }
    else if (o.op === 'climb') { real(HOUSE.loftY / 2.6 + 0.2); floor = o.to; }
    else if (o.op === 'until') until(o.ev === 'mixed' ? () => !!s.seen.mixed : o.ev ? () => !!s.seen[o.ev] : () => s.t >= o.t);
    else if (o.op === 'crank') { s.crank = o.c; real(o.s); s.crank = 0; }
    else if (o.op === 'stop') { until(() => !!s.race); raceStop(s); real(0.2); }
    else if (o.op === 'act' && s.groups) {
      const q = nearTarget(s, x, floor);
      if (q && act(s, q.id) === 'bench') panel = true;
      real(0.2);
    } else if (o.op === 'act') {
      if (Math.abs(x - HOUSE.lanternBench) < 1 && s.lantern === 'bench') s.lantern = 'carry';
      else if (Math.abs(x - HOUSE.hook.x) < 1 && s.lantern === 'carry') s.lantern = 'hook';
      else if (Math.abs(x - HOUSE.bench.act) < 1.5) panel = true;
      real(0.2);
    } else if (o.op === 'place') place(s, o.item, o.slot);
    else if (o.op === 'clear') clearSlot(s, o.slot);
    else if (o.op === 'link') setLink(s, o.i, o.to);
    else if (o.op === 'close') panel = false;
    else if (o.op === 'wait') { if (!panel) real(o.s); }
  }
  let guard = 0;
  while (!s.done && guard++ < 100000) step(1 / 600);
  const log = hourLog(s);
  return { s, log, stars: scoreHour(log), label: packLabel(s) || roomLabel(s) };
}

// -- Seeded randomness ---------------------------------------------------------------------------

export function seeded(seed = 1) {
  let a = seed | 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, range: (lo, hi) => lo + (hi - lo) * next(), int: (lo, hi) => lo + Math.floor((hi - lo + 1) * next()) };
}
