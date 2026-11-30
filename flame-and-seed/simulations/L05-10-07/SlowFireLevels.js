/**
 * SlowFireLevels - pure data + rules for "The Slow Fire" platformer (SlowFireRun.js).
 * No imports, no DOM: node-testable (untracked/november-impl/P-121/tests/science.mjs).
 * Spec: SlowFireRun.design.md (sections 1-4, 8).
 *
 * Units: x in Kabir heights (KH); ledge tops in coin-heights (ch) from the floor
 * (CO2 + water = 0). 1 ch = CH_KH KH on screen. Glucose starts at 90.
 *
 *   RULES, PHYS             the numbers from the spec
 *   level(n)                the level: ledges, walls, gates, satchels, door, edges (graph)
 *   dropResult(d, pad, T)   what one landing does: { kind, coins, heat }
 *   class Ledger            energy book: land(), spend(), lose(), step(dt); caught + heat +
 *                           left = start + spent always (check())
 *   impCount(T)             live heat imps for a warmth T
 *   routeSearch(lv, from, to)  DP over the ledge graph: max gross coins and the route
 *   playRoute(lv, ids)      a timed model run of a route (node science): result + T peak
 *
 * Ledges are one-way platforms (stood on from above only). A ledge whose top is above
 * Kabir's energy (his last landing, or a lift's top) cannot be landed on: energy only
 * goes down, and the only way up is a gate lift paid in coins.
 */

export const CH_KH = 0.6;

export const RULES = {
  start: 90,          // glucose height (ch)
  padMin: 1,          // a pad pays for 1 <= d <= padMax
  padMax: 3,          // over this: fireball (0 coins, all heat)
  T0: 37,             // cell warmth at rest
  heatPerCh: 0.6,     // warmth per ch turned to heat
  escape: 1.0,        // warmth lost through the wall per s (toward T0)
  bend: 43,           // above: pads droop (pay nothing), crumbling ledges go faster
  impStep: 1.5,       // live imps = floor((T - T0) / impStep)
  impSpeed: 1.2,      // KH/s toward Kabir
  knockBounce: 1.5,   // s a knocked coin bounces before it pops into heat
  safeAfterHit: 1.0,  // s
  crumble: 0.9,       // s from first touch to falling away
  crumbleHot: 0.45,   // same, above the bend line
  current: 2.4,       // KH/s cytoplasm streaming along the cavern floor, toward the fork
};

export const PHYS = {
  g: 18,              // KH/s^2
  maxFall: 14,        // KH/s
  run: 3.2, accel: 18, decel: 24,
  air: 0.6,           // air control
  jumpHold: 0.5,      // apex KH (held)
  jumpTap: 0.25,      // apex KH (tapped)
  coyote: 0.1,
  buffer: 0.12,
  halfW: 0.2,         // half body width (KH)
  foot: 0.12,         // support reach past a ledge end (KH)
};
export const JUMP_V = Math.sqrt(2 * PHYS.g * PHYS.jumpHold);

/** One landing with drop d (ch) on a pad or plain ledge, at warmth T. */
export function dropResult(d, pad, T = RULES.T0) {
  const R = RULES;
  if (d <= 1e-6) return { kind: 'none', coins: 0, heat: 0 };
  if (d > R.padMax + 1e-6) return { kind: 'fireball', coins: 0, heat: d };
  if (pad && d >= R.padMin - 1e-6) {
    if (T > R.bend) return { kind: 'droop', coins: 0, heat: d };
    return { kind: 'coin', coins: 1, heat: d - 1 };
  }
  return { kind: 'thud', coins: 0, heat: d };
}

export function impCount(T) { return Math.max(0, Math.floor((T - RULES.T0) / RULES.impStep + 1e-9)); }

/**
 * Level 2 rules (story spec section 3, P-127): ATP synthase turns once the H+ pile is >= turbine;
 * the O2 supply (soil air) holds o2Max, refills o2Refill per s, each pump uses o2Use; at 0 the chain
 * is backed up (a pump landing pays heat, not H+) until the supply is back to o2Resume.
 */
export const RULES2 = { turbine: 4, o2Max: 6, o2Start: 6, o2Refill: 1 / 4, o2Use: 0.5, o2Resume: 1 };

/** The O2 reaching the cell from the soil air (Level 2). step(dt) refills; pump() uses; backed. */
export class O2Supply {
  constructor(o = {}) {
    const R = { ...RULES2, ...o };
    this.max = R.o2Max; this.n = R.o2Start; this.refill = R.o2Refill; this.use = R.o2Use; this.resume = R.o2Resume;
    this.backed = false; this.backups = 0; this.backedT = 0; this.pumps = 0;
  }
  step(dt) {
    this.n = Math.min(this.max, this.n + this.refill * dt);
    if (this.backed) { this.backedT += dt; if (this.n >= this.resume - 1e-9) this.backed = false; }
  }
  /** A pump that pays: uses O2. False (and nothing used) while backed up. */
  pump() {
    if (this.backed) return false;
    this.n = Math.max(0, this.n - this.use);
    this.pumps++;
    if (this.n <= 1e-9) { this.backed = true; this.backups++; }
    return true;
  }
}

