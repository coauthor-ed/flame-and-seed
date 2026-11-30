/**
 * SexChromKit - L08-03-04 ("X and Y"): the one set of parts behind all three
 * SexChromosomeScene presets. The twenty-third pair at true relative size, the
 * karyotype strip of all twenty-three pairs with the rest greyed, the gamete
 * bubbles, the Punnett square, the child with a face, and the meiosis model
 * with its line-up checkpoint. No scene class lives here.
 *
 * THE MODEL. One parent cell is shown with ONE pair inside it, the pair the
 * lesson is about; the other twenty-two pairs stay in the karyotype strip, greyed.
 * The run is four phases and takes about five seconds:
 *
 *   copy   every member of the pair gains a sister copy, joined at the
 *          centromere, so a member is drawn as two rods side by side.
 *   line   the pair lines up in the middle and the line-up checkpoint closes
 *          around it: the cut waits until every chromosome is on threads.
 *   pull   the two members walk to opposite ends, one to each pole.
 *   fly    the four gametes come off and fly into the tray on the right.
 *
 * NONDISJUNCTION. With the checkpoint crossed out the pair does not part at the
 * line-up: both members walk to the SAME pole, so the cell that gets them makes
 * a gamete carrying one of each member, and the empty cell makes gametes with
 * none. The four gametes are then:
 *
 *   normal        one, one, one, one        (XX gives four X; XY gives two X, two Y)
 *   failed pair   two, two, none, none      (X and Y travel together: XXY; none: XO)
 *
 * That conserves the pair's four copies and it is the reading the slide gives
 * ("both members go to one side ... a gamete then carries two of that chromosome
 * or none"), so the child is 47 chromosomes with three of the pair, or 45 with one.
 *
 * NUMBERS. Human: 23 pairs, 46 chromosomes, a gamete with 23. X is 156 million
 * letters and Y 57 million, so X is drawn 2.7 times longer than Y and the Lens
 * card says so. The twenty-first pair is the smallest autosome, and three of it
 * is the one that survives; for the twenty-third pair both XXY and XO live.
 * Colours from theme tokens only.
 */
import {
  W, H, mix, alpha, lighten, darken, font, pill, rr, ellipse, blob, sparkle,
  mulberry32, outBack, drawWall, drawCard, leader, stadium,
} from '../shared/StoryKit.js';
import { drawChrom, drawCell, drawField, drawBench, drawSpindle, drawStepBadge, drawEnvelope } from '../L08-01-03/MitosisKit.js';
import { cytoCol, cytoHi, drawCellFace } from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => (u * u * (3 - 2 * u));

// -- Glyphs as escapes, so this file stays pure ASCII -----------------------------

export const TIMES = String.fromCharCode(215);     // multiplication sign
export const ARROW = String.fromCharCode(8594);    // right arrow
export const TICK = String.fromCharCode(10003);    // tick
export const CROSS = String.fromCharCode(10007);   // cross

// -- The numbers ----------------------------------------------------------------

export const PAIRS = 23;                 // twenty-three pairs
export const NORMAL_GAMETE = 23;         // one of each pair
export const NORMAL_CHILD = 46;          // two of each pair

/**
 * The four members a pair can be made of. X and Y are the twenty-third pair at
 * true relative size; A and B are the two members of the twenty-first pair,
 * which are the same size as each other and much shorter than X.
 */
export const MEMBERS = {
  X: { len: 48, col: (c) => c.s1, label: 'X' },
  Y: { len: 17.5, col: (c) => c.s8, label: 'Y' },
  A: { len: 15, col: (c) => c.s3, label: '21' },
  B: { len: 15, col: (c) => c.s3, label: '21' },
};
export const X_LEN = MEMBERS.X.len;
export const Y_LEN = MEMBERS.Y.len;
/** X against Y, the number the Lens card gives. */
export const XLONG = (X_LEN / Y_LEN).toFixed(1);

const ORD = { 21: 'twenty-first pair', 22: 'twenty-second pair', 23: 'twenty-third pair' };
export const pairName = (n) => ORD[n] || `pair ${n}`;

