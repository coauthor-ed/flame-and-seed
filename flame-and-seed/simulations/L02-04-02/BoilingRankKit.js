/**
 * BoilingRankKit - the five cards of Ajji's ranking lesson (Book II.4, "Rank the
 * boiling points"): the substances and their real boiling points, the structure
 * glyphs that carry the clue, the temperature ladder all three scenes draw, the
 * order board the learner commits on, the model the explain scene heats, and the
 * board that turns Kabir's "heavier boils higher" rule on and off. Not a scene:
 * no class export.
 *
 * The numbers are the slide's own, used exactly: methane -162 C, water 100 C,
 * salt 1400 C, iron 2900 C, diamond 3500 C (the temperature at which it comes
 * apart, not a boiling point - the Lens says so). Relative masses 16 / 18 / 58 /
 * 56 / 12 are the scene's own; the what-if adds hydrogen sulphide at 34 and
 * -60 C, both the slide's. Everything else in here (grip lengths, ease times)
 * is illustrative and is logged as such.
 *
 * Each substance also carries an mp, so the state chip is read off the
 * temperature the learner has actually set rather than off a fixed string:
 * methane -182.5, water 0, salt 801, iron 1538. Diamond's mp is set to the
 * course's own 3500, which is where the web comes apart, so it stays a solid
 * right up to it and never shows a liquid.
 *
 * One trick does a lot of work: every structure glyph takes a separation
 * amount k, 0 held together and 1 fully apart, so boiling one substance is just
 * k easing from 0 to 1 (or 1 to 0 when you cool a gas until it condenses).
 * Nothing is simulated twice.
 */
import {
  W, H, pill, font, rr, ellipse, mix, alpha, darken, lighten, mulberry32, outBack,
  drawWall, drawShelf, drawCard, leader,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// -- the five, in the order their boiling points run ----------------------------

export const SUBSTANCES = [
  {
    id: 'methane', name: 'methane', mass: 16, bp: -162, mp: -182.5, col: 's1',
    note: 'nonpolar', grip: 'dispersion only', hold: 0.10,
  },
  {
    id: 'water', name: 'water', mass: 18, bp: 100, mp: 0, col: 'water',
    note: 'bent, polar', grip: 'hydrogen bonds', hold: 0.28,
  },
  {
    id: 'salt', name: 'salt', mass: 58, bp: 1400, mp: 801, col: 's2',
    note: 'checkerboard of ions', grip: '6 neighbours', hold: 0.62,
  },
  {
    id: 'iron', name: 'iron', mass: 56, bp: 2900, mp: 1538, col: 's6',
    note: 'ions in a sea', grip: 'electron sea', hold: 0.82,
  },
  {
    id: 'diamond', name: 'diamond', mass: 12, bp: 3500, mp: 3500, col: 's5',
    note: 'shared four ways', grip: 'one giant web', hold: 1.00,
  },
];

/** Hydrogen sulphide: only the what-if uses it, so it stays out of the five. */
export const H2S = { id: 'h2s', name: 'hydrogen sulphide', short: 'hydrogen sulphide', mass: 34, bp: -60, col: 's4' };

/** The answer the learner is hunting: lowest boiling point first. */
export const TRUE_ORDER = ['methane', 'water', 'salt', 'iron', 'diamond'];

export const BY_ID = Object.fromEntries(SUBSTANCES.map((s) => [s.id, s]));
export const col = (c, id) => c[BY_ID[id].col];

// -- little marks ---------------------------------------------------------------

/** A tick, drawn as strokes: the preview harness has no glyph for a check. */
export function markTick(ctx, x, y, r, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2.5, r * 0.3);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y + r * 0.04);
  ctx.lineTo(x - r * 0.14, y + r * 0.45);
  ctx.lineTo(x + r * 0.58, y - r * 0.44);
  ctx.stroke();
  ctx.restore();
}

/** A cross, drawn as strokes, for the same reason. */
export function markCross(ctx, x, y, r, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2.5, r * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y - r * 0.45);
  ctx.lineTo(x + r * 0.45, y + r * 0.45);
  ctx.moveTo(x + r * 0.45, y - r * 0.45);
  ctx.lineTo(x - r * 0.45, y + r * 0.45);
  ctx.stroke();
  ctx.restore();
}

