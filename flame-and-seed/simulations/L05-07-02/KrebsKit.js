/**
 * KrebsKit - the shared world of the CarbonTracker family (V.5 L07, the carbon
 * tracker): the matrix of the cell with the eight-enzyme wheel standing in it,
 * the carbons riding the ring (the two of an acetyl-CoA tagged red), the pair
 * that leaves each turn as carbon dioxide, the buckets and the other carrier
 * the electrons fill, the coin, the acetyl waiting on its handle, and the
 * turn-by-turn log. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The matrix panel is ROOM,
 * the wheel is at WHEEL, the acetyl feed and the log are on the left, the tally
 * of what one turn makes is on the right, the breath is at BREATH, and the
 * numbers sit on the strip below (the strip MitoKit already draws, so this
 * lesson and the last one read the same).
 *
 * Model numbers (the scene's own, and the ones the slide gives):
 *   one turn = 8 steps round 8 enzymes; the acetyl joins on step 0
 *   per turn: 2 carbon dioxide, 3 buckets (NADH), 1 other carrier (FAD), 1 coin
 *   the two carbons of a fresh acetyl-CoA leave as gas on turn 2 and turn 3
 *   the wheel starts every turn holding a four-carbon acceptor: 4 unlabelled
 *   per glucose (2 turns of the wheel): 4 coins made of about 30, 10 buckets
 *   and 2 other carriers, worth about 28
 *   the four-carbon that leaves a turn is symmetric, so the carbons in it are
 *   spread round the ring: an unlabelled one is stripped while any are left,
 *   then one labelled carbon per turn
 */
import {
  rr, ellipse, blob, font, pill, popAt, leader, mix, lighten, darken, alpha,
  drawCard, drawWall, outBack, mulberry32,
} from '../shared/StoryKit.js';
import { drawCarbon, drawBucket, drawCoA, drawStrip } from '../L05-07-01/MitoKit.js';

const TAU = Math.PI * 2;

// -- Layout -------------------------------------------------------------------

export const ROOM = { x: 14, y: 26, w: 652, h: 372 };
export const WHEEL = { x: 340, y: 206, r: 78, cogRing: 108, cog: 15, n: 8 };
export const ANG0 = -Math.PI / 2;                 // step 0 sits at the top of the ring
export const STEP_A = TAU / WHEEL.n;               // 45 degrees, one enzyme
export const CARBON_R = 12;
export const CHUTE = { x: 96, y: 118 };           // the acetyl waiting on its handle
export const LOG = { x: 22, y: 170, w: 176, h: 224 };
export const TALLY = { x: 490, y: 40, w: 176, h: 200 };
export const BREATH = { x: 580, y: 330, r: 30 };
export const PILE = { x: 116, y: 330 };           // where acetyl-CoA piles up

export const GLUCOSE_COINS = 30;                   // per glucose, the usual "about thirty"
export const GLUCOSE_COINS_MADE = 4;               // 2 from glycolysis, 2 from the wheel
export const GLUCOSE_BUCKETS = 10;                 // NADH, made before and by the wheel
export const GLUCOSE_FADS = 2;                     // the other carriers, the wheel's alone
// 10 buckets at 2.5 and 2 other carriers at 1.5: about 28, with the 4 already
// made, about 32, which the course rounds to "about thirty" throughout
export const GLUCOSE_CARRIER_COINS = 28;

/**
 * What each of the eight steps does. co2: how many carbons leave there.
 * The order is the real one, so the cogs can be named at any time: join
 * (citrate synthase), aconitase makes nothing, then the two decarboxylations
 * (each a carbon out and a bucket filled), then the coin (succinyl-CoA
 * synthetase), then the other carrier (succinate DH), then fumarase, which
 * makes nothing, then the last bucket (malate DH). Totals per turn: 3 NADH,
 * 1 FAD, 1 coin, 2 CO2.
 */
export const EVENTS = {
  0: { join: true },
  1: {},
  2: { co2: 1, nadh: 1 },
  3: { co2: 1, nadh: 1 },
  4: { coin: 1 },
  5: { fad: 1 },
  6: {},
  7: { nadh: 1 },
};

export const STEP_S = 0.3;          // one step of the wheel
export const JOIN_S = 0.55;         // an acetyl piece flying onto the ring
export const FLY_S = 0.9;           // the first, labelled, piece crossing the matrix
export const CO2_S = 1.15;          // a carbon dioxide crossing to the breath
export const ELECTRON_S = 0.7;      // a pair of electrons reaching a bucket
export const COIN_S = 0.6;          // a coin popping out of the wheel