/** The grey of the twenty-two pairs nobody is talking about. */
export const grey = (c) => mix(c.labelMuted, c.bgDeep, 0.45);
/** The colour of the pair a run is about. */
export const hotCol = (c, m) => MEMBERS[m] ? MEMBERS[m].col(c) : c.s5;

// -- Where everything sits ------------------------------------------------------

/** One layout for all three scenes: karyotype on top, eyepiece left, list right. */
export const LAY = {
  karyo: { x0: 32, y: 56, pitch: 27, rod: 20, hot: 34 },
  cell: { x: 150, y: 258, r: 104 },
  col: { x: 296, w: 368 },
  tray: { y: 220, pitch: 92, n: 4, w: 88, h: 96 },
  kid: { x: 300, y: 300, w: 360, h: 120 },
  kidKar: { x0: 30, y: 456, pitch: 19, rod: 18 },
};
/** The four tray slots, left to right. */
export const trayX = (i) => LAY.col.x + 46 + i * LAY.tray.pitch;

// -- One chromosome -------------------------------------------------------------

/** A member of a pair, one rod, at its true length. */
export function drawMember(ctx, c, x, y, m, o = {}) {
  const M = MEMBERS[m];
  if (!M) return;
  const k = o.k ?? 1;
  drawChrom(ctx, c, x, y, o.col ?? M.col(c), {
    len: M.len * k, w: (o.w ?? 9) * k, cond: 1, ang: o.ang, loose: o.loose,
  });
}

/**
 * A member that has copied its DNA: two sister rods joined at the centromere,
 * which is what a chromosome looks like from the moment it condenses.
 */
export function drawJoined(ctx, c, x, y, m, o = {}) {
  const M = MEMBERS[m];
  if (!M) return;
  const k = o.k ?? 1;
  const w = (o.w ?? 9) * k;
  const g = w * 0.52;
  drawMember(ctx, c, x - g, y, m, { k, w, ang: o.ang });
  drawMember(ctx, c, x + g, y, m, { k, w, ang: o.ang });
  // the centromere band that holds the two sisters together
  ctx.save();
  if (o.ang) { ctx.translate(x, y); ctx.rotate(o.ang); ctx.translate(-x, -y); }
  const col = M.col(c);
  const h = w * 0.62;
  rr(ctx, x - w * 0.62, y - h / 2, w * 1.24, h, h / 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.restore();
}

/** A whole pair: both members side by side, X long and Y short. */
export function drawPair(ctx, c, x, y, ms, o = {}) {
  const k = o.k ?? 1;
  const w = (o.w ?? 9) * k;
  let px = x;
  for (const m of ms) {
    drawMember(ctx, c, px, y, m, { k, w });
    px += w * 1.6;
  }
  return px - x - w * 1.6;
}

// -- The karyotype strip --------------------------------------------------------

/**
 * All twenty-three pairs, the twenty-two nobody is talking about in grey, and
 * the pair in hand in colour with the number of copies it came out with.
 * o: { x, y, pitch, rod, hot (pair number or 0), ms (its members), copies, t }
 */
export function drawKaryotype(ctx, c, o) {
  const { x, y, pitch } = o;
  const rod = o.rod ?? 20;
  const greyCol = grey(c);
  for (let n = 1; n <= PAIRS; n++) {
    const cx = x + (n - 1) * pitch + pitch / 2;
    if (n === o.hot) continue;
    // a grey pair: two equal short rods, both members the same size
    for (const s of [-1, 1]) {
      rr(ctx, cx + s * 4 - 2.5, y - rod / 2 + 2, 6, rod + 3, 3);
      ctx.fillStyle = darken(greyCol, 0.3); ctx.fill();
      rr(ctx, cx + s * 4 - 2.5, y - rod / 2, 6, rod, 3);
      ctx.fillStyle = greyCol; ctx.fill();
    }
  }
  if (!o.hot) return;
  const cx = x + (o.hot - 1) * pitch + pitch / 2;
  const ms = o.ms && o.ms.length ? o.ms : ['A'];
  const copies = o.copies ?? ms.length;
  const k = o.hotK ?? 1;
  // the members that fit across the slot: two, or three when a copy is extra
  const list = [];
  for (let i = 0; i < copies; i++) list.push(ms[Math.min(i, ms.length - 1)]);
  const w = Math.min(9, Math.max(4, (pitch - 8) / copies - 2));
  list.forEach((m, i) => {
    const dx = (i - (copies - 1) / 2) * (w + 3);
    drawMember(ctx, c, cx + dx, y, m, { k, w });
  });
  // the extra copy gets a ring round it, so the count is the story and the
  // member keeps its own colour
  if (copies > 2) {
    const dx = (copies - 1 - (copies - 1) / 2) * (w + 3);
    ctx.beginPath();
    ctx.arc(cx + dx, y, Math.max(11, MEMBERS[list[copies - 1]].len * k * 0.42), 0, TAU);
    ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  // the pair's number under it, so the count is the story
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(o.hot), cx, y + (o.rod ?? 20) * 0.5 + 24);
}

// -- A gamete -------------------------------------------------------------------

/**
 * One gamete: a soft bubble with the copies of the pair it carries inside.
 * o: { x, y, r, rods (member ids), ms, sel, dim, label, k, none }
 */
export function drawGamete(ctx, c, x, y, o = {}) {
  const r = o.r ?? 27;
  const col = cytoCol(c);
  const sc = o.sc ?? 1;
  if (sc !== 1) { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); }
  if (o.alpha != null) { ctx.save(); ctx.globalAlpha *= o.alpha; }
  if (o.dim) { ctx.save(); ctx.globalAlpha *= 0.45; }
  // cushion, body, highlight
  ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = alpha(cytoHi(c), 0.55); ctx.fill();
  const rods = o.rods || [];
  const k = o.k ?? 0.5;
  const w = rods.length > 1 ? 5 : 6.5;
  if (rods.length === 0) {
    // the empty half of a failed meiosis: a dashed rim and a dash inside
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(x, y, r - 7, 0, TAU);
    ctx.strokeStyle = grey(c); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
    ctx.strokeStyle = grey(c); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    rods.forEach((m, i) => {
      const dx = (i - (rods.length - 1) / 2) * (w + 3.5);
      drawMember(ctx, c, x + dx, y, m, { k, w: w / k });
    });
  }
  if (o.sel || o.ring) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU);
    ctx.strokeStyle = o.ring || c.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  if (o.dim) ctx.restore();
  if (o.alpha != null) ctx.restore();
  if (sc !== 1) ctx.restore();
  return { x, y, r };
}