/** A verdict badge: a flat disc with a tick or a cross on it. */
export function verdict(ctx, c, x, y, r, ok) {
  const base = ok ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, TAU);
  ctx.fillStyle = darken(base, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = base;
  ctx.fill();
  if (ok) markTick(ctx, x, y, r * 0.9, c.bgDeep);
  else markCross(ctx, x, y, r * 0.9, c.bgDeep);
}

// -- the structure glyphs ---------------------------------------------------------

/** A fixed spray of directions, so every lattice comes apart the same way twice. */
const DIRS = (() => {
  const out = [];
  for (let i = 0; i < 80; i++) {
    const r = mulberry32(1013 + i * 7919);
    const a = r() * TAU;
    out.push([Math.cos(a), Math.sin(a)]);
  }
  return out;
})();

/** One atom or ion: flat ball, cushion underneath, highlight, and a face when it is big enough. */
function ball(ctx, c, x, y, r, colour, face) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.16, r, 0, TAU);
  ctx.fillStyle = darken(colour, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = colour;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(colour, 0.62);
  ctx.fill();
  if (face && r >= 8) {
    const ink = darken(colour, 0.78);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.04, r * 0.11, r * 0.15);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.2, r * 0.22, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A plus or minus drawn as strokes, so it never needs a glyph. */
function chargeMark(ctx, x, y, r, sign, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  if (sign > 0) {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
  }
  ctx.stroke();
  ctx.restore();
}

function stick(ctx, c, colour, x0, y0, x1, y1, wid) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = wid;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Methane: one carbon, four hydrogens on a tetrahedron, and no net dipole:
 *  the four C-H bond dipoles are equal and cancel, so nothing is charged here. */
function drawMethane(ctx, c, colour, cx, cy, s, o) {
  const k = o.k || 0;
  const H = [[0, -21, 4.8], [18, 10.5, 4.8], [-18, 10.5, 4.8], [0, 12.5, 3.6]];
  const nodes = H.map(([hx, hy, hr], i) => {
    const n = Math.hypot(hx, hy) || 1;
    const d = k * 7 * s;
    return { x: cx + hx * s + (hx / n) * d, y: cy + hy * s + (hy / n) * d, r: hr * s };
  });
  const faces = o.faces && k < 0.5;
  const bond = mix(c.bgDeep, colour, 0.42);
  ctx.save();
  ctx.globalAlpha *= 1 - k * 0.55;
  for (const n of nodes) stick(ctx, c, bond, cx, cy, n.x, n.y, 3);
  ctx.restore();
  ball(ctx, c, cx, cy, 8 * s, darken(colour, 0.42), faces);
  for (const n of nodes) ball(ctx, c, n.x, n.y, n.r, lighten(colour, 0.62), faces);
}

/** Water: bent, one oxygen and two hydrogens, with the partial charges on show. */
function drawWater(ctx, c, colour, cx, cy, s, o) {
  const k = o.k || 0;
  const H = [[-11, -11, 5.4], [11, -11, 5.4]];
  const ox = cx, oy = cy + 5 * s;
  const nodes = H.map(([hx, hy, hr]) => {
    const n = Math.hypot(hx, hy) || 1;
    const d = k * 7 * s;
    return { x: ox + hx * s + (hx / n) * d, y: oy + hy * s + (hy / n) * d, r: hr * s };
  });
  const faces = o.faces && k < 0.5;
  const bond = mix(c.bgDeep, c.glass, 0.5);
  ctx.save();
  ctx.globalAlpha *= 1 - k * 0.55;
  for (const n of nodes) stick(ctx, c, bond, ox, oy, n.x, n.y, 3);
  ctx.restore();
  ball(ctx, c, ox, oy, 8.6 * s, colour, faces);
  for (const n of nodes) ball(ctx, c, n.x, n.y, n.r, c.glass, faces);
  if (o.charges) {
    chargeMark(ctx, ox, oy + 15 * s, 2.2 * s, -1, darken(c.water, 0.62));
    for (const n of nodes) chargeMark(ctx, n.x + 5 * s, n.y - 5 * s, 2 * s, 1, darken(c.glass, 0.45));
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(ox + sgn * 4.5 * s, oy + 10 * s, 1.3 * s, 0, TAU);
      ctx.fillStyle = darken(c.water, 0.62);
      ctx.fill();
    }
  }
}