/**
 * A landing on Level 2 under the O2 supply: a pump that would pay while the chain is backed up
 * pays its drop as heat instead (kind 'backed'), so the balance holds. sup null = no O2 rule.
 */
export function landO2(book, l, sup, T = book.T) {
  if (sup && l.chain && l.pad && !book.used.has(l.id) && dropResult(book.height - l.top, true, T).kind === 'coin') {
    if (sup.backed) { const r = book.land({ ...l, pad: false }, T); r.kind = 'backed'; return r; }
    sup.pump();
  }
  return book.land(l, T);
}

// -- Level 1, Glycolysis -------------------------------------------------------------------

function level1(o = {}) {
  const flood = !!o.flood;
  const L = [];
  const add = (id, x0, x1, top, o = {}) => { L.push({ id, x0, x1, top, kind: o.kind || 'slab', pad: !!o.pad, crumble: !!o.crumble, membrane: o.kind === 'membrane', step: o.step ?? null, group: o.group || id }); };
  // floor: the cavern bottom (78). floorW carries the cytoplasm current toward the fork.
  add('floorW', 0, 44, 78, { kind: 'floor' });
  if (!flood) add('fork', 44, 51, 78, { kind: 'floor', pad: true });
  else {
    // Level 3: the fork floor opens into the fermentation chute (47.4-48.3), a 2-ch drop with no
    // pad into the vat (76); past the chute, the far end of the fork is the next-sugar beam.
    add('fork', 44, 47.4, 78, { kind: 'floor', pad: true });
    add('forkR', 48.3, 50.0, 78, { kind: 'floor', group: 'forkR' });
    add('lens', 50.0, 51, 78, { kind: 'floor', group: 'forkR' });
    add('vat', 45.9, 48.4, 76, { kind: 'vat' });
    // Kabir's sprint (P-128, spec 5): a door in the fork floor (44.6-45.4, Down) into a small muscle vat
    add('mvat', 44.45, 45.55, 76, { kind: 'vat', group: 'mvat' });
  }
  // start: the store ledge and the two gate lifts
  add('store', 1, 6, 90);
  add('g1lift', 6, 7.4, 90, { kind: 'lift' });
  add('g1', 7.4, 10, 91);
  add('g2lift', 10, 11.4, 91, { kind: 'lift' });
  // the split ledge (92): membrane patch (tiny stair below), the shortcut hole, the edge
  add('split', 11.4, 17.4, 92, { group: 'split' });
  add('splitM', 17.4, 18.8, 92, { kind: 'membrane', group: 'split' });
  add('splitN', 18.8, 19.6, 92, { group: 'split' });
  add('splitR', 20.5, 23, 92, { group: 'split' });
  // the tiny stair: a 2.5-ch drop through the membrane, then 23 steps of 0.5 ch, heading left
  add('st0', 16.0, 19.2, 89.5, { kind: 'step', step: 0 });
  for (let i = 1; i <= 22; i++) add('st' + i, 16.0 - 0.7 * i, 16.0 - 0.7 * (i - 1), 89.5 - 0.5 * i, { kind: 'step', step: i });
  // the main path: 10 ledges from the split (M1..M9 + the fork), 4 pads reached by 3-ch drops
  add('M1', 23.0, 25.4, 91.5);
  add('M2', 26.4, 28.6, 91.0);                       // across the gap; the satchels (step 6, spec C3)
  add('M3', 28.4, 32.0, 88.0, { pad: true });        // pad A
  add('M4', 32.0, 34.0, 87.75, { crumble: true });
  add('M5', 34.1, 37.0, 84.75, { pad: true });       // pad B: only from M4
  add('M6', 37.0, 39.6, 84.5);
  add('M7', 39.4, 42.2, 81.5, { pad: true });        // pad C
  add('M8', 42.2, 43.2, 81.25, { crumble: true });
  add('M9', 43.2, 44.0, 81.0);
  const byId = Object.fromEntries(L.map((l) => [l.id, l]));

  // Walls block sideways movement for feet below h1 and head above h0 (ch). 'up' walls exist
  // only once that gate has risen (the cage shuts behind Kabir).
  const walls = [
    { id: 'wl', x: 0, h0: 0, h1: 200 },
    { id: 'wr', x: 51, h0: 0, h1: 200 },
    { id: 'g1r', x: 7.4, h0: 88.6, h1: 91 },
    { id: 'g1l', x: 6.0, h0: 89.9, h1: 94, gate: 'gate1' },
    { id: 'g2r', x: 11.4, h0: 89.6, h1: 92 },
    { id: 'g2l', x: 10.0, h0: 90.9, h1: 95, gate: 'gate2' },
  ];
  if (flood) {
    walls.push({ id: 'vatL', x: 45.9, h0: 60, h1: 77.98 }, { id: 'vatR', x: 48.4, h0: 60, h1: 77.98 });
    walls.push({ id: 'mvL', x: 44.45, h0: 60, h1: 77.98 }, { id: 'mvR', x: 45.55, h0: 60, h1: 77.98 });
    // step 6 (M2): full satchels (NADH) stop the orb there, before any pad; the scene switches this wall on
    walls.push({ id: 'jam', x: 27.8, h0: 90.9, h1: 93, jam: true });
  }
  const gates = [
    { id: 'gate1', lift: 'g1lift', from: 90, to: 91, cost: 1, slotX: 6.7 },
    { id: 'gate2', lift: 'g2lift', from: 91, to: 92, cost: 1, slotX: 10.7 },
  ];
  const satchels = flood
    ? [{ id: 'sat1', ledge: 'split', x: 12.25 }, { id: 'sat2', ledge: 'split', x: 12.6 }]   // the rack
    : [{ id: 'sat1', ledge: 'M2', x: 27.5 }, { id: 'sat2', ledge: 'M2', x: 28.0 }];
  const doors = { root: 49.4, far: 46.6, chute: 47.9, end: 48.8 };

  // The graph the route search walks (and dropTo/route drive). how: walkR / walkL off the
  // ledge's end, jumpR across a gap, membrane (down + jump), hole (walk into the gap),
  // gate (ride the lift; costs a coin). d is computed from tops.
  const E = [
    ['store', 'g1', 'gate', 'gate1'], ['g1', 'split', 'gate', 'gate2'],
    ['split', 'splitN', 'walkR'], ['splitN', 'splitR', 'jumpR'], ['splitN', 'floorW', 'hole'],
    ['split', 'st0', 'membrane'], ['splitR', 'M1', 'walkR'],
    ['M1', 'M2', 'jumpR'], ['M1', 'floorW', 'fall'],
    ['M2', 'M3', 'walkR'], ['M3', 'M4', 'walkR'], ['M3', 'M5', 'jumpR'], ['M3', 'floorW', 'fall'],
    ['M4', 'M5', 'walkR'], ['M4', 'floorW', 'fall'],
    ['M5', 'M6', 'walkR'], ['M6', 'M7', 'walkR'], ['M7', 'M8', 'walkR'], ['M7', 'M9', 'jumpR'], ['M7', 'floorW', 'fall'],
    ['M8', 'M9', 'walkR'], ['M8', 'floorW', 'fall'], ['M9', 'fork', 'walkR'], ['floorW', 'fork', 'walkR'],
  ];
  for (let i = 0; i < 22; i++) E.push(['st' + i, 'st' + (i + 1), 'walkL']);
  E.push(['st22', 'floorW', 'walkL']);
  if (flood) E.push(['fork', 'vat', 'hole'], ['fork', 'forkR', 'jumpR'], ['forkR', 'lens', 'walkR'], ['fork', 'mvat', 'sprint']);
  const edges = E.map(([from, to, how, gate]) => {
    const a = byId[from], b = byId[to];
    const d = how === 'gate' ? 0 : Math.max(0, a.top - b.top);
    return { from, to, how, gate: gate || null, d, pad: b.pad };
  });
  const base = {
    n: 1, id: 'L1', name: 'Glycolysis', where: 'cytoplasm caverns',
    start: { ledge: 'store', x: 2.6, coins: 2, height: RULES.start },
    fork: 'fork', ledges: L, byId, walls, gates, satchels, doors, edges,
    bounds: { x0: 0, x1: 51, h0: 74, h1: 99 },
    current: { ledge: 'floorW', v: RULES.current },
    split: { ledge: 'split', x: 12.4 },
    hole: { x0: 19.6, x1: 20.5, top: 92 },
    hint: { hole: 19.0, membrane: 18.1 },
    routes: {
      shortcut: ['store', 'g1', 'split', 'splitN', 'floorW', 'fork'],
      stair: ['store', 'g1', 'split', 'st0', ...Array.from({ length: 22 }, (_, i) => 'st' + (i + 1)), 'floorW', 'fork'],
      main: ['store', 'g1', 'split', 'splitN', 'splitR', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'fork'],
    },
  };
  if (!flood) return base;
  const R = base.routes;
  return {
    ...base, n: 3, id: 'L3', name: 'No oxygen', where: 'the caverns, flooded', look: 'flood',
    bounds: { ...base.bounds, x1: 52 },     // the camera may pass the wall a little: the beam clears the HUD
    holes: [{ ...base.hole }, { x0: 47.4, x1: 48.3, top: 78 }],
    chute: { x0: 47.4, x1: 48.3, top: 78, to: 'vat' },
    step6: { ledge: 'M2', x: 27.8 },
    water: 80.9,                 // the flood line (ch); the far door is under it
    camFloor: 75.4,              // the camera may go down to show the vat
    laps: 3, keep: 2,            // the root takes coins above 2; 2 stay for the next lap's lifts
    bottles: [46.3, 46.75, 47.2],
    stars: [3, 4, 6],            // laps, then net coins
    end: 'vat',
    // P-128 (spec 3 L3): the root meter drains while the level runs; a lap adds max(0, purse - 2).
    // Tuning rule: drain = 2 / (1.15 x the measured autopilot main lap). Measured 2026-11-27: 20.7 s.
    root: { start: 3, cap: 6 },
    drain: 2 / (1.15 * 24.5),    // notches per s (about 1 per 14 s); 24.5 s = autopilot main lap, P-128 B (wading + CO2)
    waterRise: 0.4,              // ch per lap
    wade: 0.75,                  // run speed under the water line
    sprint: { x0: 44.6, x1: 45.4, x: 45.0, ledge: 'mvat' },   // the animal way: lactate (a Lens window)
    mbottle: 45.0,
    routes: {
      main: [...R.main, 'vat'],                  // glycolysis + the chute (fermentation)
      skip: [...R.main, 'forkR', 'lens'],         // straight on to the next sugar
      shortcut: [...R.shortcut, 'vat'],
      stair: [...R.stair, 'vat'],
      sprint: [...R.main, 'mvat'],               // Kabir's sprint door: lactate, a chute lap
    },
  };
}

