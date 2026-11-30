/**
 * ChainKit - the alkane family for the gas-cylinder lesson (L04-02-01). Holds
 * the eight named straight chains with their real boiling points, the shelf of
 * seven fuels with their real chain-length ranges, and every drawing the three
 * NamingGameScene presets share: skeletons, fuel containers, a beaker, a
 * temperature axis, a gas cylinder, a diya and a street lamp.
 *
 * No scene class lives here. Numbers are real (1 atm); the carbon skeleton art
 * is CarbonKit's Mol, reused rather than redrawn.
 */
import {
  Mol, drawMol, drawMolAt, centreMol, BOND_LEN,
  W, H, rr, ellipse, pill, font, mix, alpha, darken, lighten, drawFlame, mulberry32,
} from '../shared/CarbonKit.js';
import { drawCandle } from '../L01-01-01/BurnKit.js';

/** The degree sign, built from a char code so no file ever holds a non-ASCII byte. */
export const DEG = String.fromCharCode(176);

/** The eight named alkanes. bp/mp in degrees C at 1 atmosphere (real values). */
export const ALKANES = [
  { n: 1, name: 'methane', bp: -161.5, mp: -182.5 },
  { n: 2, name: 'ethane', bp: -88.6, mp: -182.8 },
  { n: 3, name: 'propane', bp: -42.1, mp: -187.7 },
  { n: 4, name: 'butane', bp: -0.5, mp: -138.3 },
  { n: 5, name: 'pentane', bp: 36.1, mp: -129.7 },
  { n: 6, name: 'hexane', bp: 68.7, mp: -95.0 },
  { n: 7, name: 'heptane', bp: 98.4, mp: -90.6 },
  { n: 8, name: 'octane', bp: 125.6, mp: -57.0 },
];
export const CHAIN_COUNT = 8;

/** Boiling points for the longer chains the ladder shows (real, 1 atm). */
export const BP_LONG = {
  9: 150.8, 10: 174.1, 11: 195.6, 12: 216.2, 13: 241.5, 14: 253.2, 15: 270.3,
  16: 287.4, 17: 292.1, 18: 344.4, 19: 356.4, 20: 343.1, 21: 372.6, 22: 390.9,
  23: 407.5, 24: 426.0, 25: 444.7,
};

/** Candle wax: a solid that melts near 55 C and boils near 400 C, off this scale. */
export const WAX = { n: 25, name: 'candle wax', mp: 55, bp: null };

export function alkaneOf(n) { return ALKANES[(Math.max(1, Math.min(CHAIN_COUNT, n | 0))) - 1]; }
export function nameOf(n) { return alkaneOf(n).name; }
export function bpOf(n) { const a = alkaneOf(n); return a.bp; }

/** C and H only: CnH(2n+2). Plain digits - the course font has no subscripts. */
export function formula(nC, nH = null) {
  const h = nH == null ? 2 * nC + 2 : nH;
  return `C${nC}H${h}`;
}

/** solid / liquid / gas at a temperature. A null bp never boils. */
export function stateAt(tempC, bp, mp = -1000) {
  if (bp != null && tempC >= bp) return 'gas';
  if (tempC < mp) return 'solid';
  return 'liquid';
}
export const STATE_COL = (c, s) => (s === 'gas' ? c.s1 : s === 'solid' ? c.s5 : c.s2);

/**
 * The shelf of seven fuels. lo/hi are real carbon-count ranges; bp is the
 * representative boiling point (null = the solid ones, which break down before
 * they boil). mid and key give the two sort orders, which are the same order.
 */
export const FUELS = [
  { id: 'gas', label: 'cooking gas', kind: 'cylinder', lo: 3, hi: 4, bp: -20, key: 3.5, room: 'gas' },
  { id: 'lighter', label: 'lighter fluid', kind: 'can', lo: 5, hi: 6, bp: 50, key: 5.5, room: 'liquid' },
  { id: 'petrol', label: 'petrol', kind: 'can', lo: 6, hi: 10, bp: 115, key: 8, room: 'liquid' },
  { id: 'kero', label: 'kerosene', kind: 'tall', lo: 12, hi: 15, bp: 240, key: 13.5, room: 'liquid' },
  { id: 'diesel', label: 'diesel', kind: 'jerry', lo: 16, hi: 20, bp: 340, key: 18, room: 'liquid' },
  { id: 'wax', label: 'candle wax', kind: 'candle', lo: 20, hi: 30, bp: null, key: 25, room: 'solid' },
  { id: 'jelly', label: 'petroleum jelly', kind: 'tub', lo: 25, hi: 40, bp: null, key: 32, room: 'solid' },
];
export const FUEL_ORDER = FUELS.map((f) => f.id);           // shortest chain first
export function fuelById(id) { return FUELS.find((f) => f.id === id) || FUELS[0]; }