/** The label a gamete's chip carries: 'X', 'X + Y', 'none'. */
export const gameteLabel = (rods) => (rods.length ? rods.map((m) => MEMBERS[m].label).join(' + ') : 'none');
/** How many copies of the pair this gamete carries. */
export const gameteCopies = (rods) => rods.length;

// -- A child --------------------------------------------------------------------

const SKIN = (c) => lighten(mix(c.flame, c.warning, 0.4), 0.34);
const HAIR = (c) => darken(mix(c.flame, c.waste, 0.5), 0.72);

/**
 * A child: head, tuft, swaddle, and a face. mood: 'ok' | 'think' | 'flat'.
 * The face is what says how the child is doing; the pair beside it says why.
 */
export function drawBaby(ctx, c, x, y, s, o = {}) {
  const sk = SKIN(c);
  const sw = o.swatch || c.s3;
  const mood = o.mood || 'ok';
  // swaddle: a rounded body under the head, with a cushion and a highlight
  blob(ctx, x, y + s * 1.05, s * 1.12, s * 0.72, 7, 0.03, 0.6);
  ctx.fillStyle = darken(sw, 0.32); ctx.fill();
  blob(ctx, x, y + s, s * 1.1, s * 0.7, 7, 0.03, 0.6);
  ctx.fillStyle = sw; ctx.fill();
  ellipse(ctx, x - s * 0.4, y + s * 0.82, s * 0.42, s * 0.2, -0.4);
  ctx.fillStyle = alpha(lighten(sw, 0.5), 0.7); ctx.fill();
  // head
  ctx.beginPath(); ctx.arc(x, y + s * 0.06, s * 0.92, 0, TAU);
  ctx.fillStyle = darken(sk, 0.28); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, s * 0.92, 0, TAU);
  ctx.fillStyle = sk; ctx.fill();
  // tuft of hair
  ctx.beginPath();
  ctx.moveTo(x - s * 0.55, y - s * 0.5);
  ctx.quadraticCurveTo(x - s * 0.1, y - s * 1.15, x + s * 0.45, y - s * 0.55);
  ctx.quadraticCurveTo(x, y - s * 0.72, x - s * 0.55, y - s * 0.5);
  ctx.fillStyle = HAIR(c); ctx.fill();
  ellipse(ctx, x - s * 0.36, y - s * 0.42, s * 0.28, s * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(sk, 0.6), 0.7); ctx.fill();
  // eyes, with a sparkle
  const blink = Math.sin((o.t ?? 0) * 1.2 + (o.ph ?? 0)) > 0.965 ? 0.14 : 1;
  for (const k of [-1, 1]) {
    ellipse(ctx, x + k * s * 0.34, y - s * 0.04, s * 0.26, s * 0.28 * blink);
    ctx.fillStyle = lighten(c.glass, 0.94); ctx.fill();
    if (blink > 0.5) {
      ellipse(ctx, x + k * s * 0.34, y - s * 0.02, s * 0.13, s * 0.15 * blink);
      ctx.fillStyle = darken(HAIR(c), 0.3); ctx.fill();
      ellipse(ctx, x + k * s * 0.34 - s * 0.05, y - s * 0.08, s * 0.05, s * 0.05);
      ctx.fillStyle = lighten(c.glass, 0.94); ctx.fill();
    }
  }
  // mouth: a smile, a small flat line, or a small o
  ctx.strokeStyle = darken(sk, 0.6);
  ctx.lineWidth = Math.max(2, s * 0.075);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'ok') ctx.arc(x, y + s * 0.14, s * 0.28, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'flat') { ctx.moveTo(x - s * 0.2, y + s * 0.3); ctx.lineTo(x + s * 0.2, y + s * 0.3); }
  else ctx.arc(x, y + s * 0.26, s * 0.12, 0, TAU);
  ctx.stroke();
  for (const k of [-1, 1]) {
    ellipse(ctx, x + k * s * 0.58, y + s * 0.16, s * 0.17, s * 0.1);
    ctx.fillStyle = alpha(mix(sk, c.s6, 0.7), 0.45); ctx.fill();
  }
}