// -- Level 2, With oxygen ---------------------------------------------------------------

/**
 * Inside the mitochondrion, from the fork (78) down to the floor (0). The transfer ledge
 * (a carbon leaves as CO2), the Krebs ring (2 enzyme pads; its steps fill NADH satchels and
 * vent the other carbons), then the chain: 26 pump pads in four zigzag flights, every drop
 * 2.5 or 3 ch, ending on the oxygen floor (the 26th pump). Each flight's step faces (risers)
 * stop a walk back off a ledge. Two gaps drop a whole flight (big drops), two pads crumble,
 * and a see-through patch on the first turn drops into a tiny back stair (layer 'back',
 * behind the flight) that rejoins further down.
 */
function level2() {
  const L = [];
  const add = (id, x0, x1, top, o = {}) => {
    const l = { id, x0, x1, top, kind: o.kind || 'slab', pad: !!o.pad, crumble: !!o.crumble, membrane: o.kind === 'membrane', step: o.step ?? null, group: o.group || id };
    for (const k of ['layer', 'chain', 'ring', 'flight', 'toBack', 'event']) if (o[k] != null) l[k] = o[k];
    L.push(l);
    return l;
  };
  const walls = [{ id: 'wl', x: 0, h0: -5, h1: 200 }];
  const riser = (x, lower, upper, of) => walls.push({ id: 'r' + walls.length, x, h0: lower - 0.05, h1: upper, layer: 'main', of });
  // entry + the Krebs ring
  add('entry', 0.3, 5.0, 78, { event: 'vent' });
  add('R1', 4.8, 7.2, 75.5, { pad: true, ring: 1 });
  add('R2', 7.2, 8.6, 75.0, { ring: 2, event: 'nadh' });
  add('R3', 8.6, 10.0, 74.5, { ring: 3, event: 'co2' });
  add('R4', 9.8, 12.4, 72.0, { pad: true, ring: 4, event: 'co2' });
  add('C0', 12.4, 16.4, 71.5, { event: 'hand' });
  riser(5.0, 75.5, 78); riser(7.2, 75.0, 75.5); riser(8.6, 74.5, 75.0); riser(10.0, 72.0, 74.5); riser(12.4, 71.5, 72.0);
  // the chain: drop n (1..26) is 2.5 when n is odd, 3 when even; 71.5 -> 0
  const top = [71.5];
  for (let n = 1; n <= 26; n++) top[n] = top[n - 1] - (n % 2 ? 2.5 : 3);
  const C = {};
  const pad = (n, x0, x1, o = {}) => (C[n] = add('C' + n, x0, x1, top[n], { pad: true, chain: n, ...o }));
  // flight A (right): C1..C7; a gap in C6
  let x = 16.2;
  for (let n = 1; n <= 7; n++) {
    if (n === 6) { pad(6, x, x + 3.0, { flight: 'A', group: 'C6' }); add('C6b', x + 3.9, x + 4.9, top[6], { flight: 'A', group: 'C6' }); x += 4.9 - 0.2; continue; }
    const l = pad(n, x, x + 3.0, { flight: 'A' });
    x = l.x1 - 0.2;
  }
  // turn: C8 = left plain part, see-through patch, the pad part (where he lands)
  const c7 = C[7];
  add('C8L', c7.x1 - 1.6, c7.x1 - 0.6, top[8], { group: 'C8', flight: 'B' });
  add('C8m', c7.x1 - 0.6, c7.x1 + 0.4, top[8], { kind: 'membrane', group: 'C8', flight: 'B', toBack: true });
  pad(8, c7.x1 + 0.4, c7.x1 + 2.2, { group: 'C8', flight: 'B' });
  const foldR1 = c7.x1 + 2.6;
  walls.push({ id: 'foldR1', x: foldR1, h0: top[8] - 0.05, h1: 90, fold: true });
  // flight B (left): C9..C13, C11 crumbles
  x = c7.x1 - 1.6 + 0.2;
  for (let n = 9; n <= 13; n++) { const l = pad(n, x - 3.0, x, { flight: 'B', crumble: n === 11 }); x = l.x0 + 0.2; }
  // turn: C14 (left)
  const c13 = C[13];
  pad(14, c13.x0 - 2.4, c13.x0 + 1.4, { flight: 'C' });
  const foldL = c13.x0 - 2.8;
  walls.push({ id: 'foldL', x: foldL, h0: top[14] - 0.05, h1: top[8], fold: true });
  // flight C (right): C15..C20; a gap in C18
  x = C[14].x1 - 0.2;
  for (let n = 15; n <= 20; n++) {
    if (n === 18) { pad(18, x, x + 3.0, { flight: 'C', group: 'C18' }); add('C18b', x + 3.9, x + 4.9, top[18], { flight: 'C', group: 'C18' }); x += 4.9 - 0.2; continue; }
    const l = pad(n, x, x + 3.0, { flight: 'C' }); x = l.x1 - 0.2;
  }
  // turn: C21 (right)
  const c20 = C[20];
  pad(21, c20.x1 - 1.6, c20.x1 + 2.2, { flight: 'D' });
  const foldR2 = c20.x1 + 2.6;
  walls.push({ id: 'foldR2', x: foldR2, h0: -5, h1: top[8] - 0.1, fold: true });
  // flight D (left): C22..C25, C24 crumbles; then the oxygen floor (the 26th pump)
  x = C[21].x0 + 0.2;
  for (let n = 22; n <= 25; n++) { const l = pad(n, x - 3.0, x, { flight: 'D', crumble: n === 24 }); x = l.x0 + 0.2; }
  const damX = 15.6;
  add('floor', damX, foldR2, 0, { kind: 'floor', pad: true, chain: 26, layer: 'both', event: 'o2' });
  // risers between the steps of each flight (the step face of the higher ledge)
  const seq = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6b', 'C7', 'C8', 'C8L', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18b', 'C19', 'C20', 'C21', 'C22', 'C23', 'C24', 'C25'];
  const byId = Object.fromEntries(L.map((l) => [l.id, l]));
  for (let i = 1; i < seq.length; i++) {
    const a = byId[seq[i - 1]], b = byId[seq[i]];
    if (a.top <= b.top + 0.01) continue;
    const goingLeft = b.x0 < a.x0 - 0.5;
    // the turns (C8, C14, C21): the way on runs back under the step above, so no riser there
    if (seq[i] === 'C8' || seq[i] === 'C14' || seq[i] === 'C21') continue;
    riser(goingLeft ? a.x0 : a.x1, b.top, a.top, a.id);
  }
  // the tiny back stair: 0.5-ch steps, behind flight B, from under the patch to C12
  const st0x1 = byId.C8m.x1 + 0.1;
  const target = C[12];
  const nSteps = Math.round((top[8] - 2 - (target.top + 0.5)) / 0.5);
  const wStep = (st0x1 - 0.9 - (target.x1 - 1.6)) / nSteps;
  add('st0', st0x1 - 1.0, st0x1, top[8] - 2, { kind: 'step', step: 0, layer: 'back' });
  for (let i = 1; i <= nSteps; i++) {
    const x1 = st0x1 - 1.0 - wStep * (i - 1) + (i === 1 ? 0 : 0);
    add('st' + i, x1 - wStep, x1, top[8] - 2 - 0.5 * i, { kind: 'step', step: i, layer: 'back' });
  }
  walls.push({ id: 'stR', x: st0x1, h0: top[8] - 3, h1: top[8] - 0.1, layer: 'back' });
  target.layer = 'both';
  walls.push({ id: 'wr', x: foldR2 + 0.05, h0: -5, h1: 200 });
  const byId2 = Object.fromEntries(L.map((l) => [l.id, l]));

  // the graph: the main path, the gaps (hole + jump), the stair, and every fall
  const E = [
    ['entry', 'R1', 'walkR'], ['R1', 'R2', 'walkR'], ['R2', 'R3', 'walkR'], ['R3', 'R4', 'walkR'], ['R4', 'C0', 'walkR'], ['C0', 'C1', 'walkR'],
    ['C1', 'C2', 'walkR'], ['C2', 'C3', 'walkR'], ['C3', 'C4', 'walkR'], ['C4', 'C5', 'walkR'], ['C5', 'C6', 'walkR'], ['C6', 'C6b', 'jumpR'], ['C6b', 'C7', 'walkR'],
    ['C7', 'C8', 'walkR'], ['C8', 'C8L', 'walkL'], ['C8', 'st0', 'membrane'], ['C8L', 'C9', 'walkL'],
    ['C9', 'C10', 'walkL'], ['C10', 'C11', 'walkL'], ['C11', 'C12', 'walkL'], ['C12', 'C13', 'walkL'], ['C13', 'C14', 'walkL'],
    ['C14', 'C15', 'walkR'], ['C15', 'C16', 'walkR'], ['C16', 'C17', 'walkR'], ['C17', 'C18', 'walkR'], ['C18', 'C18b', 'jumpR'], ['C18b', 'C19', 'walkR'],
    ['C19', 'C20', 'walkR'], ['C19', 'C21', 'slide'], ['C20', 'C21', 'walkR'], ['C21', 'C22', 'walkL'], ['C22', 'C23', 'walkL'], ['C23', 'C24', 'walkL'], ['C24', 'C25', 'walkL'], ['C25', 'floor', 'walkL'],
  ];
  for (let i = 0; i < nSteps; i++) E.push(['st' + i, 'st' + (i + 1), 'walkL']);
  E.push(['st' + nSteps, target.id, 'walkL']);
  // a gap or a crumbled pad drops onto whatever main ledge is under it
  const under = (xq, above) => {
    let best = null;
    for (const l of L) {
      if (l.layer === 'back' || l.top >= above - 1e-6) continue;
      if (xq < l.x0 - PHYS.foot || xq > l.x1 + PHYS.foot) continue;
      if (!best || l.top > best.top) best = l;
    }
    return best;
  };
  const holeA = { x0: C[6].x1, x1: byId2.C6b.x0, top: top[6] };
  const holeC = { x0: C[18].x1, x1: byId2.C18b.x0, top: top[18] };
  for (const [from, h] of [['C6', holeA], ['C18', holeC]]) { const u = under((h.x0 + h.x1) / 2, h.top); if (u) E.push([from, u.id, 'hole']); }
  for (const id of ['C11', 'C24']) { const l = byId2[id]; const u = under((l.x0 + l.x1) / 2, l.top); if (u) E.push([id, u.id, 'fall']); }
  const edges = E.map(([from, to, how]) => {
    const a = byId2[from], b = byId2[to];
    return { from, to, how, gate: null, d: Math.max(0, a.top - b.top), pad: b.pad };
  });
  const main = ['entry', 'R1', 'R2', 'R3', 'R4', 'C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C6b', 'C7', 'C8', 'C8L', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C18b', 'C19', 'C20', 'C21', 'C22', 'C23', 'C24', 'C25', 'floor'];
  const cut = (a, b) => main.slice(main.indexOf(a), main.indexOf(b) + 1);
  const dropA = edges.find((e) => e.from === 'C6' && e.how === 'hole').to;
  const dropC = edges.find((e) => e.from === 'C18' && e.how === 'hole').to;
  return {
    n: 2, id: 'L2', name: 'With oxygen', where: 'inside a mitochondrion', look: 'mito',
    start: { ledge: 'entry', x: 1.2, coins: 0, height: 78 },
    fork: 'floor', ledges: L, byId: byId2, walls, gates: [], satchels: [], edges,
    bounds: { x0: 0, x1: foldR2 + 0.05, h0: -4, h1: 84 },
    current: { ledge: null, v: 0 },
    split: null,
    holes: [holeA, holeC],
    hint: { membrane: (byId2.C8m.x0 + byId2.C8m.x1) / 2 },
    dam: { x0: 12.7, x1: damX, wall: damX, turbineY: 1.2 },
    folds: walls.filter((w) => w.fold),
    ring: { cx: 8.4, cy: 71.5 * CH_KH, r: 1.3 },
    vent: { x: 2.9 },
    doors: { end: damX + 1.3 },
    prior: { caught: 4, heat: 10, spent: 2, start: RULES.start },   // Level 1's main path
    stars: [0, 20, 27],
    carbons: 3, nadh0: 2,
    routes: {
      main,
      gapA: [...cut('entry', 'C6'), dropA, ...cut(dropA, 'floor').slice(1)],
      gapC: [...cut('entry', 'C18'), dropC, ...cut(dropC, 'floor').slice(1)],
      stair: [...cut('entry', 'C8'), ...Array.from({ length: nSteps + 1 }, (_, i) => 'st' + i), ...cut(target.id, 'floor')],
      lotus: [...cut('entry', 'C19'), ...cut('C21', 'floor')],
    },
    // the Warm lotus bypass (alternative oxidase): Down on C19's mouth slides to C21, past 2 pumps
    bypass: { from: 'C19', to: 'C21', x0: byId2.C19.x1 - 1.45, x1: byId2.C19.x1 - 0.7, mouth: byId2.C19.x1 - 1.05, land: byId2.C21.x1 - 0.75 },
    // catchable CO2 (spec 5): the vent, then ring steps R3 and R4
    co2: 3,
  };
}