/** "12-15" / "3-4" / "1" - a short range tag. */
export function rangeTag(f) { return f.lo === f.hi ? `${f.lo}` : `${f.lo}-${f.hi}`; }

// -- Skeletons ----------------------------------------------------------------

/** A straight single-bond chain of n heavy atoms, centred on (cx, cy) at scale k. */
export function chainMol(n, el = 'C') {
  const m = new Mol(el);
  m.chain(Math.max(1, Math.min(30, n | 0)), { x0: -400, y0: -200, x1: 400, y1: 200 });
  m.sel = -1;
  return m;
}

/** Draw an n-carbon alkane skeleton centred on (cx, cy). o: { t, hideH, hot } */
export function drawChainAt(ctx, c, n, cx, cy, k, o = {}) {
  const m = chainMol(n, o.el || 'C');
  return drawMolAt(ctx, c, m, cx, cy, k, o);
}

/** Width in px of an n-chain drawn at scale k (for laying rows out). */
export function chainWidth(n, k) { return Math.max(0, (n - 1)) * CHAIN_STEP * k; }
/** Horizontal pitch and vertical rise between atoms of a drawn chain. */
export const CHAIN_STEP = BOND_LEN * 0.866;
export const CHAIN_RISE = BOND_LEN / 4;

/**
 * A compact "stick" chain, for the many small skeletons on a ladder or a shelf:
 * carbons as filled discs with a cushion, hydrogens as short ticks. Cheaper and
 * clearer than the ball-and-stick at thumbnail size.
 */