/**
 * The cell's face, wherever the scene wants it: a soft blob of cytoplasm with
 * MitosisKit's expression on it. mood: 'full' | 'grip' | 'hunt'.
 */
export function drawCellMood(ctx, c, x, y, s, mood, t) {
  blob(ctx, x, y, s * 1.5, s * 1.15, 7, 0.04, 0.4 + t * 0.2);
  ctx.fillStyle = alpha(cytoHi(c), 0.6);
  ctx.fill();
  drawCellFace(ctx, c, x, y, s, mood, t);
}

/** A switch: a track with a knob. on colours the track and throws it right. */
export function drawSwitch(ctx, c, x, y, w, h, on) {
  const col = on ? c.good : mix(c.labelMuted, c.bgDeep, 0.3);
  stadium(ctx, x, y + 3, w, h);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  stadium(ctx, x, y, w, h);
  ctx.fillStyle = col; ctx.fill();
  const r = h * 0.36;
  const kx = on ? x + w - r * 2 - 4 : x + r * 2 + 4;
  ctx.beginPath(); ctx.arc(kx, y + h / 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(kx, y + h / 2, r - 2.5, 0, TAU);
  ctx.fillStyle = c.bgDeep; ctx.fill();
}

/** A small solid arrow head, for the flow on the last beat. */
export function arrowMark(ctx, c, x, y, col, s = 1) {
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 9 * s);
  ctx.lineTo(x + 9 * s, y);
  ctx.lineTo(x - 9 * s, y + 9 * s);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

// -- The Punnett square ---------------------------------------------------------

/**
 * The square: the mother's gametes across the top, the father's down the side.
 * The caller draws the two axis chips above it (squares are label-free in
 * here, so the two gametes at the top and the two at the side read by their
 * own shape and colour).
 * o: { x, y, cw, ch, headW, headH, top, side, cells: [[..],[..]], sel, t }
 *   top/side: { rods }   cells: { label, read, bg }
 */
export function drawSquare(ctx, c, o) {
  const { x, y, cw, ch, headW, headH } = o;
  const gx = x + headW, gy = y + headH;
  // the mother's two gametes across the top
  for (let j = 0; j < 2; j++) {
    drawGamete(ctx, c, gx + cw * (j + 0.5), y + headH / 2, { rods: o.top[j].rods, r: 21, k: 0.5 });
  }
  // the father's two down the side
  for (let i = 0; i < 2; i++) {
    drawGamete(ctx, c, x + headW / 2, gy + ch * (i + 0.5), { rods: o.side[i].rods, r: 21, k: 0.5 });
  }
  // the four boxes
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const cell = o.cells[i][j];
      const cx = gx + cw * j, cy = gy + ch * i;
      const sel = o.sel === i * 2 + j;
      const sc = cell.read ? 1 : 0.88;
      ctx.save();
      ctx.translate(cx + cw / 2, cy + ch / 2);
      ctx.scale(sc, sc);
      ctx.translate(-(cx + cw / 2), -(cy + ch / 2));
      rr(ctx, cx + 3, cy + 3, cw - 6, ch - 6, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.32); ctx.fill();
      rr(ctx, cx, cy, cw - 3, ch - 3, 10);
      ctx.fillStyle = cell.read ? mix(c.bgSurface, c.good, 0.22) : c.bgSurface; ctx.fill();
      ctx.strokeStyle = sel ? c.accent : alpha(c.stroke, 0.9);
      ctx.lineWidth = sel ? 3 : 2;
      ctx.stroke();
      drawBaby(ctx, c, cx + cw / 2 - 6, cy + ch * 0.3, 27, { mood: cell.read ? 'ok' : 'think', t: o.t, ph: i + j, swatch: cell.bg });
      pill(ctx, c, cell.label, cx + cw / 2, cy + ch - 22, { bg: cell.bg, size: 16 });
      ctx.restore();
      if (cell.read) drawStepBadge(ctx, c, cx + cw - 20, cy + 18, true);
    }
  }
  // the grid lines
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.strokeRect(gx, gy, cw * 2, ch * 2);
  ctx.beginPath();
  ctx.moveTo(gx + cw, gy); ctx.lineTo(gx + cw, gy + ch * 2);
  ctx.moveTo(gx, gy + ch); ctx.lineTo(gx + cw * 2, gy + ch);
  ctx.stroke();
  ctx.restore();
}