export function level(n = 1) {
  if (n === 1) return level1();
  if (n === 2) return level2();
  if (n === 3) return level1({ flood: true });
  throw new Error('SlowFireLevels: level ' + n + ' is not built yet (Phase 2)');
}

/** The ledge whose top is at height h (ch) under x (KH), or null. */
export function ledgeAt(lv, x, h, eps = 0.02) {
  for (const l of lv.ledges) if (x >= l.x0 - PHYS.foot && x <= l.x1 + PHYS.foot && Math.abs(l.top - h) < eps) return l;
  return null;
}

// -- The energy book ----------------------------------------------------------------------

export class Ledger {
  constructor(start = RULES.start, coins = 0) {
    this.start = start;
    this.height = start;       // energy left in the sugar (ch) = Kabir's last landing
    this.spent = 0;            // coins paid into gates (ch lifted)
    this.caught = 0;           // coins caught and kept (gross catches minus coins lost to imps)
    this.gross = 0;            // every coin a pad popped
    this.lost = 0;             // coins knocked loose that popped into heat
    this.heat = 0;             // ch turned to heat
    this.purse = coins;        // coins in hand
    this.T = RULES.T0;
    this.peak = RULES.T0;
    this.peakImps = 0;
    this.log = [];             // [{ ledge, d, kind, coins, heat, T }]
    this.used = new Set();     // pads that have paid
  }
  /** A landing on ledge l (an object with top, pad, id). Returns the dropResult. */
  land(l, T = this.T) {
    const d = Math.max(0, this.height - l.top);
    let r = dropResult(d, l.pad && !this.used.has(l.id), T);
    if (r.kind === 'none') { this.height = Math.min(this.height, l.top); return { ...r, d, ledge: l.id }; }
    if (r.coins) { this.used.add(l.id); this.gross += r.coins; this.caught += r.coins; this.purse += r.coins; }
    this.height = l.top;
    this._heat(r.heat);
    const e = { ...r, d, ledge: l.id, T: this.T };
    this.log.push(e);
    return e;
  }
  /** Pay one coin into a gate that lifts dh (ch). False when the purse is empty. */
  spend(dh = 1) {
    if (this.purse <= 0) return false;
    this.purse--;
    this.spent += dh;
    this.height += dh;
    this.log.push({ ledge: 'gate', d: -dh, kind: 'spend', coins: -1, heat: 0, T: this.T });
    return true;
  }
  /** A coin an imp knocked loose: back to the purse (grabbed) or into heat. */
  knock() { if (this.purse <= 0 || this.caught <= 0) return false; this.purse--; return true; }
  regrab() { this.purse++; }
  lose() { this.caught--; this.lost++; this._heat(1); }
  /** Level 2 bypass slide (alternative oxidase): down to top with no pump; all of it is heat. */
  slide(top) {
    const d = Math.max(0, this.height - top);
    this.height = Math.min(this.height, top);
    this._heat(d);
    const e = { ledge: 'slide', d, kind: 'slide', coins: 0, heat: d, T: this.T };
    this.log.push(e);
    return e;
  }
  _heat(ch) {
    if (ch <= 0) return;
    this.heat += ch;
    this.T += ch * RULES.heatPerCh;
    this._peak();
  }
  _peak() { this.peak = Math.max(this.peak, this.T); this.peakImps = Math.max(this.peakImps, impCount(this.T)); }
  step(dt) { if (this.T > RULES.T0) this.T = Math.max(RULES.T0, this.T - RULES.escape * dt); }
  get imps() { return impCount(this.T); }
  get net() { return this.caught - this.spent; }
  get left() { return this.height; }
  /** caught + heat + left = start + spent (to rounding). */
  check() { return Math.abs(this.caught + this.heat + this.height - (this.start + this.spent)) < 1e-6; }
  state() {
    const r = (v) => Math.round(v * 100) / 100;
    return { height: r(this.height), coins: this.purse, caught: this.caught, gross: this.gross, lost: this.lost, spent: this.spent, net: this.net, heat: r(this.heat), left: r(this.height), T: r(this.T), peak: r(this.peak), imps: this.imps, peakImps: this.peakImps, balanced: this.check() };
  }
}