/** Shared checkerboard: a grid of balls with bonds to the right and below. */
function drawGrid(ctx, c, colour, cx, cy, s, o, twoTone) {
  const k = o.k || 0;
  const cols = 5, rows = 3, sp = 15.5 * s, r = 5.4 * s;
  const x0 = cx - ((cols - 1) * sp) / 2;
  const y0 = cy - ((rows - 1) * sp) / 2;
  const at = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      const d = DIRS[n % DIRS.length];
      const push = k * 9 * s;
      at.push({ x: x0 + i * sp + d[0] * push, y: y0 + j * sp + d[1] * push, r, plus: (i + j) % 2 === 0 });
    }
  }
  const bond = mix(c.bgDeep, colour, 0.4);
  ctx.save();
  ctx.globalAlpha *= 1 - k * 0.9;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = at[j * cols + i];
      if (i < cols - 1) stick(ctx, c, bond, n.x, n.y, at[j * cols + i + 1].x, at[j * cols + i + 1].y, 2);
      if (j < rows - 1) stick(ctx, c, bond, n.x, n.y, at[(j + 1) * cols + i].x, at[(j + 1) * cols + i].y, 2);
    }
  }
  ctx.restore();
  const faces = o.faces && k < 0.5;
  for (const n of at) {
    const cc = twoTone ? (n.plus ? lighten(colour, 0.34) : darken(colour, 0.3)) : lighten(colour, 0.12);
    ball(ctx, c, n.x, n.y, n.r, cc, faces);
    if (twoTone && faces) chargeMark(ctx, n.x, n.y, n.r * 0.34, n.plus ? 1 : -1, darken(cc, 0.7));
  }
  return at;
}

/** Salt: a checkerboard of two kinds of ion, each held by six neighbours. */
function drawSalt(ctx, c, colour, cx, cy, s, o) {
  drawGrid(ctx, c, colour, cx, cy, s, o, true);
}

/** Iron: the same lattice, but loose ions in a sea of electrons. */
function drawIron(ctx, c, colour, cx, cy, s, o) {
  const at = drawGrid(ctx, c, colour, cx, cy, s, o, false);
  if (o.sea === false) return at;
  const rnd = mulberry32(4242);
  ctx.save();
  ctx.globalAlpha *= 0.85;
  for (let i = 0; i < 26; i++) {
    const bx = cx + (rnd() - 0.5) * 84 * s;
    const by = cy + (rnd() - 0.5) * 52 * s;
    const ph = rnd() * TAU;
    const dx = Math.cos(ph + o.t * 0.5) * 4 * s;
    const dy = Math.sin(ph + o.t * 0.5) * 4 * s;
    ctx.beginPath();
    ctx.arc(bx + dx, by + dy, 1.9 * s, 0, TAU);
    ctx.fillStyle = alpha(c.s7, 0.75);
    ctx.fill();
  }
  ctx.restore();
  return at;
}