/** Which box of a 2x2 square a tap landed in, or -1. */
export function squareAt(o, p) {
  const gx = o.x + o.headW, gy = o.y + o.headH;
  const j = Math.floor((p.x - gx) / o.cw), i = Math.floor((p.y - gy) / o.ch);
  if (i < 0 || i > 1 || j < 0 || j > 1) return -1;
  if (p.x < gx || p.x > gx + o.cw * 2 || p.y < gy || p.y > gy + o.ch * 2) return -1;
  return i * 2 + j;
}

// -- The line-up checkpoint -----------------------------------------------------

/**
 * The checkpoint that holds the cut: a ring that closes around the lined-up
 * pair. With the dial off it is drawn broken, with a cross on it.
 * o: { x, y, r, u (0..1 closing), off }
 */
export function drawCheckpoint(ctx, c, x, y, r, u, off) {
  const col = off ? c.bad : c.good;
  ctx.save();
  ctx.lineCap = 'round';
  if (off) {
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = alpha(col, 0.75); ctx.lineWidth = 3; ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = col; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.34, y - r * 0.34); ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34); ctx.lineTo(x - r * 0.34, y + r * 0.34);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const a0 = -Math.PI / 2;
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a0 + TAU * clamp01(u));
  ctx.strokeStyle = col; ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a0 + TAU * clamp01(u) * 0.5, true);
  ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