// -- Route search ------------------------------------------------------------------------

/**
 * Max gross coins from ledge `from` to ledge `to` over the graph (cool cell: the bend never
 * applies, so this is an upper bound). The graph is a DAG in energy (every edge goes down
 * or is a paid gate), so a memoised DFS is the DP.
 */
export function routeSearch(lv, from = lv.start.ledge, to = lv.fork) {
  const out = new Map();
  for (const e of lv.edges) { if (!out.has(e.from)) out.set(e.from, []); out.get(e.from).push(e); }
  const memo = new Map();
  const best = (id) => {
    if (id === to) return { coins: 0, path: [to] };
    if (memo.has(id)) return memo.get(id);
    memo.set(id, null);                            // guards a cycle (there is none)
    let b = null;
    for (const e of out.get(id) || []) {
      const sub = best(e.to);
      if (!sub) continue;
      const c = (e.how === 'gate' ? 0 : dropResult(e.d, e.pad).coins) + sub.coins;
      if (!b || c > b.coins) b = { coins: c, path: [id, ...sub.path] };
    }
    memo.set(id, b);
    return b;
  };
  const r = best(from);
  return { max: r ? r.coins : 0, path: r ? r.path : [] };
}

/** Every route from -> to (for the science table: no route pays more than the max). */
export function allRoutes(lv, from = lv.start.ledge, to = lv.fork, cap = 5000) {
  const out = new Map();
  for (const e of lv.edges) { if (!out.has(e.from)) out.set(e.from, []); out.get(e.from).push(e); }
  const res = [];
  const walk = (id, path, coins) => {
    if (res.length >= cap) return;
    if (id === to) { res.push({ path, coins }); return; }
    for (const e of out.get(id) || []) walk(e.to, [...path, e.to], coins + (e.how === 'gate' ? 0 : dropResult(e.d, e.pad).coins));
  };
  walk(from, [from], 0);
  return res;
}