/** Diamond: one web, no end, every carbon shared four ways. */
function drawWeb(ctx, c, colour, cx, cy, s, o) {
  const k = o.k || 0;
  const cols = 5, rows = 4, dx = 14 * s, dy = 12.2 * s, r = 4.6 * s;
  const x0 = cx - ((cols - 1) * dx) / 2;
  const y0 = cy - ((rows - 1) * dy) / 2;
  const at = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      const d = DIRS[(n * 3 + 5) % DIRS.length];
      const push = k * 9 * s;
      at.push({ x: x0 + i * dx + (j % 2 ? dx * 0.5 : 0) + d[0] * push, y: y0 + j * dy + d[1] * push, r });
    }
  }
  const bond = mix(c.bgDeep, colour, 0.5);
  ctx.save();
  ctx.globalAlpha *= 1 - k * 0.9;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const n = at[j * cols + i];
      if (i < cols - 1) stick(ctx, c, bond, n.x, n.y, at[j * cols + i + 1].x, at[j * cols + i + 1].y, 2.5);
      if (j < rows - 1) {
        stick(ctx, c, bond, n.x, n.y, at[(j + 1) * cols + i].x, at[(j + 1) * cols + i].y, 2.5);
        if (i < cols - 1) stick(ctx, c, bond, n.x, n.y, at[(j + 1) * cols + i + 1].x, at[(j + 1) * cols + i + 1].y, 2.5);
      }
    }
  }
  ctx.restore();
  let face = 0;
  for (const n of at) {
    ball(ctx, c, n.x, n.y, n.r, lighten(colour, 0.2 + (face++ % 3) * 0.12), o.faces);
  }
  return at;
}

const GLYPH = { methane: drawMethane, water: drawWater, salt: drawSalt, iron: drawIron, diamond: drawWeb };
/** The raw geometry of each glyph is not the same size, so each one is fitted:
 *  s = 1 draws every structure about 46 px wide, whatever it is made of. */
export const FIT = { methane: 0.84, water: 1.4, salt: 0.63, iron: 0.63, diamond: 0.51 };

/** One substance's structure, centred on (cx, cy). k = how far apart it is. */
export function drawStructure(ctx, c, id, cx, cy, s, t, o = {}) {
  (GLYPH[id] || drawMethane)(ctx, c, col(c, id), cx, cy, s * (FIT[id] ?? 1), { ...o, t });
}

// -- the temperature ladder -------------------------------------------------------

/** Where every scene puts the ladder. -300 C at the bottom, 3700 C at the top. */
export const LAD = { axisX: 400, top: 148, bot: 440, tMin: -300, tMax: 3700, chipX: 418, degX: 390 };

export function ladderY(t) {
  return LAD.bot - (clamp(t, LAD.tMin, LAD.tMax) - LAD.tMin) * (LAD.bot - LAD.top) / (LAD.tMax - LAD.tMin);
}

/**
 * The ladder with all five marks in it. o:
 *   y0, y1     the top and bottom of the axis (defaults to LAD)
 *   marks      [{ sub, y, right }] right = null before a commit, then true/false
 *   ghost      true: nothing revealed yet, so draw the bare axis and a '?'
 */
export function drawLadder(ctx, c, o = {}) {
  const y0 = o.y0 ?? LAD.top;
  const y1 = o.y1 ?? LAD.bot;
  const ax = o.axisX ?? LAD.axisX;
  const k = (y1 - y0) / (LAD.tMax - LAD.tMin);
  const yOf = (t) => y1 - (clamp(t, LAD.tMin, LAD.tMax) - LAD.tMin) * k;

  // the column itself
  rr(ctx, ax - 5, y0 - 8, 10, y1 - y0 + 16, 5);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.35);
  ctx.fill();
  ctx.fillStyle = c.stroke;
  ctx.fillRect(ax - 2, y0 - 4, 4, y1 - y0 + 8);

  // degree ticks, as strokes so they never read as a chip's container
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  for (let t = 0; t <= 3000; t += 1000) {
    const ty = yOf(t);
    ctx.beginPath();
    ctx.moveTo(ax - 8, ty);
    ctx.lineTo(ax + 8, ty);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let t = 0; t <= 3000; t += 1000) ctx.fillText(String(t), o.degX ?? ax - 12, yOf(t));

  if (o.ghost) {
    pill(ctx, c, '?', ax + 96, o.ghostY ?? (y0 + y1) / 2, { bg: c.labelMuted, size: 30, display: true });
    return;
  }

  // the marks: the dot sits on the true value, the chip on a nudged one
  const marks = o.marks || [];
  for (const m of marks) {
    const cy = m.y;
    const tick = m.tick ?? m.y;
    const cc = col(c, m.sub.id);
    ctx.beginPath();
    ctx.arc(ax, tick, m.hot ? 8 : 6, 0, TAU);
    ctx.fillStyle = m.hot ? cc : mix(c.bgSurface, cc, 0.75);
    ctx.fill();
    if (m.hot) {
      ctx.beginPath();
      ctx.arc(ax, tick, 13, 0, TAU);
      ctx.strokeStyle = cc;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (Math.abs(cy - tick) > 3) leader(ctx, ax + 4, tick, ax + 22, cy, c.labelMuted, 0.7);
    const bw = pill(ctx, c, m.sub.name, o.chipX ?? LAD.chipX, cy, {
      bg: m.hot ? cc : c.bgSurface, ink: m.hot ? c.bgDeep : c.label, size: 15, align: 'left',
    });
    ctx.fillStyle = m.hot ? lighten(cc, 0.35) : c.labelMuted;
    ctx.font = font(c, 800, 18, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(m.sub.bp), o.numX ?? 652, cy);
    if (m.tag) pill(ctx, c, m.tag, (o.chipX ?? LAD.chipX) + bw.w + 10, cy, { bg: m.tagBg ?? c.warning, size: 14, align: 'left' });
  }
}