// the what-if run: one minute of the cell, eight acetyl pieces, in about nine seconds
export const ARRIVALS = 8;
export const ARRIVAL_S = 1.15;

/** A point on the ring of carbons, at an angle. */
export function onRing(a, r = WHEEL.r) {
  return { x: WHEEL.x + Math.cos(a) * r, y: WHEEL.y + Math.sin(a) * r };
}
/** The angle the leading carbon sits at on a step. The wheel turns anticlockwise. */
export function stepAngle(step) {
  return ANG0 - step * STEP_A;
}
/** Where the i-th carbon of the queue rides, on a step: the queue trails behind. */
export function carbonAt(step, i, r = WHEEL.r) {
  return onRing(stepAngle(step) + i * STEP_A, r);
}
function along(p, q, u) {
  const e = Math.max(0, Math.min(1, u));
  return { x: p.x + (q.x - p.x) * e, y: p.y + (q.y - p.y) * e };
}

// -- The matrix ---------------------------------------------------------------

/** The matrix of the cell: a warm panel with a cushion, a rim and drifting motes. */
export function drawMatrix(ctx, c, t, o = {}) {
  const r = ROOM;
  rr(ctx, r.x, r.y + 5, r.w, r.h, 16);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  // a soft warm pool in the middle, where the wheel stands: nested blobs so
  // the edge never reads as one hard shape
  ctx.save();
  for (let i = 0; i < 3; i++) {
    blob(ctx, WHEEL.x, WHEEL.y, 244 - i * 44, 172 - i * 32, 8, 0.08, t * 0.4 + i * 1.1);
    ctx.fillStyle = alpha(c.warning, 0.05);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 22; i++) {
    const a = t * 0.22 + i * 1.9;
    const x = r.x + 40 + ((i * 137) % (r.w - 80)) + Math.sin(a) * 6;
    const y = r.y + 30 + ((i * 83) % (r.h - 60)) + Math.cos(a * 0.8) * 6;
    const k = 0.5 + 0.5 * Math.sin(t * 0.9 + i);
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3) * 0.8, 0, TAU);
    ctx.fillStyle = alpha(c.warning, 0.18 + 0.22 * k);
    ctx.fill();
  }
  if (o.tag !== false) pill(ctx, c, o.room || 'the matrix', r.x + 18, r.y + 22, { bg: c.labelMuted, size: 14, align: 'left' });
}

// -- The wheel ----------------------------------------------------------------

/** A cog: eight teeth, a hub, a cushion and a face. Only the teeth turn. */
export function drawEnzyme(ctx, c, x, y, r, ang, o = {}) {
  const col = o.dim ? mix(c.s5, c.bgSurface, 0.55) : c.s5;
  const teeth = 8;
  const path = (dx, dy) => {
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = ang + (i / teeth) * TAU;
      const st = TAU / teeth;
      const pts = [[0.06, 0.78], [0.2, 1], [0.42, 1], [0.56, 0.78]];
      for (const [f, k] of pts) {
        const px = x + dx + Math.cos(a0 + st * f) * r * k;
        const py = y + dy + Math.sin(a0 + st * f) * r * k;
        if (i === 0 && f === 0.06) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  path(0, 4);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  path(0, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.36, 0, TAU);
  ctx.fillStyle = mix(col, c.bgDeep, 0.32);
  ctx.fill();
  ellipse(ctx, x - r * 0.36, y - r * 0.34, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  if (o.ghost) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 0.5, y + r * 0.5);
    ctx.moveTo(x + r * 0.5, y - r * 0.5); ctx.lineTo(x - r * 0.5, y + r * 0.5);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    face(ctx, c, x, y + r * 0.05, r * 0.5, o.mood || 'ok', o.t || 0);
  }
  ctx.restore();
}

/** Two eyes with a sparkle and a mouth. */
export function face(ctx, c, x, y, r, mood, t) {
  const ink = darken(c.bgDeep, 0.05);
  const blink = Math.sin(t * 1.1 + x * 0.05) > 0.96 ? 0.15 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.44, y - r * 0.1, r * 0.26, r * 0.3 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * r * 0.44 + r * 0.08, y - r * 0.06, r * 0.13, r * 0.16 * blink);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.18, r * 0.46, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (mood === 'work') ctx.arc(x, y + r * 0.7, r * 0.44, 1.18 * Math.PI, 1.82 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + r * 0.86, r * 0.4, 1.2 * Math.PI, 1.8 * Math.PI);
  else ctx.arc(x, y + r * 0.34, r * 0.38, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The eight enzymes on their track. o: { dim, mood, t, spin, label } */
export function drawRing(ctx, c, spin = 0, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.cogRing, 0, TAU);
  ctx.strokeStyle = alpha(c.s5, o.dim ? 0.3 : 0.5);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 9]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  for (let i = 0; i < WHEEL.n; i++) {
    const a = stepAngle(i);
    const p = onRing(a, WHEEL.cogRing);
    const lit = o.lit === i;
    if (lit) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, WHEEL.cog + 8, 0, TAU);
      ctx.fillStyle = alpha(c.accent, 0.25);
      ctx.fill();
    }
    drawEnzyme(ctx, c, p.x, p.y, WHEEL.cog, spin + i * 0.4, { dim: o.dim, mood: o.mood, t: o.t, ghost: o.ghost });
  }
}