// -- A timed model run (node science) ---------------------------------------------------

/**
 * Plays a route through the Ledger with a simple clock: walking at PHYS.run between the
 * landing point and the exit, plus fall time. Warmth escapes as it goes; imps are counted
 * from T. Returns the ledger state plus the per-landing log.
 */
export function playRoute(lv, ids, o = {}) {
  const book = new Ledger(lv.start.height, lv.start.coins);
  const byId = lv.byId;
  let t = 0;
  let x = lv.start.x;
  const sup = o.o2 ? new O2Supply(o.o2 === true ? {} : o.o2) : null;
  const tick = (secs) => { const n = Math.ceil(secs / 0.01); for (let i = 0; i < n; i++) { book.step(secs / n); sup?.step(secs / n); } t += secs; };
  for (let i = 1; i < ids.length; i++) {
    const a = byId[ids[i - 1]], b = byId[ids[i]];
    const e = lv.edges.find((q) => q.from === a.id && q.to === b.id);
    if (!e) throw new Error('no edge ' + a.id + ' -> ' + b.id);
    if (e.how === 'gate') {
      const g = lv.gates.find((q) => q.id === e.gate);
      tick(Math.abs(g.slotX - x) / PHYS.run + 1.2);
      book.spend(g.to - g.from);
      x = byId[g.lift].x1 + 0.3;
      continue;
    }
    if (e.how === 'slide') { tick(Math.abs(lv.bypass.mouth - x) / PHYS.run + 1.4); book.slide(b.top); x = lv.bypass.land; book.land(b, book.T); continue; }
    const hole = e.how === 'hole' ? ((lv.holes || []).find((h) => Math.abs(h.x0 - a.x1) < 0.05) || lv.hole) : null;
    const exitX = e.how === 'walkL' ? a.x0 : e.how === 'membrane' ? lv.hint.membrane : e.how === 'sprint' ? lv.sprint.x : hole ? hole.x0 + 0.4 : e.how === 'fall' ? x : a.x1;
    const fall = Math.sqrt((2 * Math.max(0.05, (a.top - b.top) * CH_KH)) / PHYS.g);
    tick(Math.abs(exitX - x) / (o.run || PHYS.run) + (e.d > 0 ? fall : 0.47));
    const dir = e.how === 'walkL' ? -1 : 1;
    x = e.how === 'membrane' || e.how === 'hole' || e.how === 'fall' || e.how === 'sprint' ? exitX : exitX + dir * Math.min(1.4, PHYS.run * fall);
    x = Math.max(b.x0, Math.min(b.x1, x));
    landO2(book, b, sup);
  }
  tick(o.tail ?? 3);
  return { ...book.state(), log: book.log, t: Math.round(t * 100) / 100, backups: sup ? sup.backups : 0, backed: book.log.filter((q) => q.kind === 'backed').length };
}

