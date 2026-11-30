/**
 * SolubilityKit - lesson III.5, "Full up": one 250 mL beaker, a cut-away of the
 * Crowd from II.4 inside it, the four solutes the lesson uses, and the real
 * number of grams each one will dissolve in water at a given temperature.
 *
 * Not a scene: no class here extends StoryScene. Shared by SolubilityDialScene
 * (observe), SolubilityDialScene-labelled (explain) and
 * SolubilityDialScene-gas-like-solid (what-if, through FizzyKit.js).
 *
 * The numbers are real published solubilities, so the lesson's own figures fall
 * out of the model instead of being asserted: sucrose 188 g per 100 g of water
 * at 5 C and 211 at 25 C (the slide's "about 190" cold, "about 210" at room),
 * sodium chloride 36 g and almost flat with temperature (the slide's "about 36 g,
 * barely changes"). Gases are quoted over
 * 1 atm of the pure gas, which is why oxygen reads in mg per litre and carbon
 * dioxide in g per litre. Every scene says that basis on screen.
 *
 * Units: grams and degrees C throughout. A gas has its total fixed at what
 * water holds at 5 C, so warming it moves the difference into the air above the
 * water and cooling brings it back; that is the only bookkeeping in the model.
 */
import {
  rr, stadium, ellipse, pill, font, alpha, mix, darken, lighten, mulberry32,
} from '../shared/StoryKit.js';

// -- The four solutes -------------------------------------------------------

export const SOLUTES = {
  sugar: {
    key: 'sugar', name: 'sugar', solid: true, col: 's2', unit: 'g',
    per: 'g per 100 g water', dot: 20, shape: 'grain',
  },
  salt: {
    key: 'salt', name: 'salt', solid: true, col: 's4', unit: 'g',
    per: 'g per 100 g water', dot: 2, shape: 'cube',
  },
  co2: {
    key: 'co2', name: 'carbon dioxide', short: 'CO2', solid: false, col: 's6', unit: 'g/L',
    per: 'g per litre', dot: 0.2, shape: 'dot',
  },
  o2: {
    key: 'o2', name: 'oxygen', short: 'O2', solid: false, col: 's1', unit: 'mg/L',
    per: 'mg per litre', dot: 0.8, shape: 'dot',
  },
};
export const SOLUTE_KEYS = ['sugar', 'salt', 'co2', 'o2'];
export const shortName = (k) => SOLUTES[k].short ?? SOLUTES[k].name;
export const soluteCol = (c, k) => c[SOLUTES[k].col];
export const isSolid = (k) => SOLUTES[k].solid;
export const soluteOptions = () => SOLUTE_KEYS.map((k) => ({ value: k, label: SOLUTES[k].name }));

// -- The temperature ladder the lesson uses ---------------------------------

export const COLD_C = 5, ROOM_C = 25, WARM_C = 60;
export const LADDER = [
  { C: COLD_C, name: 'cold', option: 'cold, 5 \u00b0C' },
  { C: ROOM_C, name: 'room', option: 'room, 25 \u00b0C' },
  { C: WARM_C, name: 'warm', option: 'warm, 60 \u00b0C' },
];
export const LADDER_C = LADDER.map((l) => l.C);
export const TEMP_OPTIONS = LADDER.map((l) => ({ value: String(l.C), label: l.option }));
export const tName = (C) => (LADDER.find((l) => l.C === C) || { name: 'water' }).name;
/** The two temperatures the observe slide asks the learner to compare. */
export const REC_C = [COLD_C, WARM_C];
export const recKey = (solute, C) => `${solute}|${C}`;
export const recTempName = (C) => `${C} \u00b0C`;

// -- The real solubilities --------------------------------------------------

/**
 * Published solubilities in water against temperature. Solids: grams per 100 g
 * of water. Gases: grams (or milligrams) per litre of water, over 1 atm of the
 * pure gas. Points are at 0, 5, 10, 20, 25, 30, 40, 50, 60, 70 and 80 C.
 */
const TS = [0, 5, 10, 20, 25, 30, 40, 50, 60, 70, 80];
const CURVES = {
  sugar: [179, 188, 191, 204, 211, 220, 238, 260, 287, 320, 367],
  salt: [35.7, 35.8, 35.9, 36.0, 36.0, 36.1, 36.4, 37.0, 37.2, 37.8, 38.4],
  co2: [3.35, 2.80, 2.31, 1.69, 1.45, 1.26, 0.97, 0.76, 0.59, 0.47, 0.39],
  o2: [14.62, 13.20, 11.35, 9.08, 8.26, 7.56, 6.40, 5.48, 4.70, 4.03, 3.48],
};

