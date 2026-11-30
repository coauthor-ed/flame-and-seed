/**
 * RiceByWeightKit - Book III.2's bench: counting by weighing. The three grains
 * of the corner shop and their sacks, the real kitchen balance and its
 * imaginary atom twin, the beam balance that shows what a relative atomic mass
 * means, the mass bars, and the weigh-ten / weigh-the-bag / divide model that
 * all three L03-02-01 scenes drive. Not a scene: no class here extends a
 * simulation base.
 *
 * Numbers are the scene's own, and are logged: a rice grain 0.025 g, a dal
 * 0.050 g, a chickpea 0.100 g, each with a few per cent of spread, because
 * grains of a kind only weigh about the same. Atoms get no spread at all.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, pill, sparkle, drawCard,
} from '../shared/StoryKit.js';
import { drawBalance, grams, drawJar, jarBox } from '../shared/LabKit.js';
import { atomCol } from '../shared/TugKit.js';

export { drawBalance, grams, drawJar, jarBox };

// -- Where everything stands on the bench (all three scenes share it) ----------

export const LAY = {
  counter: 452,          // the plank the sacks and the balance stand on
  sackX: [124, 222, 320], // the three grain sacks
  sackW: 84, sackH: 100,
  scaleX: 500, scaleY: 374,   // drawBalance / drawAtomScale: platform top
  card: { x: 316, y: 104, w: 344, h: 168 },
  chipY: 32, chip2Y: 64, hintY: 100,
  footY: 506,
  kabir: { x: 42, y: 456, s: 0.46 },  // his chin tucks into the counter plank
};

/** Where the contents of the shop's three sacks sit, left to right. */
export const SACKS = [
  { x: LAY.sackX[0], key: 'rice' },
  { x: LAY.sackX[1], key: 'dal' },
  { x: LAY.sackX[2], key: 'chickpeas' },
];

// -- Grains of the shop --------------------------------------------------------

export const GRAINS = {
  rice: { id: 'rice', name: 'rice', base: 0.030, spread: 0.09, bag: 600.0, count: 20000, col: 's2', shape: 'long' },
  dal: { id: 'dal', name: 'dal', base: 0.050, spread: 0.07, bag: 250.0, count: 5000, col: 's8', shape: 'lens' },
  chickpeas: { id: 'chickpeas', name: 'chickpeas', base: 0.100, spread: 0.05, bag: 400.0, count: 4000, col: 's3', shape: 'round' },
};
export const GRAIN_IDS = ['rice', 'dal', 'chickpeas'];

/** Kabir's mixed bag: four sizes in one sack. Weights are exact, so the mean is exact. */
export const MIX_KINDS = [
  { key: 'rice', share: 0.60, base: 0.030, shape: 'long', col: 's2' },
  { key: 'dal', share: 0.25, base: 0.050, shape: 'lens', col: 's8' },
  { key: 'chick', share: 0.10, base: 0.120, shape: 'round', col: 's3' },
  { key: 'crumb', share: 0.05, base: 0.008, shape: 'crumb', col: 's6' },
];
export const MIX_MEAN = 0.0429;    // 0.60*0.030 + 0.25*0.050 + 0.10*0.120 + 0.05*0.008
export const MIX_BAG = 214.5;      // grams, the same sack in both worlds
export const MIX_COUNT = 5000;     // 214.5 / 0.0429
export const ONE_KIND_COUNT = 7150;    // 214.5 / 0.030, the same sack of one kind

// -- Elements, at the values the slide gives -----------------------------------

export const ELEMENTS = [
  { sym: 'H', name: 'hydrogen', m: 1 },
  { sym: 'C', name: 'carbon', m: 12 },
  { sym: 'O', name: 'oxygen', m: 16 },
  { sym: 'Na', name: 'sodium', m: 23 },
  { sym: 'Cl', name: 'chlorine', m: 35.5 },
  { sym: 'Fe', name: 'iron', m: 56 },
];
export const ELEMENT_IDS = ELEMENTS.map((e) => e.sym);
export const ATOM_TEN = 10;    // the ten on the small pan
export const ATOM_BAG = 30;    // the bag always holds this many, whatever they weigh

export function elOf(sym) { return ELEMENTS.find((e) => e.sym === sym) ?? ELEMENTS[0]; }

/** Atom body colour. Hydrogen uses the glass tint: TugKit's own H is a very light
 *  wash that disappears on a light-theme card. */