// -- the order board the learner commits on ---------------------------------------

/** Where the five slots sit, and where the chips live. */
export const LAY = {
  headY: 24,
  subY: 52,
  shelfY: 500,
  hintY: 484,
  card: { x: 48, w: 272, h: 72, y0: 68, pitch: 80 },
  panel: { x: 352, y: 68, w: 312, h: 392 },
};
export const slotY = (i) => LAY.card.y0 + i * LAY.card.pitch + LAY.card.h / 2;

/** Ajji hands the cards over in an order that is not the answer. */
const START = ['water', 'diamond', 'salt', 'methane', 'iron'];

export class RankBoard {
  constructor() { this.reset(); }

  reset() {
    this.order = START.slice();
    this.sel = null;
    this.tries = [];
    this.y = {};
    for (let i = 0; i < this.order.length; i++) this.y[this.order[i]] = slotY(i);
    this.ty = { ...this.y };
    this.moving = false;
    this.committed = false;
    this.reveal = 0;
  }

  /** The score of the try that is on screen (0 before the first commit). */
  get right() { return this.tries.length ? this.tries[this.tries.length - 1].right : 0; }
  get won() { return this.tries.length > 0 && this.tries[this.tries.length - 1].right === TRUE_ORDER.length; }
  /** Which true rank each card ended up in, once a try is on the record. */
  get truth() {
    if (!this.committed) return null;
    return Object.fromEntries(TRUE_ORDER.map((id, i) => [id, i + 1]));
  }

  slotOf(id) { return this.order.indexOf(id); }
  slotAt(p) {
    for (let i = 0; i < this.order.length; i++) {
      const cy = this.y[this.order[i]];
      if (p.x > LAY.card.x - 8 && p.x < LAY.card.x + LAY.card.w + 8 && Math.abs(p.y - cy) < LAY.card.h / 2) return i;
    }
    return -1;
  }
  cardAt(p) { const i = this.slotAt(p); return i < 0 ? null : this.order[i]; }

  /** Tap a card to lift it, tap a second to swap the two. */
  tap(id) {
    if (!id) return;
    if (this.sel == null) { this.sel = id; return; }
    if (this.sel === id) { this.sel = null; return; }
    const a = this.slotOf(this.sel);
    const b = this.slotOf(id);
    const tmp = this.order[a];
    this.order[a] = id;
    this.order[b] = tmp;
    this.sel = null;
    this.retarget();
  }

  /** The control bar's way in: put the lifted card into a numbered slot. */
  moveTo(rank) {
    if (this.sel == null) return false;
    const from = this.slotOf(this.sel);
    const to = clamp(rank | 0, 0, this.order.length - 1);
    if (to === from) { this.sel = null; return false; }
    const moved = this.order.splice(from, 1)[0];
    this.order.splice(to, 0, moved);
    this.sel = null;
    this.retarget();
    return true;
  }

  retarget() {
    for (let i = 0; i < this.order.length; i++) this.ty[this.order[i]] = slotY(i);
  }