/** How much of solute k water holds at C degrees, in the solute's own units. */
export function capacity(k, C) {
  const v = CURVES[k];
  const t = Math.max(TS[0], Math.min(TS[TS.length - 1], C));
  let i = 0;
  while (i < TS.length - 2 && t > TS[i + 1]) i += 1;
  const u = (t - TS[i]) / (TS[i + 1] - TS[i]);
  return v[i] + (v[i + 1] - v[i]) * u;
}

/** The biggest and smallest value on a curve: what the chart's y axis needs. */
export function curveRange(k) {
  let lo = Infinity, hi = -Infinity;
  for (const v of CURVES[k]) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return { lo, hi };
}

/** Warmer helps a solid, colder helps a gas. One line for every chip in the set. */
export const risesWithHeat = (k) => isSolid(k);

/** The number as the learner reads it: 204 g, 36 g, 2.8 g/L, 13.2 mg/L. */
export function fmt(k, v) {
  const s = SOLUTES[k];
  const n = s.unit === 'g' ? Math.round(v) : v.toFixed(1);
  return `${n} ${s.unit}`;
}
/** Just the digits, for a big display with the unit already on the card. */
export function fmtNum(k, v) {
  return SOLUTES[k].unit === 'g' ? String(Math.round(v)) : v.toFixed(1);
}
/** How many drawn dots stand for one amount, as a chip string. */
export const dotTag = (k) => `1 dot = ${SOLUTES[k].dot} ${SOLUTES[k].unit}`;

// -- Where everything sits (the observe scene) -------------------------------

export const OBS = {
  shelfY: 380, shelfX0: 24, shelfX1: 362,
  glass: { x0: 130, x1: 286, top: 182, bot: 380, waterY: 292 },
  thermo: { x: 76, top: 200, bot: 380, lo: 0, hi: 80 },
  plate: { x: 40, y: 394, w: 282, h: 72 },
  rec: { x: 372, y: 66, w: 292, h: 338, cx0: 474, cx1: 566, labelX: 384, rows: [152, 202, 252, 302] },
  hintY: 486, dotX: 20, findY: 442,
};
export const glassH = OBS.glass;

/** Dots drawn for an amount, capped so the glass never fills solid. */
export function dotCount(k, amount, cap) {
  if (amount <= 0.001) return 0;
  return Math.max(1, Math.min(cap, Math.round(amount / SOLUTES[k].dot)));
}

// -- The observe model ------------------------------------------------------

export const DOSE = 25;         // grams a spoonful carries
export const WARM_RATE = 34;    // degrees C per second while the water warms
export const SPOON_S = 0.5;     // seconds a spoonful takes to fall
export const GAS_RATE = 3.4;    // how fast a gas settles into its new balance

/**
 * The beaker on the bench. Solids are added a spoonful at a time and pile up
 * once the water has taken all it can; gases are never added - they are already
 * in balance with the air above, and warming shifts that balance. step(d)
 * returns 'spoon' on the frame a spoonful lands, else null.
 */
export class Beaker {
  constructor() {
    this.readings = {};        // recKey -> the amount read off at that temperature
    this.solute = 'sugar';
    this.temp = COLD_C;
    this.shown = COLD_C;
    this.dissolved = 0;
    this.undissolved = 0;
    this.inAir = 0;
    this.spoon = null;
    this.warming = false;
    this.bubbles = [];
  }

  get solid() { return isSolid(this.solute); }
  /** The total gas in the beaker: what cold water holds, so the air starts empty. */
  get total() { return capacity(this.solute, COLD_C); }
  get cap() { return capacity(this.solute, this.shown); }
  get capTarget() { return capacity(this.solute, this.temp); }
  get gasMoving() { return !this.solid && Math.abs(this.cap - this.dissolved) > 0.01; }
  get busy() { return this.spoon != null || this.warming || this.gasMoving; }
  /** Solids only count as read once some has been left sitting on the floor. */
  get saturated() { return this.solid ? this.undissolved > 0.05 : true; }