/** The jaws below the ring, where carbon leaves as gas. */
export function drawGate(ctx, c, o = {}) {
  const p = onRing(Math.PI / 2, WHEEL.cogRing + 28);
  const col = o.dim ? mix(c.warning, c.bgSurface, 0.55) : c.warning;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the dark mouth
  rr(ctx, p.x - 15, p.y - 12, 30, 24, 8);
  ctx.fillStyle = mix(c.bgDeep, c.warning, 0.15);
  ctx.fill();
  // two lips that part for the carbon
  for (const s of [-1, 1]) {
    rr(ctx, p.x + s * 9 - 7, p.y - 17, 14, 20, 6);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, p.x + s * 9 - 7, p.y - 20, 14, 20, 6);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, p.x + s * 9 - 3, p.y - 14, 3.5, 2, -0.4);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  // a short pipe carrying the gas away
  rr(ctx, p.x - 5, p.y + 8, 10, 14, 5);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.restore();
  return p;
}

// -- The carbons --------------------------------------------------------------

export function carbonCol(c, red) { return red ? c.s6 : c.s2; }

/** A chain of n carbons on the ring, joined by a bar that follows the arc. */
export function drawChain(ctx, c, step, n, redMask, o = {}) {
  if (n <= 0) return;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (n > 1) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = carbonAt(step, i);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = alpha(darken(c.s5, 0.05), 0.85);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  for (let i = 0; i < n; i++) {
    const p = carbonAt(step, i);
    const r = CARBON_R * (o.head && i === 0 ? 1.12 : 1);
    drawCarbon(ctx, c, p.x, p.y, r, carbonCol(c, redMask[i]), { t: o.t || 0 });
  }
  ctx.restore();
}

/** A two-carbon acetyl piece: two discs and the bar between them. */
export function drawAcetyl(ctx, c, x, y, s, red, o = {}) {
  const r = CARBON_R * s;
  const gap = r * 2.25;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.face) {
    ctx.beginPath();
    ctx.arc(x - gap / 2 + 2, y + 2.5, r, 0, TAU);
    ctx.fillStyle = darken(carbonCol(c, red), 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + gap / 2 + 2, y + 2.5, r, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x - gap / 2, y);
  ctx.lineTo(x + gap / 2, y);
  ctx.strokeStyle = alpha(darken(c.s5, 0.1), 0.8);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawCarbon(ctx, c, x - gap / 2, y, r, carbonCol(c, red), { t: o.t || 0 });
  drawCarbon(ctx, c, x + gap / 2, y, r, carbonCol(c, red), { t: o.t || 0 });
  ctx.restore();
}

/** Carbon dioxide: the carbon keeps the colour it had on the wheel. */
export function drawCo2(ctx, c, x, y, s, red, o = {}) {
  const r = 6.2 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCarbon(ctx, c, x - 13 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x + 13 * s, y, r, c.glass, {});
  drawCarbon(ctx, c, x, y, r * 1.12, carbonCol(c, red), { face: true, mood: o.mood || 'happy', t: o.t || 0 });
  ctx.restore();
}

/** The waiting piece: a handle with the acetyl on its hook. */
export function drawWaiting(ctx, c, o = {}) {
  const red = o.red === true;
  const at = o.at || { x: CHUTE.x, y: CHUTE.y };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawCoA(ctx, c, at.x, at.y, o.swing ?? 1, { alpha: o.alpha });
  if (o.piece !== false) {
    const bob = Math.sin((o.t || 0) * 2.2) * 2;
    drawAcetyl(ctx, c, at.x + 2, at.y - 16 + bob, 0.9, red, { t: o.t || 0 });
  }
  ctx.restore();
}