/**
 * The other chromosomes in the cell, small and grey: a stand-in for the twenty
 * that are not in hand. They sit in a ring inside the nucleus and never move.
 */
export const REST = [
  { a: -0.52, b: 0.30, r: 0.20 }, { a: 0.30, b: -0.34, r: 0.24 },
  { a: 0.56, b: 0.22, r: 0.17 }, { a: -0.20, b: 0.52, r: 0.22 },
  { a: 0.06, b: -0.10, r: 0.26 }, { a: -0.62, b: -0.22, r: 0.19 },
];

export function drawRestPairs(ctx, c, cell, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.a ?? 1;
  const greyCol = grey(c);
  const R = cell.r * 0.40;
  for (let i = 0; i < REST.length; i++) {
    const p = REST[i];
    const x = cell.x + Math.cos(p.a) * R * 1.5;
    const y = cell.y + Math.sin(p.a) * R * 1.1 + (p.b * cell.r * 0.22);
    const w = 4.2, h = 11 + p.r * 16;
    for (const s2 of [-1, 1]) {
      rr(ctx, x + s2 * 4 - w / 2, y - h / 2 + 2, w, h + 3, w / 2);
      ctx.fillStyle = darken(greyCol, 0.3); ctx.fill();
      rr(ctx, x + s2 * 4 - w / 2, y - h / 2, w, h, w / 2);
      ctx.fillStyle = greyCol; ctx.fill();
    }
  }
  ctx.restore();
}

// -- The cell, running ----------------------------------------------------------

/**
 * The one cell with the one pair inside it: the cell wall, its face, the
 * threads, the pair, and the line-up checkpoint closing over it. o: { phase }
 */