export function drawMiniChain(ctx, c, n, cx, cy, k, col, o = {}) {
  const step = CHAIN_STEP * k;
  const rise = CHAIN_RISE * k;
  const y0 = cy + rise, y1 = cy - rise;
  const x0 = cx - (step * (n - 1)) / 2;
  const yOf = (i) => (i % 2 ? y1 : y0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = o.bond ?? mix(c.label, c.bgDeep, 0.15);
  ctx.lineWidth = Math.max(2, 3 * k);
  ctx.beginPath();
  for (let i = 0; i < n - 1; i++) {
    ctx.moveTo(x0 + i * step, yOf(i));
    ctx.lineTo(x0 + (i + 1) * step, yOf(i + 1));
  }
  ctx.stroke();
  if (!o.hideH) {
    // Hydrogens point away from the two bonds: down from a low atom, up from a
    // high one. Three at each end, two in the middle.
    const dirs = [[-0.62, 0.78], [0.62, 0.78], [0, 0.9]];
    ctx.strokeStyle = alpha(c.label, 0.5);
    ctx.lineWidth = Math.max(1.5, 2 * k);
    for (let i = 0; i < n; i++) {
      const px = x0 + i * step, py = yOf(i);
      const d = i % 2 ? -1 : 1;
      const nh = i === 0 || i === n - 1 ? 3 : 2;
      for (let h = 0; h < nh; h++) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dirs[h][0] * 13 * k * d, py + dirs[h][1] * 13 * k * d);
        ctx.stroke();
      }
    }
  }
  const r = Math.max(2.5, 7 * k);
  for (let i = 0; i < n; i++) {
    const px = x0 + i * step, py = yOf(i);
    ctx.beginPath();
    ctx.arc(px, py + r * 0.22, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
  return { x0, step };
}

/**
 * The five test molecules for the "is it an alkane?" beat. Three conditions
 * decide it: carbon and hydrogen only, every bond single, the carbons in a
 * chain. hexane and neopentane pass all three; hexene has a double bond,
 * cyclohexane is a ring, and silane is the right shape but the wrong element
 * (it has no carbons at all, so it cannot be a chain of them).
 */
export const TESTS = [
  { id: 'hexane', label: 'hexane', yes: [1, 1, 1], says: 'an alkane' },
  { id: 'neopentane', label: 'neopentane', yes: [1, 1, 1], says: 'an alkane' },
  { id: 'hexene', label: 'hexene', yes: [1, 0, 1], says: 'one double bond' },
  { id: 'ring6', label: 'cyclohexane', yes: [1, 1, 0], says: 'a ring, not a chain' },
  { id: 'silane', label: 'silane', yes: [0, 1, 0], says: 'silicon, not carbon' },
];
export const TEST_CONDITIONS = ['carbon and hydrogen only', 'every bond single', 'the carbons in a chain'];

export function testMol(kind) {
  const box = { x0: -300, y0: -200, x1: 300, y1: 200 };
  const m = new Mol(kind === 'silane' ? 'Si' : 'C');
  if (kind === 'neopentane') {
    m.atoms = [{ x: 0, y: 0 }, { x: -BOND_LEN, y: 0 }, { x: BOND_LEN, y: 0 },
      { x: 0, y: -BOND_LEN }, { x: 0, y: BOND_LEN }];
    m.bonds = [1, 2, 3, 4].map((j) => ({ a: 0, b: j, n: 1 }));
  } else if (kind === 'hexene') {
    m.chain(6, box);
    m.setOrder(1, 2);
  } else if (kind === 'ring6') {
    m.chain(6, box);
    m.closeRing(box);
  } else m.chain(6, box);
  m.sel = -1;
  return m;
}

// -- Containers ---------------------------------------------------------------

/** A red liquefied-gas cylinder: body, shoulder, valve, foot ring. Bottom at y. */
export function drawGasCylinder(ctx, c, x, y, s = 1, o = {}) {
  const w = 34 * s, h = 78 * s;
  const body = o.body ?? c.s6;
  ctx.save();
  ellipse(ctx, x, y, w * 0.62, 6 * s);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  rr(ctx, x - w / 2, y - h + 5 * s, w, h, 9 * s);
  ctx.fillStyle = darken(body, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 9 * s);
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x - w / 2 + 4 * s, y - h + 8 * s, 6 * s, h - 22 * s, 3 * s);
  ctx.fillStyle = lighten(body, 0.45);
  ctx.fill();
  rr(ctx, x - w * 0.34, y - h - 6 * s, w * 0.68, 8 * s, 4 * s);
  ctx.fillStyle = darken(c.stroke, 0.1);
  ctx.fill();
  rr(ctx, x - 4 * s, y - h - 18 * s, 8 * s, 14 * s, 3 * s);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - h - 20 * s, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - h - 21 * s, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  if (o.full != null) {
    // How much is left in it, 0..1: a darker band up the inside.
    ctx.save();
    rr(ctx, x - w / 2 + 3 * s, y - h + 6 * s, w - 6 * s, h - 10 * s, 7 * s);
    ctx.clip();
    const top = y - 6 * s - (h - 16 * s) * Math.max(0, Math.min(1, o.full));
    rr(ctx, x - w / 2 + 3 * s, top, w - 6 * s, h, 4 * s);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.35);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  return { top: y - h - 26 * s };
}

/** A squat oil can with a cap and a label band. Bottom at y. */
export function drawCan(ctx, c, x, y, s = 1, o = {}) {
  const w = (o.w ?? 44) * s, h = (o.h ?? 56) * s;
  const col = o.col ?? c.warning;
  rr(ctx, x - w / 2, y - h + 4, w, h, 7 * s);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 7 * s);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 4 * s, y - h + 7 * s, 6 * s, h - 18 * s, 3 * s);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  rr(ctx, x - w * 0.3, y - h - 7 * s, w * 0.6, 9 * s, 4 * s);
  ctx.fillStyle = darken(c.stroke, 0.05);
  ctx.fill();
  rr(ctx, x - w / 2 + 3 * s, y - h * 0.62, w - 6 * s, 14 * s, 4 * s);
  ctx.fillStyle = mix(col, c.bgDeep, 0.35);
  ctx.fill();
  return { top: y - h - 8 * s, w, h };
}

/** A jerry can: body, shoulder, X rib, spout and handle. Bottom at y. */
export function drawJerry(ctx, c, x, y, s = 1, o = {}) {
  const w = 46 * s, h = 58 * s;
  const col = o.col ?? c.s3;
  rr(ctx, x - w / 2, y - h + 4, w, h, 7 * s);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 7 * s);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 5 * s, y - h + 8 * s, 6 * s, h - 20 * s, 3 * s);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, y - 6 * s); ctx.lineTo(x + w * 0.2, y - h + 12 * s);
  ctx.moveTo(x + w * 0.2, y - 6 * s); ctx.lineTo(x - w * 0.2, y - h + 12 * s);
  ctx.stroke();
  // spout and handle
  rr(ctx, x + w / 2 - 9 * s, y - h - 8 * s, 9 * s, 10 * s, 3 * s);
  ctx.fillStyle = darken(col, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - w * 0.16, y - h - 3 * s, 9 * s, Math.PI, 0);
  ctx.strokeStyle = darken(col, 0.15);
  ctx.lineWidth = 4 * s;
  ctx.stroke();
  return { top: y - h - 10 * s, w, h };
}