/** The mouth the acetyl pieces come in through. */
export function drawChute(ctx, c, t) {
  const p = CHUTE;
  rr(ctx, p.x - 46, p.y - 26, 14, 52, 7);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  rr(ctx, p.x - 48, p.y - 28, 14, 52, 7);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ellipse(ctx, p.x - 41, p.y - 20, 3, 8, 0);
  ctx.fillStyle = lighten(c.s5, 0.5);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.6 + i / 3) % 1);
    ctx.globalAlpha = 0.5 * (1 - u);
    ctx.beginPath();
    ctx.arc(p.x - 20 - u * 22, p.y + 16 + u * 8, 3, 0, TAU);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// -- The carriers, the coin and the breath -------------------------------------

/** The other carrier: a small pouch with two hydrogen beads riding on it. */
export function drawFad(ctx, c, x, y, fill, o = {}) {
  const col = fill > 0.5 ? c.s4 : mix(c.s4, c.bgSurface, 0.55);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.s != 1) { ctx.translate(x, y); ctx.scale(o.s, o.s); ctx.translate(-x, -y); }
  ctx.beginPath();
  ctx.arc(x + 2, y + 3, 13, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4, y - 5, 5, 2.6, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (let i = 0; i < 2; i++) {
    const bx = x - 9 + i * 9, by = y - 12 - (i ? 0 : 4);
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, 5, 0, TAU);
    ctx.fillStyle = darken(c.warning, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, TAU);
    ctx.fillStyle = fill > 0.5 ? c.warning : mix(c.warning, c.bgSurface, 0.55);
    ctx.fill();
  }
  if (o.face) face(ctx, c, x, y + 1, 6, fill > 0.5 ? 'happy' : 'ok', o.t || 0);
  ctx.restore();
}

/** The coin the wheel makes directly: a packet with three phosphate dots. */
export function drawCoin(ctx, c, x, y, o = {}) {
  const col = o.dim ? mix(c.s1, c.bgSurface, 0.55) : c.s1;
  const s = o.s ?? 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (s !== 1) { ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  rr(ctx, x - 14, y - 11, 28, 23, 9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - 14, y - 14, 28, 23, 9);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 5, y - 9, 6, 3, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x - 6 + i * 6, y - 2, 3, 0, TAU);
    ctx.fillStyle = o.dim ? mix(c.warning, c.bgSurface, 0.55) : c.warning;
    ctx.fill();
  }
  ctx.restore();
}

/** The breath: the cloud the carbon dioxide drifts into. */
export function drawBreath(ctx, c, t, o = {}) {
  const b = BREATH;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // a cloud: three lobes over a flat base, with a cushion under the whole thing
  const lobe = (dx, dy, rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(b.x + dx, b.y + dy + 3, rx, ry, 0, 0, TAU);
    ctx.fillStyle = darken(c.glass, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(b.x + dx, b.y + dy, rx, ry, 0, 0, TAU);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.18);
    ctx.fill();
  };
  lobe(0, b.r * 0.34, b.r * 0.95, b.r * 0.42);
  lobe(-b.r * 0.5, b.r * 0.18, b.r * 0.55, b.r * 0.5);
  lobe(b.r * 0.5, b.r * 0.2, b.r * 0.5, b.r * 0.46);
  lobe(0, -b.r * 0.18, b.r * 0.62, b.r * 0.56);
  ellipse(ctx, b.x - b.r * 0.28, b.y - b.r * 0.1, b.r * 0.3, b.r * 0.16, -0.4);
  ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.7);
  ctx.fill();
  if (o.full) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.5 + (i / 3) * TAU;
      drawCo2(ctx, c, b.x + Math.cos(a) * 13, b.y + Math.sin(a) * 9, 0.6, false, { t });
    }
  }
  ctx.restore();
}

/** Where a carbon dioxide flying to the breath lands. */
export function breathPoint(i) {
  return { x: BREATH.x - 10 + i * 13, y: BREATH.y + (i ? 5 : -6) };
}

// -- The cards ----------------------------------------------------------------