  /** Start over on one solute at one temperature; the record is kept. */
  set(solute, C) {
    this.solute = SOLUTES[solute] ? solute : this.solute;
    this.temp = LADDER_C.includes(C) ? C : COLD_C;
    this.shown = this.temp;
    this.dissolved = 0;
    this.undissolved = 0;
    this.inAir = 0;
    this.spoon = null;
    this.warming = false;
    this.bubbles.length = 0;
    if (!this.solid) { this.dissolved = this.capTarget; this.inAir = 0; }
  }

  add() {
    if (this.busy || !this.solid) return false;
    this.spoon = { u: 0 };
    return true;
  }

  setTemp(C) {
    if (this.busy || !LADDER_C.includes(C) || C === this.temp) return false;
    this.temp = C;
    this.warming = true;
    return true;
  }

  /** Store the reading for the current solute and temperature, once it is settled. */
  remember() {
    if (this.busy || !this.saturated) return false;
    const key = recKey(this.solute, this.temp);
    if (this.readings[key] != null) return false;
    this.readings[key] = this.capTarget;
    return true;
  }

  step(d) {
    let ev = null;
    if (this.spoon) {
      this.spoon.u += d / SPOON_S;
      if (this.spoon.u >= 1) {
        this.spoon = null;
        const room = Math.max(0, this.cap - this.dissolved);
        const take = Math.min(DOSE, room);
        this.dissolved += take;
        this.undissolved += DOSE - take;
        ev = 'spoon';
      }
    }
    if (this.shown !== this.temp) {
      const step = Math.min(WARM_RATE * d, Math.abs(this.temp - this.shown));
      this.shown += Math.sign(this.temp - this.shown) * step;
      if (Math.abs(this.temp - this.shown) < 1e-6) { this.shown = this.temp; this.warming = false; }
    }
    this._rebalance(d);
    for (const b of this.bubbles) b.u += d * 1.5;
    this.bubbles = this.bubbles.filter((b) => b.u < 1);
    return ev;
  }

  _rebalance(d) {
    const cap = this.cap;
    if (this.solid) {
      const over = this.dissolved - cap;
      if (over > 0) { this.dissolved -= over; this.undissolved += over; }
      const room = cap - this.dissolved;
      if (room > 0 && this.undissolved > 0) {
        const m = Math.min(room, this.undissolved);
        this.dissolved += m;
        this.undissolved -= m;
      }
      return;
    }
    const move = (cap - this.dissolved) * Math.min(1, d * GAS_RATE);
    if (move < -0.0004 && this.bubbles.length < 14) {
      this.bubbles.push({ u: 0, x: 0.18 + Math.random() * 0.64, r: 3 + Math.random() * 3.5 });
    }
    this.dissolved += move;
    this.inAir = Math.max(0, this.total - this.dissolved);
  }
}

// -- The small glass the explain scene carries -------------------------------

/**
 * A glass kept at saturation. Lowering the temperature leaves the difference
 * sitting where it has to: as crystals for a solid, up in the air for a gas.
 * Raising it again takes the excess back into solution.
 */
export class MiniGlass {
  constructor() { this.set('sugar', COLD_C); }
  /** satC is the temperature it was saturated at, which may be warmer than T. */
  set(solute, C, satC = null) {
    this.solute = SOLUTES[solute] ? solute : this.solute;
    this.T = C;
    this.satT = satC == null ? C : satC;
    this.shownExcess = this.excess;
    this.cool = 0;
    this.bubbles = [];
  }
  get solid() { return isSolid(this.solute); }
  get cap() { return capacity(this.solute, this.T); }
  get excess() { return Math.max(0, capacity(this.solute, this.satT) - this.cap); }
  get dissolved() { return this.cap; }
  get busy() { return this.cool > 0 || Math.abs(this.shownExcess - this.excess) > 0.2; }
  /** What the lesson's paragraphs say about this solute, in four words or fewer. */
  note() {
    const k = this.solute;
    if (k === 'sugar') return 'more when warm';
    if (k === 'salt') return 'barely changes';
    return 'less when warm';
  }
  /** Step the temperature straight to a value, from the control bar. */
  setT(C) { this.T = C; }
  /** Ease the water down to C, so the excess can be watched arriving. */
  coolTo(C) { if (this.T !== C) this.cool = C; }
  step(d) {
    if (this.cool > 0) {
      const step = Math.min(d * 34, Math.abs(this.cool - this.T));
      this.T += Math.sign(this.cool - this.T) * step;
      if (Math.abs(this.cool - this.T) < 1e-6) { this.T = this.cool; this.cool = 0; }
    }
    const want = this.excess;
    const step = Math.min(d * 120, Math.abs(want - this.shownExcess));
    const before = this.shownExcess;
    this.shownExcess += Math.sign(want - this.shownExcess) * step;
    if (!this.solid && this.shownExcess > before && this.bubbles.length < 12) {
      this.bubbles.push({ u: 0, x: 0.2 + Math.random() * 0.6, r: 2.5 + Math.random() * 3 });
    }
    for (const b of this.bubbles) b.u += d * 1.4;
    this.bubbles = this.bubbles.filter((b) => b.u < 1);
  }
}