export function drawRun(ctx, c, run, cell, t) {
  run.bind(cell);
  drawCell(ctx, c, cell.x, cell.y, cell.r, cell.r, { t, ph: 0.4 });
  const l = run.prog(1), q = run.prog(2);
  // the nucleus, whole at first, open by the time the pair is lined up
  const env = clamp01(1 - l * 1.1);
  drawRestPairs(ctx, c, cell, { a: 1 - l * 0.45 });
  if (env > 0.04) drawEnvelope(ctx, c, cell.x, cell.y, cell.r * 0.72, env);
  if (run.i >= 1) {
    const items = [run.a, run.b].map((m, i) => {
      const s = run.seat(m);
      return { x: s.x, y: s.y, out: q, sides: 0, ph: 0.2 + i * 0.5 };
    });
    drawSpindle(ctx, c, cell.x, cell.y, cell.r * 0.58, items, t);
  }
  for (let i = 0; i < 2; i++) {
    const m = run.member(i), s = run.seat(i);
    if (s.on > 0.02) drawJoined(ctx, c, s.x, s.y, m, { k: 0.82 });
    else drawMember(ctx, c, s.x, s.y, m, { k: 0.82, w: 9 });
  }
  // the checkpoint: it closes over the pair at the line-up and holds the cut
  if (l > 0.08) {
    const fade = run.i > 2 ? 0.5 : 1;
    ctx.save();
    ctx.globalAlpha *= fade;
    drawCheckpoint(ctx, c, cell.x, cell.y, 36, ease(l), run.ndj);
    ctx.restore();
  }
  if (run.ndj && run.i >= 3) {
    const ex = cell.x + cell.r * 0.56;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(ex, cell.y, 16, 0, TAU);
    ctx.strokeStyle = c.bad; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
  drawCellMood(ctx, c, cell.x, cell.y + cell.r * 0.56, 22,
    run.ndj ? (run.busy ? 'hunt' : 'grip') : 'full', t);
}

// -- The model ------------------------------------------------------------------

export const PHASES = [
  { id: 'copy', dur: 1.0, chip: 'copy the DNA' },
  { id: 'line', dur: 1.3, chip: 'line up in the middle' },
  { id: 'pull', dur: 1.5, chip: 'pull to both ends' },
  { id: 'fly', dur: 1.2, chip: 'the four gametes' },
];
export const RUN_S = PHASES.reduce((a, p) => a + p.dur, 0);

/**
 * One meiosis of one pair. start({a, b, ndj}) plays the four phases;
 * step(d) returns the id of the phase that just ended. prog(i) gives 0..1 for
 * any phase, so the scene can draw the run at any moment, including at a beat
 * it was mounted straight into.
 */
export class MeiosisRun {
  constructor() { this.reset(); }

  reset(o = {}) {
    this.a = o.a ?? 'X';
    this.b = o.b ?? 'X';
    this.ndj = !!o.ndj;
    this.i = 0;
    this.t = 0;
    this.busy = false;
    this.over = false;
    // _c is the cell geometry drawRun() binds on every frame before reading it;
    // clearing it here keeps it from being state carried across a beat change.
    this._c = null;
  }

  start(o = {}) {
    this.reset(o);
    this.busy = true;
  }

  get phase() { return PHASES[Math.min(this.i, PHASES.length - 1)]; }
  get chip() { return this.busy ? this.phase.chip : 'gametes ready'; }

  /** 0..1 through phase i, whatever phase the run is in now. */
  prog(i) {
    if (i < this.i) return 1;
    if (i > this.i) return 0;
    return clamp01(this.t / PHASES[i].dur);
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    if (this.t < PHASES[this.i].dur) return null;
    this.t = 0;
    const id = PHASES[this.i].id;
    this.i++;
    if (this.i >= PHASES.length) { this.i = PHASES.length - 1; this.busy = false; this.over = true; }
    return id;
  }

  /**
   * The four gametes this meiosis makes, in tray order: two from the cell on
   * the left, two from the cell on the right. rods is a list of member ids.
   */
  gametes() {
    const { a, b } = this;
    if (!this.ndj) {
      return [
        { rods: [a], src: 0 }, { rods: [a], src: 0 },
        { rods: [b], src: 1 }, { rods: [b], src: 1 },
      ];
    }
    return [
      { rods: [a, b], src: 0 }, { rods: [a, b], src: 0 },
      { rods: [], src: 1 }, { rods: [], src: 1 },
    ];
  }

  /** 0..1 of how far gamete i has flown from the cell to its tray slot. */
  fly(i) {
    if (this.over) return 1;
    if (this.i < 3) return 0;
    const u = clamp01((this.t - i * 0.13) / 0.6);
    return u <= 0 ? 0 : outBack(u);
  }

  /** The scene tells the run which cell it is drawing in, once, every frame. */
  bind(cell) { this._c = cell; }

  /** Member 0 is a, member 1 is b. They are told apart by index, never by
   *  name: a pair of XX has two members with the same name. */
  member(i) { return i === 0 ? this.a : this.b; }

  _side(i) { return i === 0 ? -1 : 1; }

  _home(i) {
    const s = this._side(i);
    return { x: this._c.x + s * this._c.r * 0.42, y: this._c.y - s * this._c.r * 0.34 };
  }

  _mid(i) {
    const s = this._side(i);
    return { x: this._c.x + s * 16, y: this._c.y };
  }

  /** Where member i ends up. With the pair failing to part, both go to one end. */
  _end(i) {
    const end = this.ndj ? -1 : this._side(i);
    const off = this.ndj ? this._side(i) * 14 : 0;
    return { x: this._c.x + end * this._c.r * 0.56 + off, y: this._c.y };
  }

  /** Where member i sits right now, and how far its copy step has gone. */
  seat(i) {
    const l = this.prog(1), q = this.prog(2);
    const h = this._home(i), mi = this._mid(i), e = this._end(i);
    return {
      x: lerp(lerp(h.x, mi.x, ease(l)), e.x, ease(q)),
      y: lerp(lerp(h.y, mi.y, ease(l)), e.y, ease(q)),
      on: this.prog(0),
    };
  }

  /** Where gamete i leaves the cell from, before it flies to its tray slot. */
  flyStart(i, slotY) {
    const g = this.gametes()[i];
    return {
      x: this._c.x + (g.src === 0 ? -1 : 1) * this._c.r * 0.58,
      y: lerp(this._c.y, slotY, 0.08) + (i % 2 ? 24 : -24),
    };
  }
}