  commit() {
    const right = this.order.reduce((n, id, i) => n + (id === TRUE_ORDER[i] ? 1 : 0), 0);
    this.tries.push({ order: this.order.slice(), right });
    this.committed = true;
    this.sel = null;
    this.reveal = 0;
    return right;
  }

  step(d) {
    let moving = false;
    for (const id of Object.keys(this.y)) {
      const to = this.ty[id];
      if (Math.abs(this.y[id] - to) < 0.4) { this.y[id] = to; continue; }
      this.y[id] += (to - this.y[id]) * Math.min(1, d * 9);
      moving = true;
    }
    this.moving = moving || (this.committed && this.reveal < 1);
    if (this.committed && this.reveal < 1) this.reveal = Math.min(1, this.reveal + d / 0.9);
  }
  busy() { return this.moving; }

  drawBoard(ctx, c, t) {
    const truth = this.truth;
    for (let i = 0; i < this.order.length; i++) {
      const id = this.order[i];
      const y = this.y[id];
      const s = this.sel === id;
      const up = s ? 4 : 0;
      drawCard(ctx, c, LAY.card.x, y - LAY.card.h / 2 - up, LAY.card.w, LAY.card.h, s ? 1 : 0.92);
      if (s) {
        rr(ctx, LAY.card.x - 2, y - LAY.card.h / 2 - up - 2, LAY.card.w + 4, LAY.card.h + 4, 12);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // the rank plate doubles as the verdict once a try is on the record
      const ok = truth ? this.order[i] === TRUE_ORDER[i] : null;
      const base = ok == null ? c.accent : ok ? c.good : c.bad;
      rr(ctx, 58, y - up - 11, 42, 30, 9);
      ctx.fillStyle = darken(base, 0.2);
      ctx.fill();
      rr(ctx, 58, y - up - 14, 42, 30, 9);
      ctx.fillStyle = base;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), 72, y - up + 1);
      if (ok != null) {
        if (ok) markTick(ctx, 89, y - up, 9, darken(base, 0.75));
        else markCross(ctx, 89, y - up, 9, darken(base, 0.75));
      }

      drawStructure(ctx, c, id, 128, y - up, 0.92, t, { faces: false });

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 18, true);
      ctx.fillText(BY_ID[id].name, 160, y - up - 9);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText(BY_ID[id].note, 160, y - up + 13);

      // after a try, a wrong card says which rank it really belongs in
      if (truth && !ok) {
        const r = truth[id];
        pill(ctx, c, `true ${r}`, LAY.card.x + LAY.card.w - 10, y - up - 22, { bg: c.warning, size: 14, align: 'right' });
      }
      if (s) {
        const k = 1 + 0.05 * Math.sin(t * 6);
        pill(ctx, c, 'lifted', LAY.card.x + LAY.card.w - 10, y - up - 22, { bg: c.accent, size: 14, align: 'right', scale: k });
      }
    }
  }
}

// -- the model the explain scene heats --------------------------------------------

export const BOIL_S = 4.2;      // how long one scripted boil takes
export const SLACK = 60;        // degrees past the boiling point a run ends at
const GAS_MIN = 0.5;            // separation at which the stuff counts as a gas

export class RevealModel {
  constructor() { this.reset(0); }

  reset(i) {
    const sub = SUBSTANCES[clamp(i, 0, SUBSTANCES.length - 1)];
    this.idx = clamp(i, 0, SUBSTANCES.length - 1);
    this.sub = sub;
    this.temp = 20;
    this.goal = 20;
    this.rate = 0;
    this.running = false;
    this.k = this.temp >= sub.bp ? 1 : 0;
    this.boiled = false;
    this.cools = false;
    this.kPrev = null;
    this.crossed = [];
    this.sweeping = false;
    this.sweepNames = false;
  }