// -- The chart the explain scene draws ---------------------------------------

export const CHART = { x: 24, y: 66, w: 396, h: 364, px0: 72, px1: 402, py0: 116, py1: 348 };
export const COL = {
  x: 436, w: 228,
  val: [66, 178], glass: [192, 344], claim: [358, 430],
};
export const CHART_T0 = 0, CHART_T1 = 80, CHART_STEP = 5;

/** The saturation curve of k, as (t, v) pairs across the chart's x range. */
export function curvePoints(k) {
  const out = [];
  for (let t = CHART_T0; t <= CHART_T1; t += CHART_STEP) out.push([t, capacity(k, t)]);
  return out;
}

// -- Drawing: the beaker and its cut-away ------------------------------------

/**
 * Slot lists for one glass, so the crowd, the dissolved solute, the crystals
 * and the gas in the air all keep the same places while the amounts change.
 * bk: { x0, x1, top, bot, waterY }.
 */
export class Cutaway {
  constructor(bk, seed = 7) {
    this.bk = bk;
    const rnd = mulberry32(seed);
    const ix0 = bk.x0 + 11, ix1 = bk.x1 - 11;
    const y0 = bk.waterY + 8, y1 = bk.bot - 9;
    // The packing follows the size of the glass, so the same class draws the
    // 156 px bench beaker and the 120 px thumbnail without either one crowding.
    const bw = ix1 - ix0, bh = y1 - y0;
    const wr = Math.max(4, Math.min(7.5, bw / 13));
    const cols = Math.max(3, Math.round(bw / (wr * 2.5)));
    const rows = Math.max(2, Math.round(bh / (wr * 2.3)));
    const dx = bw / cols, dy = bh / rows;
    this.water = [];
    for (let r = 0; r < rows; r += 1) {
      for (let q = 0; q < cols; q += 1) {
        this.water.push({
          hx: ix0 + dx * (q + 0.5) + (r % 2) * dx * 0.28,
          hy: y1 - dy * (r + 0.35), ph: rnd() * 6.283, r: wr,
        });
      }
    }
    const sr = wr * 0.74;
    this.sites = [];
    for (let i = 0; i < 18; i += 1) {
      this.sites.push({
        hx: ix0 + 4 + rnd() * (bw - 8), hy: y0 + 3 + rnd() * (bh - 6),
        ph: rnd() * 6.283, r: sr,
      });
    }
    const step = sr * 2.5;
    this.crystals = [];
    let k = 0;
    const perRow = Math.max(3, Math.min(9, Math.floor(bw / step)));
    for (let r = 0; r < 4 && k < 26; r += 1) {
      const n = Math.max(1, perRow - r);
      for (let q = 0; q < n && k < 26; q += 1) {
        this.crystals.push({
          hx: (ix0 + ix1) / 2 + (q - (n - 1) / 2) * step,
          hy: y1 - 2 - r * step * 0.8, a: (rnd() - 0.5) * 0.6, s: 0.82 + rnd() * 0.36,
        });
        k += 1;
      }
    }
    this.air = [];
    for (let i = 0; i < 14; i += 1) {
      this.air.push({
        hx: ix0 + 4 + rnd() * (bw - 8),
        hy: bk.waterY - 8 - rnd() * Math.max(10, bk.waterY - bk.top - 16),
        ph: rnd() * 6.283, r: sr,
      });
    }
  }
}

/** Jiggle amplitude of a water molecule at T, px. Twelve times livelier than life. */
const ampAt = (T) => 1.1 + 0.055 * Math.max(0, T);
const rateAt = (T) => 3.4 + 0.028 * Math.max(0, T);

/**
 * The glass: cut-away interior, the Crowd of water molecules jiggling at the
 * temperature, the dissolved solute among them, crystals settled on the floor
 * and gas drifting in the air above the water. o:
 * { solute, T, dissolved, undissolved, inAir, bubbles, cut: cuts the interior }
 */