// -- Level 3: laps (node science) ---------------------------------------------------------

/**
 * Level 3 without oxygen: plays laps through the satchel rule. Each lap is a fresh glucose
 * (a route of level 3). Step 6 (M2) fills the satchels (NAD+ -> NADH) and needs them empty;
 * the chute (vat) empties them again (fermentation hands NAD+ back). A lap that reaches M2
 * with full satchels jams there: the orb stops. ways: 'main' | 'skip' | 'shortcut' | 'stair'.
 * Returns per lap { way, caught, spent, heat, left, product, net, jam, balanced } + totals.
 */
export function playLaps(lv, ways, o = {}) {
  const out = [];
  let full = false, purse = lv.start.coins, root = 0;
  for (const way of ways) {
    let ids = lv.routes[way];
    if (purse < 2) { out.push({ way, broke: true }); break; }
    const at6 = ids.indexOf(lv.step6.ledge);
    const jam = at6 >= 0 && full;
    if (jam) ids = ids.slice(0, at6 + 1);
    const r = playRoute({ ...lv, start: { ...lv.start, coins: purse } }, ids, o);
    if (at6 >= 0 && !jam) full = true;
    const fermented = ids[ids.length - 1] === 'vat' || ids[ids.length - 1] === 'mvat';
    if (fermented) full = false;
    const lap = {
      way, caught: r.caught, spent: r.spent, heat: r.heat, left: fermented ? 0 : r.left, product: fermented ? r.left : 0,
      net: r.caught - r.spent, jam, full, balanced: r.balanced,
    };
    out.push(lap);
    purse = r.coins;
    if (jam) break;
    const give = Math.max(0, purse - lv.keep);
    root += give; purse -= give;
  }
  const sum = (k) => out.reduce((a, q) => a + (q[k] || 0), 0);
  return { laps: out, caught: sum('caught'), spent: sum('spent'), heat: Math.round(sum('heat') * 100) / 100, product: sum('product'), net: sum('net'), root, purse };
}

/**
 * The L3 root meter (P-128, spec 3): notches 0..cap, start lv.root.start, drain lv.drain per s while
 * the level runs; a lap ending adds max(0, net to the root). laps: [[seconds, give], ...].
 * Returns { t, end, low, stall } as the P-124 l3meter.mjs check.
 */
export function rootMeter(lv, laps, dt = 0.1) {
  const cap = lv.root.cap;
  let m = lv.root.start, stall = 0, t = 0, low = m;
  for (const [sec, give] of laps) {
    for (let s = 0; s < sec - 1e-9; s += dt) { m -= lv.drain * dt; if (m < 0) { stall += dt; m = 0; } low = Math.min(low, m); }
    t += sec; m = Math.min(cap, m + Math.max(0, give));
  }
  const r = (v) => Math.round(v * 100) / 100;
  return { t: Math.round(t), end: r(m), low: r(low), stall: Math.round(stall * 10) / 10 };
}