  /** Head for the substance's own boiling point, from wherever the box is now. */
  boil() {
    // overshoot the boiling point the way the box is going: up for the hot
    // solids, down for methane, which has to be cooled to condense
    const dir = this.sub.bp >= this.temp ? 1 : -1;
    this.cools = dir < 0;
    this.goal = this.sub.bp + dir * SLACK;
    this.rate = (this.goal - this.temp) / BOIL_S;
    this.running = true;
    this.sweeping = false;
    this.boiled = false;
  }
  /** The closing beats: run the marker up the whole ladder instead. */
  sweep() {
    this.goal = LAD.tMax;
    this.rate = (LAD.tMax - this.temp) / 5.2;
    this.running = true;
    this.sweeping = true;
  }
  /**
   * The learner drags the temperature. That is a jump, not a cool, so the stuff
   * is in its new state at once: k snaps instead of easing, and the run the
   * marker interrupts is abandoned rather than left half finished.
   */
  setTemp(v) {
    this.temp = clamp(Math.round(v / 10) * 10, -250, 3600);
    this.goal = this.temp;
    this.rate = 0;
    this.running = false;
    this.sweeping = false;
    this.k = this.temp >= this.sub.bp ? 1 : 0;
    this.boiled = false;
    this.kPrev = null;
  }

  /**
   * Which of the other four the marker is past right now. Rebuilt from the
   * current temperature every step, never accumulated, so the chips empty again
   * as soon as the marker comes back down the ladder.
   */
  checkCrossings() {
    const now = [];
    for (let i = 0; i < SUBSTANCES.length; i++) {
      const s = SUBSTANCES[i];
      if (s.id === this.sub.id) continue;
      if (this.temp > s.bp) now.push(s.id);
    }
    this.crossed = now;
  }