/** A tar pail with a rim handle. Bottom at y. */
export function drawPail(ctx, c, x, y, s = 1, o = {}) {
  const w = 50 * s, h = 44 * s;
  const col = o.col ?? c.waste;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x + w * 0.36, y);
  ctx.lineTo(x - w * 0.36, y);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h - 4);
  ctx.lineTo(x + w / 2, y - h - 4);
  ctx.lineTo(x + w * 0.36, y);
  ctx.lineTo(x - w * 0.36, y);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2, y - h - 8, w, 9, 4 * s);
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fill();
  ellipse(ctx, x, y - h - 3, w * 0.44, 5 * s);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - h - 12, 11 * s, Math.PI, 0);
  ctx.strokeStyle = darken(col, 0.1);
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  return { top: y - h - 22 * s, w, h };
}

/**
 * A squat tub of petroleum jelly: a pale, cloudy body with the jelly showing
 * through, and a wide screw lid. Bottom at y.
 */
export function drawTub(ctx, c, x, y, s = 1, o = {}) {
  const w = 52 * s, h = 30 * s, lidH = 10 * s;
  const jelly = o.col ?? lighten(c.wood, 0.35);
  ellipse(ctx, x, y + 2 * s, w * 0.54, 4 * s);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 7 * s);
  ctx.fillStyle = darken(jelly, 0.18);
  ctx.fill();
  rr(ctx, x - w / 2 + 3 * s, y - h + 2 * s, w - 6 * s, h - 5 * s, 5 * s);
  ctx.fillStyle = jelly;
  ctx.fill();
  rr(ctx, x - w / 2 + 7 * s, y - h + 5 * s, 6 * s, h - 12 * s, 3 * s);
  ctx.fillStyle = alpha(lighten(jelly, 0.5), 0.7);
  ctx.fill();
  rr(ctx, x - w * 0.54, y - h - lidH + 2 * s, w * 1.08, lidH, 4 * s);
  ctx.fillStyle = c.s1;
  ctx.fill();
  rr(ctx, x - w * 0.54, y - h - lidH + 2 * s, w * 1.08, lidH * 0.4, 4 * s);
  ctx.fillStyle = lighten(c.s1, 0.3);
  ctx.fill();
  return { top: y - h - lidH, w, h: h + lidH };
}

/** A clay diya: shallow bowl, spout, oil, wick, flame. Bottom at y. */
export function drawDiya(ctx, c, x, y, s = 1, o = {}) {
  const w = 46 * s;
  const clay = mix(c.wood, c.s6, 0.35);
  ellipse(ctx, x, y + 3, w * 0.56, 5 * s);
  ctx.fillStyle = darken(c.bgDeep, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - 8 * s);
  ctx.quadraticCurveTo(x, y + 8 * s, x + w / 2, y - 8 * s);
  ctx.closePath();
  ctx.fillStyle = darken(clay, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - 12 * s);
  ctx.quadraticCurveTo(x, y + 4 * s, x + w / 2, y - 12 * s);
  ctx.closePath();
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, x, y - 12 * s, w * 0.44, 5 * s);
  ctx.fillStyle = mix(c.bgDeep, clay, 0.55);
  ctx.fill();
  if (o.oil != null && o.oil > 0.02) {
    ellipse(ctx, x, y - 12 * s, w * 0.34, 4 * s);
    ctx.fillStyle = mix(c.bgDeep, c.s2, 0.55);
    ctx.fill();
  }
  ctx.strokeStyle = darken(c.labelMuted, 0.5);
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 12 * s);
  ctx.lineTo(x, y - 20 * s);
  ctx.stroke();
  if (o.flame > 0.02) drawFlame(ctx, c, x, y - 18 * s, 0.5 * s * o.flame, o.t ?? 0);
  return { top: y - 34 * s * (o.flame || 0) - 20 * s };
}