/** The log of turns: one row per completed turn, newest at the bottom. */
export function drawLog(ctx, c, rows, o = {}) {
  drawCard(ctx, c, LOG.x, LOG.y, LOG.w, LOG.h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('the turns', LOG.x + 16, LOG.y + 24);
  const shown = rows.slice(-4);
  if (!shown.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.fillText(o.empty || 'none yet', LOG.x + 16, LOG.y + 70);
  }
  shown.forEach((r, i) => {
    const y = LOG.y + 56 + i * 38;
    const hit = o.hit === r.turn;
    if (hit) {
      rr(ctx, LOG.x + 8, y - 15, LOG.w - 16, 30, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.22);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(LOG.x + 22, y, 5.5, 0, TAU);
    ctx.fillStyle = r.red ? c.s6 : alpha(c.labelMuted, 0.55);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(`turn ${r.turn}`, LOG.x + 36, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.fillText(r.red ? `${r.red} red` : 'none', LOG.x + LOG.w - 16, y);
    ctx.beginPath();
    ctx.moveTo(LOG.x + 14, y + 19);
    ctx.lineTo(LOG.x + LOG.w - 14, y + 19);
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  const ly = LOG.y + LOG.h - 34;
  ctx.beginPath();
  ctx.arc(LOG.x + 20, ly, 5.5, 0, TAU);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('labelled one left', LOG.x + 32, ly + 1);
}

/** What one turn makes: three buckets, the other carrier and the coin. */
export function drawTally(ctx, c, o = {}) {
  const T = TALLY;
  drawCard(ctx, c, T.x, T.y, T.w, T.h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('one turn makes', T.x + 16, T.y + 24);
  for (let i = 0; i < 3; i++) {
    const on = o.nadh > i;
    drawBucket(ctx, c, T.x + 36 + i * 52, T.y + 84, on ? 1 : 0, { dim: !on, t: o.t || 0 });
    if (on) {
      ctx.beginPath();
      ctx.arc(T.x + 36 + i * 52 + 13, T.y + 68, 4, 0, TAU);
      ctx.fillStyle = c.s3;
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = o.nadh ? c.label : c.labelMuted;
  ctx.font = font(c, 800, 15);
  ctx.fillText('3 buckets', T.x + 88, T.y + 130);
  drawFad(ctx, c, T.x + 44, T.y + 168, o.fad ? 1 : 0, { t: o.t || 0 });
  drawCoin(ctx, c, T.x + 116, T.y + 166, { dim: !o.coin, t: o.t || 0 });
  ctx.fillStyle = o.fad ? c.label : c.labelMuted;
  ctx.font = font(c, 800, 15);
  ctx.fillText('carrier', T.x + 44, T.y + 192);
  ctx.fillStyle = o.coin ? c.label : c.labelMuted;
  ctx.fillText('coin', T.x + 116, T.y + 192);
}

/** The count so far per glucose: the coins made, and the full carriers waiting. */
export function drawGlucoseCount(ctx, c, o = {}) {
  const y0 = 398, h = 102;
  drawCard(ctx, c, 22, y0, 318, h);
  drawCard(ctx, c, 352, y0, 314, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.fillText('coins made', 38, y0 + 20);
  ctx.fillText(`${GLUCOSE_BUCKETS} buckets, ${GLUCOSE_FADS} others`, 368, y0 + 20);
  // thirty coins, four of them made
  for (let i = 0; i < GLUCOSE_COINS; i++) {
    const cx = 48 + (i % 15) * 19;
    const cy = y0 + 50 + Math.floor(i / 15) * 24;
    const on = i < GLUCOSE_COINS_MADE;
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, TAU);
    ctx.fillStyle = on ? c.s1 : mix(c.bgSurface, c.labelMuted, 0.4);
    ctx.fill();
    if (on) {
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 2.2, 0, TAU);
      ctx.fillStyle = lighten(c.s1, 0.55);
      ctx.fill();
    }
  }
  // the ten full buckets in one row, then the two other carriers, and what
  // the whole set is worth once the staircase has emptied it
  for (let i = 0; i < GLUCOSE_BUCKETS; i++) {
    const bx = 372 + i * 22;
    ctx.save();
    ctx.translate(bx, y0 + 72);
    ctx.scale(0.55, 0.55);
    drawBucket(ctx, c, 0, 0, 1, {});
    ctx.restore();
  }
  for (let i = 0; i < GLUCOSE_FADS; i++) {
    const fx = 606 + i * 28;
    ctx.save();
    ctx.translate(fx, y0 + 74);
    ctx.scale(0.55, 0.55);
    drawFad(ctx, c, 0, 0, 1, { s: 1 });
    ctx.restore();
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = c.good;
  ctx.font = font(c, 800, 20, true);
  ctx.fillText(`4 of about ${GLUCOSE_COINS}`, 324, y0 + 20);
  pill(ctx, c, `= the ${GLUCOSE_CARRIER_COINS}`, 598, y0 + 20, { bg: c.s3, size: 15 });
}

/** Where the i-th waiting piece of the heap sits, so the count and the heap agree. */
export function pileAt(i) {
  return { x: 56 + (i % 3) * 44, y: 288 + Math.floor(i / 3) * 30 };
}
/** The heap of acetyl-CoA that has nothing to attach to: up to nine, then a count. */
export function drawPile(ctx, c, n, t) {
  const shown = Math.min(n, 9);
  const rnd = mulberry32(31);          // a heap, not a grid: the same jitter every frame
  const jit = Array.from({ length: 9 }, () => [rnd() * 14 - 7, rnd() * 8 - 4, rnd() * 0.5 - 0.25]);
  for (let i = 0; i < shown; i++) {
    const p = pileAt(i);
    const [dx, dy, rot] = jit[i];
    const wob = Math.sin(t * 1.6 + i * 2.1) * 1.2;
    ctx.save();
    ctx.translate(p.x + dx + wob, p.y + dy);
    ctx.rotate(rot);
    drawAcetyl(ctx, c, 0, 0, 0.72, false, { t });
    ctx.restore();
  }
  if (n > 9) {
    pill(ctx, c, `+${n - 9} more`, 116, 372, { bg: c.warning, size: 14 });
  }
}

/** A tick or a cross, drawn: the display font has no tick or cross glyph. */
export function mark(ctx, c, x, y, ok) {
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - 4.5, y + 0.5);
    ctx.lineTo(x - 1.2, y + 4);
    ctx.lineTo(x + 4.5, y - 4);
  } else {
    ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4);
  }
  ctx.stroke();
  ctx.restore();
}

// -- The model ----------------------------------------------------------------

const old = () => ({ red: false, n: -1, gen: 0 });
const tracked = (n, gen) => ({ red: true, n, gen });

export class Wheel {
  constructor() { this.reset(); }

  reset(o = {}) {
    this.q = o.q ?? [old(), old(), old(), old()];
    this.at = 0;              // which of the eight enzymes the chain is at
    this.turn = 0;
    this.ang = 0;               // drawn angle of the chain, eased toward the step
    this.t = 0;                 // the scene clock inside the model
    this.anim = null;           // { kind, t, dur, ... }
    this.co2 = [];              // carbons in flight to the breath
    this.electrons = [];        // pairs in flight to a bucket
    this.coins = [];            // coins popping out
    this.log = [];              // one row per completed turn
    this.outs = [];             // { turn, n, gen } for every labelled carbon that left
    this.nCo2 = 0; this.nNadh = 0; this.nFad = 0; this.nCoin = 0;
    this.turnNadh = 0; this.turnFad = 0; this.turnCoin = 0; this.turnRed = 0;
    this.made = { nadh: 0, fad: 0, coin: 0 };   // what the last finished turn made
    this.fed = false;           // an acetyl has been handed on at least once
    this.waiting = o.waiting ?? true;    // a piece is on the handle
    this.waitRed = o.waitRed ?? true;    // ... and it is the labelled one
    this.speed = 1;             // >1 runs the same turn faster
    this.origin = null;         // where the piece on the handle sits
    this.gen = 1;               // which acetyl is the one being tracked
    this.tracked = 1;
    this.script = [];
    this.mood = 'ok';
    this.lit = -1;              // the enzyme the chain is at
    return this;
  }

  /** A piece is still sitting on the handle, waiting to be taken. */
  get onHandle() { return this.waiting && this.anim?.kind !== 'fly'; }
  /** True while something that matters is still moving. */
  get busy() {
    return !!this.anim || this.co2.length > 0 || this.electrons.length > 0
      || this.coins.length > 0 || this.script.length > 0;
  }
  /** The carbon at the head of the queue, or null. */
  get head() { return this.q[0] || null; }
  get onWheel() { return this.q.length; }
  /** How many labelled carbons have left as gas. */
  get redsOut() { return this.outs.length; }

  /** Run whole turns with no animation: the state a beat lands on directly. */
  fastForward(turns) {
    for (let k = 0; k < turns; k++) {
      this.q.push(...(k === 0 ? [tracked(0, this.gen), tracked(1, this.gen)] : [old(), old()]));
      this.fed = true;
      for (let s = 1; s <= WHEEL.n; s++) { this.at = s; this._event(); }
    }
    this.co2 = []; this.electrons = []; this.coins = [];
    this.anim = null;
    this.mood = 'ok';
    this.lit = -1;
    return this;
  }

  /** Put the labelled piece on the handle and send it across. */
  feed() {
    if (!this.waiting || this.anim) return false;
    this.anim = { kind: 'fly', t: 0, dur: FLY_S, red: this.waitRed };
    this.waiting = false;
    return true;
  }

  /** Advance the wheel by one step, if nothing else is moving. */
  stepOnce() {
    if (this.anim) return false;
    this.anim = { kind: 'step', t: 0, dur: STEP_S, from: this.ang, to: this.ang + STEP_A };
    this.ang += STEP_A;
    this.at += 1;
    return true;
  }

  /** Queue a script: [['feed'], ['turns', n], ['wait', s]]. */
  play(list) { this.script = list.map(([k, n]) => ({ k, n: n ?? 0 })); }

  advance(d) {
    this.t += d;
    this._script(d);
    this._anim(d);
    this._fly(d);
  }

  _script(d) {
    while (this.script.length && !this.anim) {
      const it = this.script[0];
      if (it.k === 'feed') {
        if (!this.waiting) { this.script.shift(); continue; }
        this.feed();
        this.script.shift();
      } else if (it.k === 'step') {
        if (!this.stepOnce()) break;
        it.n -= 1;
        if (it.n <= 0) this.script.shift();
      } else if (it.k === 'wait') {
        it.t = (it.t || 0) + d;
        if (it.t >= it.n) this.script.shift();
      } else this.script.shift();
    }
  }

  _anim(d) {
    const a = this.anim;
    if (!a) return;
    a.t += d * this.speed;
    if (a.t < a.dur) return;
    this.anim = null;
    if (a.kind === 'fly') this._join(a.red);
    else if (a.kind === 'step') this._event();
    else if (a.kind === 'join') { this.q.push(...a.cells); this.lit = 0; }
  }

  /** The piece lands on the ring: two carbons at the back of the queue. */
  _join(red) {
    const cells = red
      ? [tracked(0, this.gen), tracked(1, this.gen)]
      : [old(), old()];
    if (red) this.tracked = this.gen; else this.gen += 1;
    this.waiting = false;
    this.anim = { kind: 'join', t: 0, dur: JOIN_S, cells, red };
    this.fed = true;
    this.mood = 'work';
  }

  /** What one step of the wheel does. */
  _event() {
    const e = EVENTS[this.at] || {};
    this.lit = this.at;
    for (let i = 0; i < (e.co2 || 0); i++) {
      const cell = this.q.shift();
      if (!cell) break;
      const p = carbonAt(this.ang / STEP_A, 0);
      this.co2.push({ x: p.x, y: p.y, t: 0, red: cell.red, to: breathPoint(i) });
      this.nCo2 += 1;
      if (cell.red) {
        this.turnRed += 1;
        this.outs.push({ turn: this.turn + 1, n: cell.n, gen: cell.gen });
      }
    }
    if (e.nadh) { this.turnNadh += e.nadh; this.nNadh += e.nadh; this._electrons(e.nadh); }
    if (e.fad) { this.turnFad += 1; this.nFad += 1; this._electrons(1, 1); }
    if (e.coin) {
      this.turnCoin += 1; this.nCoin += 1;
      const p = onRing(this.ang / STEP_A + 0.5, WHEEL.r - 4);
      this.coins.push({ x: p.x, y: p.y, t: 0, to: { x: TALLY.x + 128, y: TALLY.y + 150 } });
    }
    if (this.at >= WHEEL.n) this._endTurn();
  }

  _endTurn() {
    this.turn += 1;
    this.at = 0;
    this.log.push({ turn: this.turn, red: this.turnRed, co2: 2 });
    this.made = { nadh: this.turnNadh, fad: this.turnFad, coin: this.turnCoin };
    this.turnRed = 0;
    this.turnNadh = 0; this.turnFad = 0; this.turnCoin = 0;
    this.q = spread(this.q);
    // the next acetyl is on the handle, and flies itself on: the wheel is fed
    // from outside, so a turn always starts with six carbons on the ring
    this.waiting = true;
    this.waitRed = false;
    this.anim = { kind: 'fly', t: 0, dur: FLY_S * 0.6, red: false };
  }

  _electrons(n, toFad = 0) {
    for (let i = 0; i < n; i++) {
      const p = carbonAt(this.ang / STEP_A, 0);
      const to = toFad
        ? { x: TALLY.x + 48, y: TALLY.y + 152 }
        : { x: TALLY.x + 40 + (this.turnNadh - n + i) * 48, y: TALLY.y + 66 };
      this.electrons.push({ x: p.x, y: p.y, t: -i * 0.08, to });
    }
  }

  _fly(d) {
    const k = d * this.speed;
    for (const f of this.co2) f.t += k;
    this.co2 = this.co2.filter((f) => f.t < CO2_S);
    for (const f of this.electrons) f.t += k;
    this.electrons = this.electrons.filter((f) => f.t < ELECTRON_S);
    for (const f of this.coins) f.t += k;
    this.coins = this.coins.filter((f) => f.t < COIN_S);
  }

  /** The turn a labelled carbon of the tracked acetyl left on, or 0. */
  leftOnTracked(n) { return this.leftOnTurn(this.tracked, n); }
  /** The turn a labelled carbon of one acetyl left on, or 0. */
  leftOnTurn(gen, n) {
    const row = this.outs.find((r) => r.n === n && r.gen === gen);
    return row ? row.turn : 0;
  }

  // -- drawing ---------------------------------------------------------------

  /**
   * The whole rig. o: { showGate, waiting, tally, log, breath, dim }
   */
  draw(ctx, c, t, o = {}) {
    drawRing(ctx, c, this.ang * 0.5 + (o.idleSpin || 0), {
      dim: o.dim, mood: o.mood || this.mood, t, lit: this.lit,
    });
    if (o.showGate !== false) drawGate(ctx, c, { dim: o.dim });
    drawChain(ctx, c, this.ang / STEP_A, this.q.length, this.q.map((k) => k.red), { t });
    this._drawFlights(ctx, c, t);
    if (this.anim?.kind === 'fly') {
      const p = this.flyPos();
      drawAcetyl(ctx, c, p.x, p.y, 0.95, this.anim.red, { t });
    }
  }

  /** Where the piece on the handle is, part way across the matrix. */
  flyPos() {
    const a = this.anim;
    const u = a && a.kind === 'fly' ? Math.max(0, Math.min(1, a.t / a.dur)) : 1;
    const from = this.origin || { x: CHUTE.x + 2, y: CHUTE.y - 16 };
    const back = carbonAt(0, this.q.length + 1);
    const e = outBack(u);
    return {
      x: from.x + (back.x - from.x) * e,
      y: from.y + (back.y - from.y) * e - Math.sin(u * Math.PI) * 76,
    };
  }

  _drawFlights(ctx, c, t) {
    for (const f of this.co2) {
      const u = Math.max(0, Math.min(1, f.t / CO2_S));
      // the gas dips under the wheel and rises into the breath
      const mid = { x: (f.x + f.to.x) / 2, y: Math.max(f.y, f.to.y) + 58 };
      const p = along(along(f, mid, u), along(mid, f.to, u), u);
      drawCo2(ctx, c, p.x, p.y, 0.95 - 0.3 * u, f.red, { alpha: u > 0.8 ? (1 - u) * 5 : 1, t });
    }
    for (const f of this.electrons) {
      if (f.t < 0) continue;
      const u = Math.min(1, f.t / ELECTRON_S);
      const e = along(f, f.to, u);
      ctx.beginPath();
      ctx.arc(e.x - 2, e.y - Math.sin(u * Math.PI) * 16, 4, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e.x + 2, e.y - Math.sin(u * Math.PI) * 16 + 3, 4, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
    }
    for (const f of this.coins) {
      const u = Math.min(1, f.t / COIN_S);
      const e = along(f, f.to, outBack(u));
      drawCoin(ctx, c, e.x, e.y, { s: 0.7 + 0.3 * u, alpha: u > 0.85 ? (1 - u) * 6 : 1 });
    }
  }
}

/** Spread the carbons of the symmetric four-carbon round the ring. */
function spread(list) {
  const olds = list.filter((k) => !k.red);
  const news = list.filter((k) => k.red);
  if (!olds.length) return news;
  const head = [olds.shift()];
  head.push(news.length ? news.shift() : olds.shift());
  const rest = [];
  while (olds.length || news.length) {
    if (olds.length) rest.push(olds.shift());
    if (news.length) rest.push(news.shift());
  }
  return [...head, ...rest];
}

/** The four read-outs along the bottom, on the strip MitoKit already draws. */
export { drawBucket, drawStrip };