export function elColor(c, sym) {
  return sym === 'H' ? c.glass : atomCol(c, sym);
}

/** The virtual sack on the atom scale: thirty atoms, so the reading is 30 x the mass. */
export function atomBag(sym) {
  const e = elOf(sym);
  return { sym, name: e.name, m: e.m, tenU: ATOM_TEN * e.m, bagU: ATOM_BAG * e.m, atoms: ATOM_BAG };
}

// -- Numbers as the scene prints them -------------------------------------------

/** 20000 -> "20,000" (grouped by hand: no locale data needed in the harness). */
export function fmt(n) {
  const s = String(Math.round(n));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

/** How many decimals a printed mass gets, so the card's arithmetic is exactly the
 *  arithmetic on show: a sack or a ten to one decimal (600.0 g, 0.3 g), a single
 *  grain to two (0.03 g). */
export function massDp(v) { return v >= 0.1 ? 1 : 2; }

export function mass(v) {
  return `${v.toFixed(massDp(v))} g`;
}

/** Relative atomic mass: "36.0 u". The u is the yardstick unit, not a gram. */
export function u(v) {
  return `${v.toFixed(1)} u`;
}

export function pct(a, b) {
  if (!b) return 0;
  return ((a - b) / b) * 100;
}

// -- The population of a sack --------------------------------------------------

/** A fixed pseudo-random number in [0,1) from an index and a salt, so the same
 *  grain is the same weight every time the scene runs. */
export function hash01(k, salt) {
  let h = (Math.imul(k | 0, 374761393) + Math.imul(salt | 0, 668265263)) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The weight of grain number k of a sack: base, spread evenly either side. */
export function grainMass(g, k, salt = 1) {
  const u01 = hash01(k, salt);
  return g.base * (1 - g.spread + 2 * g.spread * u01);
}

export function meanOf(a) { return a.reduce((s, v) => s + v, 0) / (a.length || 1); }

/** Round to a number of decimals, for a reading the scene prints. */
export function roundTo(v, dp) { const k = 10 ** dp; return Math.round(v * k) / k; }

/** Ten grains lifted out of the sack, and the one-grain weight they imply. */
export function tenOf(g, salt = 1) {
  const out = [];
  for (let i = 0; i < 10; i++) {
    out.push(grainMass(g, 1 + Math.floor(hash01(i * 7 + 3, salt) * (g.count - 2)), salt));
  }
  return out;
}

/** The shopkeeper's answer: the bag divided by the weight of one. */
export function countFrom(bag, one) {
  return Math.round(bag / one);
}

/** A spoonful, weighed and counted grain by grain, for the "check it" beat. */
export function spoonCount(g, salt, spoonG) {
  let m = 0, n = 0;
  while (m < spoonG && n < 6000) { m += grainMass(g, 101 + n, salt); n++; }
  return n;
}

/** One grain of Kabir's mixed bag, by index: which kind, and how heavy. */
export function mixGrain(k, salt) {
  const u01 = hash01(k * 3 + 11, salt);
  let acc = 0;
  for (const kind of MIX_KINDS) {
    acc += kind.share;
    if (u01 < acc) return kind;
  }
  return MIX_KINDS[0];
}

/** Ten grains of whichever world the dial has chosen. */
export function mixTen(salt) {
  return Array.from({ length: 10 }, (_, i) => mixGrain(1 + Math.floor(hash01(i * 11 + 5, salt) * 4000), salt).base);
}

// -- Drawing: grains, sacks, dishes, jars ---------------------------------------

/**
 * One grain. shape: long (rice), lens (dal), round (chickpea), crumb.
 * Drawn with arcs and ellipses only, so it never becomes a text container.
 */
export function drawGrain(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s2;
  const shape = o.shape ?? 'long';
  const rot = o.rot ?? 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (shape === 'crumb') {
    ctx.beginPath();
    ctx.arc(0, 1.5, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.12);
    ctx.fill();
    ctx.restore();
    return;
  }
  const rx = shape === 'long' ? r * 1.7 : shape === 'lens' ? r * 1.4 : r;
  const ry = shape === 'long' ? r * 0.62 : shape === 'lens' ? r * 0.85 : r;
  ellipse(ctx, 0, 2.5, rx, ry, 0);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ellipse(ctx, 0, 0, rx, ry, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -rx * 0.3, -ry * 0.34, rx * 0.34, ry * 0.3, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (shape === 'round') {                        // a chickpea's crease
    ctx.beginPath();
    ctx.moveTo(-rx * 0.6, ry * 0.1);
    ctx.quadraticCurveTo(0, -ry * 0.5, rx * 0.6, ry * 0.1);
    ctx.strokeStyle = darken(col, 0.28);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A heap of grains in a shallow woven tray, deterministic from its seed. */
export function drawHeap(ctx, c, x, baseY, w, h, o = {}) {
  const col = o.col ?? c.s2;
  const shape = o.shape ?? 'long';
  const n = o.n ?? 22;
  const rim = mix(c.wood, c.bgSurface, 0.3);
  for (let i = 0; i < n; i++) {
    const a = hash01(i, o.seed ?? 3);
    const b = hash01(i + 40, o.seed ?? 3);
    const rr0 = w * (0.12 + 0.76 * a);
    drawGrain(ctx, c, x - w / 2 + rr0, baseY - h * (0.15 + 0.8 * b), 6.5, {
      col, shape, rot: (b - 0.5) * 1.6,
    });
  }
  ctx.beginPath();                                 // the tray
  ctx.moveTo(x - w / 2, baseY - 16);
  ctx.lineTo(x - w / 2 + 10, baseY);
  ctx.lineTo(x + w / 2 - 10, baseY);
  ctx.lineTo(x + w / 2, baseY - 16);
  ctx.closePath();
  ctx.fillStyle = darken(rim, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, baseY - 20);
  ctx.lineTo(x - w / 2 + 6, baseY - 4);
  ctx.lineTo(x + w / 2 - 6, baseY - 4);
  ctx.lineTo(x + w / 2 + 4, baseY - 20);
  ctx.closePath();
  ctx.fillStyle = rim;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, baseY - 20);
  ctx.lineTo(x + w / 2 + 4, baseY - 20);
  ctx.strokeStyle = lighten(rim, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A one-rupee coin, flat on its face or standing on its edge. */
export function drawCoin(ctx, c, x, y, o = {}) {
  const gold = c.s2;
  const r = o.r ?? 17;
  if (o.flat) {
    ellipse(ctx, x, y + 3, r, r * 0.34);
    ctx.fillStyle = darken(gold, 0.3);
    ctx.fill();
    ellipse(ctx, x, y, r, r * 0.34);
    ctx.fillStyle = gold;
    ctx.fill();
    ellipse(ctx, x, y - 1, r * 0.72, r * 0.2);
    ctx.fillStyle = lighten(gold, 0.35);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(gold, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = lighten(gold, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = lighten(gold, 0.55);
  ctx.fill();
}

/** A short stack of coins, the shopkeeper's own. */
export function drawCoinStack(ctx, c, x, baseY, n, o = {}) {
  const r = o.r ?? 17;
  for (let i = n - 1; i >= 0; i--) drawCoin(ctx, c, x, baseY - i * 8, { r, flat: true });
}

/** A cloth sack: body, rolled rim, tie string, and a lighter patch to read it as cloth. */
export function drawSack(ctx, c, x, baseY, w, h, o = {}) {
  const cloth = o.col ?? mix(c.wood, c.bgSurface, 0.42);
  const hw = w / 2;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - hw, baseY);
    ctx.quadraticCurveTo(x - hw * 0.95, baseY - h * 0.55, x - hw * 0.6, baseY - h * 0.9);
    ctx.quadraticCurveTo(x - hw * 0.4, baseY - h, x, baseY - h);
    ctx.quadraticCurveTo(x + hw * 0.4, baseY - h, x + hw * 0.6, baseY - h * 0.9);
    ctx.quadraticCurveTo(x + hw * 0.95, baseY - h * 0.55, x + hw, baseY);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  body();
  ctx.fillStyle = darken(cloth, 0.35);
  ctx.fill();
  ctx.restore();
  body();
  ctx.fillStyle = cloth;
  ctx.fill();
  // cloth fold, a lighter arc down the left
  ctx.beginPath();
  ctx.moveTo(x - hw * 0.55, baseY - h * 0.82);
  ctx.quadraticCurveTo(x - hw * 0.78, baseY - h * 0.4, x - hw * 0.7, baseY - 8);
  ctx.strokeStyle = lighten(cloth, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // rolled rim
  ctx.beginPath();
  ctx.moveTo(x - hw * 0.66, baseY - h);
  ctx.lineTo(x + hw * 0.66, baseY - h);
  ctx.strokeStyle = lighten(cloth, 0.42);
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  // tie string
  ctx.beginPath();
  ctx.moveTo(x - hw * 0.62, baseY - h * 0.88);
  ctx.lineTo(x + hw * 0.62, baseY - h * 0.88);
  ctx.strokeStyle = darken(cloth, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (o.contents) o.contents(ctx, x, baseY - h * 0.82);
}

/** The shallow dish the ten sit in, on the pan. */
export function drawDish(ctx, c, x, y, w) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.beginPath();
  ctx.ellipse(x, y + 5, w / 2 + 4, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2 + 4, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 2, w / 2 - 2, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
}

/** A shallow steel tray, for the row of element samples on the counter. */
export function drawTray(ctx, c, x, baseY, w, h) {
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  ctx.beginPath();
  ctx.ellipse(x, baseY - h + 4, w / 2 - 5, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, baseY - h);
  ctx.lineTo(x - w / 2 + 9, baseY);
  ctx.lineTo(x + w / 2 - 9, baseY);
  ctx.lineTo(x + w / 2, baseY - h);
  ctx.closePath();
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, baseY - h);
  ctx.lineTo(x - w / 2 + 5, baseY - 4);
  ctx.lineTo(x + w / 2 - 5, baseY - 4);
  ctx.lineTo(x + w / 2 + 4, baseY - h);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4, baseY - h);
  ctx.lineTo(x + w / 2 + 4, baseY - h);
  ctx.strokeStyle = lighten(steel, 0.35);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/**
 * The atom balance: the same steel body as the kitchen balance, but inside a
 * dashed ghost rim, because nobody has ever put one atom on a pan. o: { s, pop }.
 */
export function drawAtomScale(ctx, c, x, y, reading, o = {}) {
  const s = o.s ?? 1;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  const bw = 230 * s, bh = 64 * s;
  ctx.save();
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.accent, 0.8);
  rr(ctx, x - bw / 2 - 7, y + 14 * s - 7, bw + 14, bh + 14, 13);
  ctx.stroke();
  ctx.restore();
  rr(ctx, x - bw / 2, y + 14 * s + 5, bw, bh, 11);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, x - bw / 2, y + 14 * s, bw, bh, 11);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x - bw / 2 + 10, y + 14 * s + 4, bw - 20, 5, 3);
  ctx.fillStyle = lighten(steel, 0.35);
  ctx.fill();
  rr(ctx, x - 104 * s, y, 208 * s, 14 * s, 7);
  ctx.fillStyle = darken(steel, 0.15);
  ctx.fill();
  rr(ctx, x - 104 * s, y, 208 * s, 5 * s, 3);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
  const dw = 132 * s, dh = 38 * s, dx = x - dw / 2 - 10 * s, dy = y + 26 * s;
  rr(ctx, dx, dy, dw, dh, 8);
  ctx.fillStyle = mix(c.bgDeep, c.accent, 0.16);
  ctx.fill();
  const pop = o.pop ?? 0;
  ctx.fillStyle = c.accent;
  ctx.font = font(c, 700, Math.round(25 * s * (1 + pop * 0.15)), true);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(u(reading), dx + dw - 12 * s, dy + dh / 2 + 1);
  ctx.beginPath();
  ctx.arc(x + 88 * s, y + 45 * s, 8 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.25);
  ctx.fill();
  return { x: dx, y: dy, w: dw, h: dh };
}

/**
 * A beam balance on a fulcrum, for "how many hydrogens balance one of these".
 * o: { tilt, left(ctx,c,x,y), right(ctx,c,x,y) } draw the contents of each pan.
 */
export function drawBeamScale(ctx, c, x, y, o = {}) {
  const a = o.tilt ?? 0;
  const arm = 118, drop = 44;
  const steel = mix(c.labelMuted, c.bgSurface, 0.2);
  const lx = x - Math.cos(a) * arm, ly = y + Math.sin(a) * arm;
  const rx = x + Math.cos(a) * arm, ry = y - Math.sin(a) * arm;
  const pan = (px, py, draw) => {
    ctx.beginPath();
    ctx.moveTo(px - 46, py - 8);
    ctx.quadraticCurveTo(px, py + 26, px + 46, py - 8);
    ctx.closePath();
    ctx.fillStyle = darken(steel, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - 46, py - 11);
    ctx.quadraticCurveTo(px, py + 23, px + 46, py - 11);
    ctx.closePath();
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px - 46, py - 11);
    ctx.quadraticCurveTo(px, py + 8, px + 46, py - 11);
    ctx.strokeStyle = lighten(steel, 0.35);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (draw) draw(ctx, c, px, py - 16);
    return { x: px, y: py - 16 };
  };
  for (const [bx, by] of [[lx, ly], [rx, ry]]) {
    for (const dx of [-38, 0, 38]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dx * 0.5, by + drop);
      ctx.strokeStyle = alpha(c.labelMuted, 0.75);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(x, y + drop + 10);
  ctx.lineTo(x - 34, y + drop + 46);
  ctx.lineTo(x + 34, y + drop + 46);
  ctx.closePath();
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - arm - 10, y + Math.sin(a) * (arm + 10));
  ctx.lineTo(x + arm + 10, y - Math.sin(a) * (arm + 10));
  ctx.strokeStyle = darken(steel, 0.2);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
  const pl = pan(lx, ly + drop, o.left);
  const pr = pan(rx, ry + drop, o.right);
  return { left: pl, right: pr };
}

/** An atom as a small character: cushion, body, highlight, eyes, mouth. No badge,
 *  so a dish of ten of them still reads. */
export function drawAtomDot(ctx, c, sym, x, y, r, t, o = {}) {
  const col = o.col ?? elColor(c, sym);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.face !== false) {
    const ink = darken(col, 0.8);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * r * 0.32, y - r * 0.04, Math.max(1.4, r * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(x, y + r * 0.28, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.mood === 'sad') ctx.arc(x, y + r * 0.46, r * 0.22, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(x - r * 0.16, y + r * 0.34); ctx.lineTo(x + r * 0.16, y + r * 0.34); }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A packed grid of count-dots, for "how many hydrogens balance one of these".
 *  colOf is a colour, or a function of the dot's index. */
export function drawDotGrid(ctx, c, n, cx, cy, colOf, o = {}) {
  const per = o.per ?? 8;
  const step = o.step ?? 11;
  const r0 = o.r ?? 4.6;
  const rows = Math.ceil(n / per);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / per), q = i % per;
    const inRow = Math.min(per, n - r * per);
    const x = cx + (q - (inRow - 1) / 2) * step;
    const y = cy + (r - (rows - 1) / 2) * step;
    const col = typeof colOf === 'function' ? colOf(i) : colOf;
    ctx.beginPath();
    ctx.arc(x, y + 1.5, r0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r0 * 0.3, y - r0 * 0.35, r0 * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  return rows * step;
}

/** A mass bar split into parts: [{ frac, col }], with a label under each part. */
export function drawMassBar(ctx, c, x, y, w, h, parts, o = {}) {
  let cx = x;
  parts.forEach((p, i) => {
    const pw = w * p.frac;
    rr(ctx, cx, y + 4, pw, h, 6);
    ctx.fillStyle = darken(p.col, 0.3);
    ctx.fill();
    rr(ctx, cx, y, pw, h, 6);
    ctx.fillStyle = p.col;
    ctx.fill();
    if (o.labels) {
      const q = o.labels[i];
      if (q) pill(ctx, c, q, cx + pw / 2, y + h + 20, { bg: o.labelBg ?? c.bgSurface, ink: c.label, size: 14 });
    }
    cx += pw;
  });
  if (o.frame) {
    rr(ctx, x, y, w, h, 6);
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return cx;
}

/**
 * The record card: three labelled rows, a rule, the division, and the answer in
 * big numbers. o: { rows: [[label, value, filled]], line, big, note, pop, ink }
 * A row whose value has not landed yet reads "--".
 */
export function drawRecordCard(ctx, c, box, o) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const x0 = box.x + 14, x1 = box.x + box.w - 14;
  o.rows.forEach((row, i) => {
    const ry = box.y + 28 + i * 26;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.fillText(row[0], x0, ry);
    ctx.fillStyle = row[2] ? c.label : mix(c.bgSurface, c.labelMuted, 0.82);
    ctx.font = font(c, 800, 16, true);
    ctx.textAlign = 'right';
    ctx.fillText(row[2] ? row[1] : '--', x1, ry);
  });
  ctx.beginPath();
  ctx.moveTo(x0, box.y + 96);
  ctx.lineTo(x1, box.y + 96);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 15);
  ctx.textAlign = 'left';
  ctx.fillText(o.line, x0, box.y + 118);
  if (!o.big) return;
  ctx.fillStyle = o.ink ?? c.accent;
  ctx.font = font(c, 800, Math.round(32 * (o.pop ?? 1)), true);
  ctx.textAlign = 'right';
  ctx.fillText(o.big, x1, box.y + 120);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 15);
  ctx.textAlign = 'left';
  ctx.fillText(o.note, x0, box.y + 146);
}

/** A tick or a cross, in a verdict colour, on a plate so it reads in both themes. */
export function tickMark(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y);
  ctx.lineTo(x - r * 0.12, y + r * 0.5);
  ctx.lineTo(x + r * 0.6, y - r * 0.5);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function crossMark(ctx, c, x, y, r, col) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.28);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y - r * 0.45);
  ctx.lineTo(x + r * 0.45, y + r * 0.45);
  ctx.moveTo(x + r * 0.45, y - r * 0.45);
  ctx.lineTo(x - r * 0.45, y + r * 0.45);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A small sparkle burst for a result that has landed (confetti is the scene's). */
export function glint(ctx, x, y, r, col) { sparkle(ctx, x, y, r, col); }

// -- The model: weigh ten, weigh the bag, divide --------------------------------

export const PHASES = ['ten', 'bag', 'divide'];
export const PHASE_S = [1.25, 1.15, 0.95];
export const SPOON_G = 5.0;
export const TOL = 5;              // per cent: when the check agrees with the estimate

/**
 * WeighApp drives one weigh-and-divide run for the sample on the bench, in
 * either world: grains in grams, or atoms in the yardstick unit u. Numbers are
 * written at the end of each phase, never during it.
 */
export class WeighApp {
  constructor() { this.reset(); }

  reset() {
    this.kind = 'grain';
    this.sample = 'rice';
    this.el = 'H';
    this.phase = -1;
    this.t = 0;
    this.busy = false;
    this.ten = null;      // the ten weights
    this.tenU = 0;        // what the ten weigh, in g or in u
    this.oneU = 0;        // one of them
    this.bagU = 0;        // what the whole bag weighs
    this.count = 0;       // the shopkeeper's answer
    this.checked = null;  // { spoon, scaled } from the counted spoonful
    this.picks = 0;
    this.done = {};       // key -> true, for the tally down the side
  }

  get key() { return this.kind === 'grain' ? this.sample : this.el; }
  get unit() { return this.kind === 'grain' ? 'g' : 'u'; }
  /** How many of the ten have landed on the pan, for drawing. */
  get landed() {
    if (this.phase < 0) return this.tenU > 0 ? 10 : 0;
    return Math.min(10, Math.floor((this.t / PHASE_S[0]) * 10) + 1);
  }
  /** 0..1 through each phase, for the lifting and landing on the pan. */
  get tenK() { return this.phase < 0 ? 1 : Math.min(1, this.t / PHASE_S[0]); }
  get bagK() {
    if (this.bagU > 0 && this.phase < 0) return 1;      // the sack is still on the pan when the run ends
    if (this.phase < 1) return 0;
    if (this.phase > 1) return 1;
    return Math.min(1, this.t / PHASE_S[1]);
  }
  get divideK() { return this.phase < 2 ? 0 : Math.min(1, this.t / PHASE_S[2]); }

  start() {
    if (this.busy) return false;
    this.phase = 0;
    this.t = 0;
    this.busy = true;
    this.picks += 1;
    return true;
  }

  /** Lay the whole run down at once, for a beat that has to be complete on arrival. */
  weighNow() {
    this.phase = -1;
    this.t = 0;
    this.busy = false;
    this._ten();
    this._bag();
    this._divide();
    this.done[this.key] = true;
  }

  /** Abandon a run in progress: a beat change must not leave the next one running. */
  stop() {
    this.phase = -1;
    this.t = 0;
    this.busy = false;
  }

  /** Returns the name of the phase that just ended, or null. */
  advance(d) {
    if (!this.busy) return null;
    this.t += d;
    if (this.t < PHASE_S[this.phase]) return null;
    const done = this.phase;
    this.t = 0;
    this.phase += 1;
    if (this.phase >= 3) {
      this.phase = -1;
      this.busy = false;
      this.done[this.key] = true;
    }
    if (done === 0) this._ten();
    if (done === 1) this._bag();
    if (done === 2) this._divide();
    return PHASES[done];
  }

  _ten() {
    if (this.kind === 'atom') {
      const a = atomBag(this.el);
      this.ten = Array.from({ length: ATOM_TEN }, () => a.m);
      this.tenU = a.tenU;
      this.oneU = a.m;
    } else {
      // The one-grain weight comes from the ten as the balance PRINTS it, so the
      // card's division is exactly the division on show. At this precision the
      // shopkeeper's answer is the sack's real count; the check on the spoonful
      // is where the few per cent of a real grain shows up.
      this.ten = tenOf(GRAINS[this.sample], 1);
      const sum = this.ten.reduce((s, v) => s + v, 0);
      this.tenU = roundTo(sum, 1);
      this.oneU = roundTo(this.tenU / 10, massDp(this.tenU / 10));
    }
  }

  _bag() {
    this.bagU = this.kind === 'atom' ? atomBag(this.el).bagU : GRAINS[this.sample].bag;
  }

  _divide() {
    this.count = this.kind === 'atom' ? ATOM_BAG : countFrom(this.bagU, this.oneU);
  }

  /** Count a spoonful of the sample and scale it up: the check on the estimate. */
  check() {
    if (this.kind !== 'grain' || !this.count || this.busy) return false;
    const g = GRAINS[this.sample];
    const spoon = spoonCount(g, 2, SPOON_G);
    this.checked = { spoon, scaled: Math.round((spoon * g.bag) / SPOON_G) };
    return true;
  }

  /** Per cent the counted spoonful is from the shopkeeper's answer. */
  checkOff() {
    if (!this.checked) return 0;
    return pct(this.checked.scaled, this.count);
  }

  resetNumbers() { this.ten = null; this.tenU = 0; this.oneU = 0; this.bagU = 0; this.count = 0; this.checked = null; }

  /**
   * Forget which samples have been weighed and how many presses there have
   * been. A beat owns its own tally: without this, a lesson resumed straight
   * onto a later beat arrives with a tally full of weighings nobody did here,
   * and a lesson that walked there arrives with a different one.
   */
  clearTally() { this.picks = 0; this.done = {}; }
}

// -- The model: Kabir's mixed bag -----------------------------------------------

/**
 * MixedApp is the what-if. The sack holds 214.5 g in both worlds; the dial only
 * decides whether everything in it is one kind of grain or four. Ten grains are
 * lifted out each time the learner presses the button, and the answer changes.
 */
export class MixedApp {
  constructor() {
    this.mode = 'off';
    // Salts 5, 8, 11 are the first three tens of the mixed bag: 3,360 / 5,820 /
    // 3,733 against a true 5,000. The spread is the real 10-sample noise of the
    // mixture, about 30 per cent, not a chosen number.
    this.salt = 33;
    this.picks = [];
    this.truth = 0;
    this.picked = false;
  }

  reset() { this.salt = 33; this.picks = []; this.truth = 0; this.picked = false; }

  /** Lift a fresh ten and record what the shopkeeper would write. */
  pick() {
    const ten = this.mode === 'on' ? mixTen(this.salt) : tenOf(GRAINS.rice, this.salt);
    this.salt += 3;
    const one = meanOf(ten);
    const est = countFrom(MIX_BAG, one);
    this.truth = this.mode === 'on' ? MIX_COUNT : ONE_KIND_COUNT;
    this.picks.push({ ten: ten.map((v) => Math.round(v * 10000) / 10000), one, est });
    if (this.picks.length > 3) this.picks.shift();
    this.picked = true;
    return est;
  }

  get latest() { return this.picks[this.picks.length - 1] ?? null; }
  /** How far the last answer is from the sack's real count, as a factor. */
  get factor() {
    const l = this.latest;
    return l ? l.est / this.truth : 1;
  }
  /** How much the answers disagree: the spread of the last few picks. */
  get spread() {
    if (this.picks.length < 2) return 0;
    const v = this.picks.map((p) => p.est);
    return Math.max(...v) - Math.min(...v);
  }
  /** The atom sack, which the dial cannot touch: always exact. */
  get atomPick() { return atomBag('C'); }
}