/** A street lamp on a post. Base at y. */
export function drawStreetLamp(ctx, c, x, y, s = 1, o = {}) {
  const h = 110 * s;
  ctx.strokeStyle = darken(c.stroke, 0.15);
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  ellipse(ctx, x, y, 13 * s, 4 * s);
  ctx.fillStyle = darken(c.stroke, 0.2);
  ctx.fill();
  // lantern
  const bw = 30 * s, bh = 34 * s;
  rr(ctx, x - bw / 2, y - h - bh, bw, bh, 6 * s);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  if (o.lit) {
    rr(ctx, x - bw / 2 + 3 * s, y - h - bh + 3 * s, bw - 6 * s, bh - 6 * s, 4 * s);
    ctx.fillStyle = mix(c.bgDeep, c.warning, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - h - bh / 2, 9 * s, 0, Math.PI * 2);
    ctx.fillStyle = o.t != null ? mix(c.warning, c.label, 0.2 + 0.15 * Math.sin(o.t * 7)) : c.warning;
    ctx.fill();
  }
  rr(ctx, x - bw * 0.62, y - h - bh - 6 * s, bw * 1.24, 8 * s, 4 * s);
  ctx.fillStyle = darken(c.stroke, 0.05);
  ctx.fill();
  return { top: y - h - bh - 10 * s };
}

/** Any shelf fuel, standing on y. Returns { top, w, h } for hit-testing. */
export function drawFuel(ctx, c, f, x, y, s = 1, o = {}) {
  if (f.kind === 'cylinder') return { ...drawGasCylinder(ctx, c, x, y, s, o), w: 34 * s, h: 78 * s };
  if (f.kind === 'can') return { ...drawCan(ctx, c, x, y, s, o), w: 44 * s, h: 56 * s };
  if (f.kind === 'tall') return { ...drawCan(ctx, c, x, y, s, { ...o, w: 32, h: 74, col: o.col ?? c.s8 }), w: 32 * s, h: 74 * s };
  if (f.kind === 'jerry') return { ...drawJerry(ctx, c, x, y, s, o), w: 46 * s, h: 58 * s };
  if (f.kind === 'pail') return { ...drawPail(ctx, c, x, y, s, o), w: 50 * s, h: 44 * s };
  if (f.kind === 'tub') return { ...drawTub(ctx, c, x, y, s, o), w: 52 * s, h: 40 * s };
  if (f.kind === 'candle') {
    const r = drawCandle(ctx, c, x, y, 1, o.flame ?? 0, o.t ?? 0, s);
    return { top: r.top, w: 34 * s, h: 96 * s };
  }
  return { top: y - 40 * s, w: 40 * s, h: 40 * s };
}

// -- Apparatus ----------------------------------------------------------------

/** A beaker: box {x,y,w,h} with its open top at y; fill 0..1 of the inside. */
export function drawBeaker(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const wall = 4;
  ctx.save();
  // liquid
  const inner = { x: x + wall + 3, w: w - 2 * wall - 6, top: y + h - 6 };
  if (o.fill > 0.01) {
    const fh = (h - 2 * wall - 8) * Math.max(0, Math.min(1, o.fill));
    rr(ctx, inner.x, inner.top - fh, inner.w, fh, 8);
    ctx.fillStyle = o.col ?? mix(c.bgDeep, c.water, 0.45);
    ctx.fill();
    ellipse(ctx, inner.x + inner.w / 2, inner.top - fh, inner.w / 2, 5);
    ctx.fillStyle = o.col ?? mix(c.bgDeep, c.water, 0.45);
    ctx.fill();
    ellipse(ctx, inner.x + inner.w / 2, inner.top - fh - 1, inner.w / 2 - 6, 3.5);
    ctx.fillStyle = lighten(o.col ?? mix(c.bgDeep, c.water, 0.45), 0.35);
    ctx.fill();
  }
  // glass
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 4);
  ctx.lineTo(x + 3, y + h - 8);
  ctx.quadraticCurveTo(x + 3, y + h, x + 12, y + h);
  ctx.lineTo(x + w - 12, y + h);
  ctx.quadraticCurveTo(x + w - 3, y + h, x + w - 3, y + h - 8);
  ctx.lineTo(x + w - 3, y + 4);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  rr(ctx, x, y, w, 8, 4);
  ctx.fillStyle = alpha(c.glass, 0.55);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 3);
  ctx.lineTo(x + 14, y - 6);
  ctx.stroke();
  ctx.restore();
  return { liquidTop: inner.top - (o.fill > 0.01 ? (h - 16) * Math.min(1, o.fill) : 0) };
}