export function drawGlass(ctx, c, bk, cw, o) {
  const t = o.t ?? 0;
  const col = soluteCol(c, o.solute);
  const solid = isSolid(o.solute);
  const iw = bk.x1 - bk.x0 - 22, ix0 = bk.x0 + 11, iy1 = bk.bot - 9;
  // The cut face of the glass, then the water body inside it.
  rr(ctx, ix0, bk.top + 6, iw, iy1 - bk.top - 10, 7);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12);
  ctx.fill();
  const wh = o.levelY ? bk.bot - 8 - o.levelY : bk.bot - 8 - bk.waterY;
  rr(ctx, ix0, bk.bot - 8 - wh, iw, wh, 6);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ix0 + 2, bk.bot - 8 - wh);
  ctx.quadraticCurveTo(ix0 + iw / 2, bk.bot - 13 - wh + 1.4 * Math.sin(t * 3.4), ix0 + iw - 2, bk.bot - 8 - wh);
  ctx.lineWidth = 3;
  ctx.strokeStyle = lighten(c.glass, 0.35);
  ctx.stroke();

  // The Crowd, clipped to the water body.
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix0, bk.bot - 8 - wh, iw, wh);
  ctx.clip();
  const a = ampAt(o.T), w = rateAt(o.T);
  for (const d of cw.water) {
    const x = d.hx + a * Math.sin(d.ph + t * w);
    const y = d.hy + a * 0.6 * Math.sin(d.ph * 1.7 + t * w * 1.25);
    ctx.beginPath();
    ctx.arc(x, y + 2.2, d.r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.glass, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = c.glass;
    ctx.fill();
    ellipse(ctx, x - d.r * 0.34, y - d.r * 0.36, d.r * 0.28, d.r * 0.16, -0.5);
    ctx.fillStyle = lighten(c.glass, 0.7);
    ctx.fill();
  }
  const n = dotCount(o.solute, o.dissolved, 18);
  for (let i = 0; i < n; i += 1) {
    const d = cw.sites[i];
    const x = d.hx + a * 1.25 * Math.sin(d.ph + t * w * 1.15);
    const y = d.hy + a * 0.8 * Math.sin(d.ph * 1.3 + t * w * 0.9);
    dotBall(ctx, x, y, d.r, col, solid ? 'grain' : 'dot');
  }
  const nc = dotCount(o.solute, o.undissolved, 26);
  for (let i = 0; i < nc; i += 1) {
    const d = cw.crystals[i];
    const g = 1 - 0.35 * (i / 26);
      dotBall(ctx, d.hx, d.hy, 4.6 * d.s + (d.s - 0.82) * 3, col, solid ? 'cube' : 'dot', d.a, g);
  }
  for (const b of o.bubbles || []) {
    const x = ix0 + b.x * iw;
    const y = (bk.bot - 8 - wh) - b.u * (wh * 0.55);
    ctx.beginPath();
    ctx.arc(x, y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = mix(bgOf(c), col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - b.r * 0.3, y - b.r * 0.32, b.r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();

  // A few faint motes in the air above the water, so the empty half of the
  // glass reads as air rather than as nothing at all.
  for (let i = 0; i < 7; i += 1) {
    const a = cw.air[i % cw.air.length];
    ctx.beginPath();
    ctx.arc(a.hx + 2 * Math.sin(t * 0.9 + a.ph), a.hy, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.labelMuted, 0.3);
    ctx.fill();
  }
  // Gas in the air above the water, and the two glass walls.
  if (!solid) {
    const na = dotCount(o.solute, o.inAir, 14);
    for (let i = 0; i < na; i += 1) {
      const d = cw.air[i];
      dotBall(ctx, d.hx + 1.6 * Math.sin(d.ph + t * 1.2), d.hy, d.r, col, 'dot');
    }
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bk.x0 + 1, bk.top + 6);
  ctx.lineTo(bk.x0 + 1, bk.bot - 4);
  ctx.moveTo(bk.x1 - 1, bk.top + 6);
  ctx.lineTo(bk.x1 - 1, bk.bot - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bk.x0 + 6, bk.bot - 3);
  ctx.lineTo(bk.x1 - 6, bk.bot - 3);
  ctx.lineWidth = 5;
  ctx.stroke();
  // A strip of light down the left wall: the one thing that says glass.
  ctx.beginPath();
  ctx.moveTo(bk.x0 + 9, bk.top + 20);
  ctx.lineTo(bk.x0 + 9, bk.bot - 16);
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.5);
  ctx.stroke();
  // The rim, and the pouring spout on the left.
  stadium(ctx, bk.x0 - 4, bk.top - 3, bk.x1 - bk.x0 + 8, 10);
  ctx.fillStyle = darken(c.glass, 0.4);
  ctx.fill();
  stadium(ctx, bk.x0 - 4, bk.top - 6, bk.x1 - bk.x0 + 8, 10);
  ctx.fillStyle = lighten(c.glass, 0.18);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(bk.x0 - 3, bk.top - 5);
  ctx.lineTo(bk.x0 - 14, bk.top + 4);
  ctx.lineTo(bk.x0 - 2, bk.top + 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.25);
  ctx.fill();
  // Graduation marks, 50 to 200 mL, as strokes so they are not a label plate.
  const inner0 = bk.top + 10, inner1 = bk.bot - 8;
  for (let ml = 50; ml <= 200; ml += 50) {
    const y = inner1 - (ml / 250) * (inner1 - inner0);
    const len = ml % 100 === 0 ? 20 : 11;
    ctx.beginPath();
    ctx.moveTo(bk.x0 + 3, y);
    ctx.lineTo(bk.x0 + 3 + len, y);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.stroke();
  }
}

const bgOf = (c) => c.bgSurface;

/** One solute particle: a cushion, a flat fill, a highlight and the right shape. */
export function dotBall(ctx, x, y, r, col, shape, rot = 0, alphaK = 1) {
  ctx.save();
  ctx.globalAlpha *= alphaK;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  const path = () => {
    if (shape === 'cube') {
      rr(ctx, -r, -r, r * 2, r * 2, 2.5);
    } else if (shape === 'grain') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r, 0);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
  };
  ctx.save();
  ctx.translate(0, r * 0.22);
  path();
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ctx.restore();
  path();
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 4) {
    ellipse(ctx, -r * 0.32, -r * 0.34, r * 0.28, r * 0.15, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/** A thermometer with a printed 0 to 80 scale, beside the glass. */
export function drawThermo(ctx, c, th, T, show) {
  const { x, top, bot, lo, hi } = th;
  const yAt = (d) => bot - ((Math.max(lo, Math.min(hi, d)) - lo) / (hi - lo)) * (bot - top);
  // The printed scale plate: a static strip the column is read against. The
  // numbers sit on the far left of it and the ticks run up to the tube, so
  // neither is ever measured as the other's label plate.
  const px = 30, pw = 40;
  rr(ctx, px - 3, yAt(hi) - 12, pw + 6, yAt(lo) - yAt(hi) + 24, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, px, yAt(hi) - 14, pw, yAt(lo) - yAt(hi) + 28, 7);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
  ctx.fill();
  ctx.beginPath();
  for (let d = lo; d <= hi; d += 10) {
    const y = yAt(d);
    ctx.moveTo(d % 40 === 0 ? px + 22 : px + 30, y);
    ctx.lineTo(px + pw - 2, y);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(c.labelMuted, 0.9);
  ctx.stroke();
  for (const d of [0, 40, 80]) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(d), px + 18, yAt(d) - 2);
  }
  // The glass tube, the bulb and the column.
  rr(ctx, x - 8, top, 16, bot - top, 8);
  ctx.fillStyle = darken(c.glass, 0.45);
  ctx.fill();
  rr(ctx, x - 8, top, 16, bot - top, 8);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.35);
  ctx.fill();
  const ty = yAt(T);
  rr(ctx, x - 3.5, ty + 3, 7, bot - ty, 3.5);
  ctx.fillStyle = darken(c.flame, 0.35);
  ctx.fill();
  rr(ctx, x - 3.5, ty, 7, bot - ty, 3.5);
  ctx.fillStyle = c.flame;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bot, 10, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.flame, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bot, 10, 0, Math.PI * 2);
  ctx.fillStyle = c.flame;
  ctx.fill();
  if (show) {
    pill(ctx, c, `${Math.round(T)} \u00b0C`, 56, 170, { bg: c.accent, size: 15 });
  }
}

/** A tick or a cross drawn as strokes on a disc: the font has no \u2713 or \u2717. */
export function drawMark(ctx, c, x, y, good, r = 8) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = good ? c.good : c.bad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = c.bgDeep;
  if (good) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.45, y);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.42);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
    ctx.stroke();
  }
}