  get apart() { return this.k; }
  /** Below the melting point it is a solid, between the two points a liquid. */
  get state() {
    if (this.k > 0.82) return 'a gas';
    if (this.k > GAS_MIN) return 'letting go';
    return this.temp < this.sub.mp ? 'a solid' : 'a liquid';
  }
  /** The mark the rising dot is nearest, for the closing beats' readout. */
  nearest() {
    let best = SUBSTANCES[0], bd = 1e9;
    for (const s of SUBSTANCES) {
      const d = Math.abs(s.bp - this.temp);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  step(d) {
    if (this.running) {
      this.temp += this.rate * d;
      if ((this.rate > 0 && this.temp >= this.goal) || (this.rate < 0 && this.temp <= this.goal)) {
        this.temp = this.goal;
        this.running = false;
      }
    }
    const want = this.temp >= this.sub.bp ? 1 : 0;
    this.k += (want - this.k) * Math.min(1, d / 0.9);
    if (Math.abs(want - this.k) < 0.01) this.k = want;
    this.checkCrossings();
    // the resolve: k crossing the gas line, heating it into a gas or cooling a
    // gas until it condenses
    const s = this.k - 0.5;
    if (this.kPrev != null && s !== 0 && Math.sign(s) !== Math.sign(this.kPrev)) this.boiled = true;
    this.kPrev = s;
  }
  busy() { return this.running || Math.abs(this.k - (this.temp >= this.sub.bp ? 1 : 0)) > 0.01; }
}

// -- Kabir's rule, on and off -------------------------------------------------------

/**
 * The what-if. In his rule world a boiling point is just mass: 100 degrees times
 * the mass over 18, which anchors the rule on water. So the rule says methane 89
 * and water 100 (11 apart) and hydrogen sulphide 189, while the measured values
 * are -162, 100 and -60. Both failures are the slide's own numbers.
 */
export const RULE = { k: 100 / 18, anchor: 18 };
export const ruleTemp = (mass) => Math.round(mass * RULE.k);
export const RULE_SET = [
  { id: 'methane', name: 'methane', mass: 16, bp: -162, col: 's1' },
  { id: 'h2s', name: 'hydrogen sulphide', mass: 34, bp: -60, col: 's4' },
  { id: 'water', name: 'water', mass: 18, bp: 100, col: 'water' },
];

/** The what-if's own board: the ladder, the rule marks, the two failures, the pick. */
export const RL = {
  axisX: 352, top: 176, bot: 410, tMin: -200, tMax: 250,
  chipX: 386, numX: 650, massX: 296, rowsY: [208, 272, 336],
  failY: [398, 434], capY: 360, predictY: [424, 462],
};
export const ruleY = (t) => RL.bot - (clamp(t, RL.tMin, RL.tMax) - RL.tMin) * (RL.bot - RL.top) / (RL.tMax - RL.tMin);

export class RuleBoard {
  constructor() { this.reset(); }

  reset() {
    this.mode = 'off';
    this.dialled = false;
    this.pick = null;          // 'methane' or 'h2s': the forced prediction
    this.y = {};               // each mark's current y on the ladder
    this.ty = {};
    for (const s of RULE_SET) {
      this.y[s.id] = ruleY(s.bp);
      this.ty[s.id] = ruleY(s.bp);
    }
    this.ruleY = {};
    this.ruleTy = {};
    for (const s of RULE_SET) {
      this.ruleY[s.id] = ruleY(ruleTemp(s.mass));
      this.ruleTy[s.id] = ruleY(ruleTemp(s.mass));
    }
    this.cy = {};               // the chip's own y, nudged so chips never touch
    this.cty = {};
    this.struck = 0;           // 0..1, the cross-out Kabir makes on the setup beat
    this.showFail = 0;          // 0..1, the two failures after the dial goes on
    this.moving = true;
    this._nudge(true);
  }

  /** Chips are chained down the ladder with a minimum gap, then eased there too. */
  _nudge(snap) {
    const order = RULE_SET.map((s) => ({ id: s.id, y: this.ty[s.id] })).sort((a, b) => a.y - b.y);
    let last = -1e9;
    for (const e of order) {
      const y = Math.max(e.y, last + 30);
      last = y;
      this.cty[e.id] = y;
      if (snap) this.cy[e.id] = y;
    }
  }

  setMode(m) {
    this.mode = m;
    this.dialled = true;
    for (const s of RULE_SET) {
      // the solid marker goes to the world the dial is on; the hollow ring
      // stays in the other one, so both are always on screen
      this.ty[s.id] = ruleY(m === 'on' ? ruleTemp(s.mass) : s.bp);
      this.ruleTy[s.id] = ruleY(m === 'on' ? s.bp : ruleTemp(s.mass));
    }
    this._nudge(false);
  }

  predict(which) { if (this.pick == null) this.pick = which; }

  step(d) {
    let moving = false;
    for (const s of RULE_SET) {
      if (Math.abs(this.y[s.id] - this.ty[s.id]) > 0.4) { this.y[s.id] += (this.ty[s.id] - this.y[s.id]) * Math.min(1, d * 8); moving = true; }
      else this.y[s.id] = this.ty[s.id];
      if (Math.abs(this.ruleY[s.id] - this.ruleTy[s.id]) > 0.4) { this.ruleY[s.id] += (this.ruleTy[s.id] - this.ruleY[s.id]) * Math.min(1, d * 8); moving = true; }
      else this.ruleY[s.id] = this.ruleTy[s.id];
      if (Math.abs(this.cy[s.id] - this.cty[s.id]) > 0.4) { this.cy[s.id] += (this.cty[s.id] - this.cy[s.id]) * Math.min(1, d * 8); moving = true; }
      else this.cy[s.id] = this.cty[s.id];
    }
    if (this.struck < 1) { this.struck = Math.min(1, this.struck + d / 1.1); moving = true; }
    if (this.mode === 'on' && this.showFail < 1) { this.showFail = Math.min(1, this.showFail + d / 0.8); moving = true; }
    this.moving = moving;
  }
  busy() { return this.moving; }
}

// -- the ladder the masses hang from ------------------------------------------------

/** The five marks, top of the ladder first, with the nudge that keeps chips apart. */
export function ladderMarks(yOf, subs = SUBSTANCES, gap = 30) {
  const sorted = [...subs].sort((a, b) => b.bp - a.bp);
  const out = [];
  let last = -1e9;
  for (const s of sorted) {
    let cy = yOf(s.bp);
    if (cy - last < gap) cy = last + gap;
    last = cy;
    out.push({ sub: s, y: cy, tick: yOf(s.bp) });
  }
  return out;
}

export { clamp, W, H };