/**
 * A temperature axis from lo to hi degrees C along x0..x1 at height y.
 * marks: [{ v, label, col }]. o: { marker, tag, big }.
 */
export function drawTempAxis(ctx, c, x0, x1, y, lo, hi, marks = [], o = {}) {
  const at = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - 10, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1 - 12, y - 6);
  ctx.lineTo(x1, y);
  ctx.lineTo(x1 - 12, y + 6);
  ctx.closePath();
  ctx.fillStyle = alpha(c.stroke, 0.9);
  ctx.fill();
  for (const m of marks) {
    const x = at(m.v);
    ctx.strokeStyle = m.col ?? c.labelMuted;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y + 9);
    ctx.stroke();
    if (m.label) {
      ctx.fillStyle = m.col ?? c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(m.label, x, y + 12);
    }
  }
  if (o.marker != null) {
    const x = at(o.marker);
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x, y + 4);
    ctx.strokeStyle = o.markerCol ?? c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x - 8, y - 16);
    ctx.lineTo(x + 8, y - 16);
    ctx.closePath();
    ctx.fillStyle = o.markerCol ?? c.accent;
    ctx.fill();
  }
  ctx.restore();
  return at;
}

/** A big rounded reading plate: a label chip's worth of number, on a card. */
export function drawReadout(ctx, c, x, y, w, h, value, unit, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.bg ?? c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = o.ink ?? c.label;
  ctx.font = font(c, 800, o.size ?? 30, true);
  const vy = y + h - (unit ? 34 : 14);
  ctx.fillText(value, x + w / 2, vy);
  if (unit) {
    ctx.font = font(c, 800, 15);
    ctx.fillStyle = o.unitCol ?? c.labelMuted;
    ctx.fillText(unit, x + w / 2, y + h - 8);
  }
  return h;
}

/** A dashed empty slot box, for the sort board. */
export function drawSlot(ctx, c, x, y, w, h, o = {}) {
  rr(ctx, x, y + 3, w, h, 10);
  ctx.fillStyle = alpha(c.bgDeep, o.locked ? 0.35 : 0.2);
  ctx.fill();
  ctx.save();
  ctx.setLineDash(o.locked ? [3, 7] : [7, 6]);
  ctx.strokeStyle = o.locked ? alpha(c.stroke, 0.5) : o.col ?? c.accent;
  ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.restore();
}

/** A tick or a cross in a filled roundel, for a graded answer. */
export function drawMark(ctx, c, x, y, good, r = 13) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(good ? c.good : c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = good ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (good) {
    ctx.moveTo(x - r * 0.4, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.44, y - r * 0.32);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
}

/** A jitter field for a gas of dots inside a box; each dot has a life. */
export class Motes {
  constructor(seed = 7, n = 26) {
    this.rnd = mulberry32(seed);
    this.n = n;
    this.p = Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0, r: 3 }));
    this.scatter = (box) => {
      this.p.forEach((q) => {
        q.x = box.x + 8 + this.rnd() * (box.w - 16);
        q.y = box.y + 8 + this.rnd() * (box.h - 16);
        q.vx = (this.rnd() - 0.5) * 40;
        q.vy = (this.rnd() - 0.5) * 40;
        q.r = 2.5 + this.rnd() * 3.5;
      });
    };
  }
  /** d seconds, box, energy 0..1. Motes drift out of the top when energy is high. */
  step(d, box, energy = 0) {
    for (const q of this.p) {
      q.vx += (this.rnd() - 0.5) * 60 * d;
      q.vy += (this.rnd() - 0.5) * 60 * d - energy * 90 * d;
      q.vx *= 0.97; q.vy *= 0.97;
      q.x += q.vx * d; q.y += q.vy * d;
      if (q.y < box.y + 4) { q.y = box.y + 4; q.vy = Math.abs(q.vy) * 0.6; }
      if (q.y > box.y + box.h - 4) { q.y = box.y + box.h - 4; q.vy = -Math.abs(q.vy) * 0.6; }
      if (q.x < box.x + 4) { q.x = box.x + 4; q.vx = Math.abs(q.vx) * 0.6; }
      if (q.x > box.x + box.w - 4) { q.x = box.x + box.w - 4; q.vx = -Math.abs(q.vx) * 0.6; }
    }
  }
  draw(ctx, c, r = 4, col) {
    ctx.fillStyle = col ?? alpha(c.glass, 0.8);
    for (const q of this.p) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, r ? r * (q.r / 4) : q.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
