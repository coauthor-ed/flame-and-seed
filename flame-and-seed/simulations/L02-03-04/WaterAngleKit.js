/**
 * WaterAngleKit - one dial, three consequences: the model and the drawings behind
 * every scene in L02-03-04 (the "straight water" hinge).
 *
 * The whole lesson runs on a single number, the H-O-H angle. Everything the panels
 * show is computed from it, so the three readouts can never disagree:
 *
 *   pol   = cos(angle/2) / cos(52)      1 at 104 degrees, 0 at 180
 *   hbonds = 4 * pol^2                  4.0 -> 0.0 on a four-link scale of how hard
 *                                       the molecules hold each other. At 180 the
 *                                       O-H bonds and lone pairs remain; only the
 *                                       net polarity is gone, so the hold is weak
 *                                       (methane-like), not none (Q-03a).
 *   boil  = -161 + 261 * pol^2          100 degrees C -> -161 degrees C
 *   drops = 4 + 27 * pol^2              31 -> 4 drops on the one-rupee coin
 *
 * cos(angle/2) is not a guess: the two bond dipoles are symmetric about the
 * bisector, so they add to 2 * bond * cos(angle/2). At 180 they cancel exactly.
 * The end points are the slide's own numbers; the values between them are this
 * scene's interpolation (flagged in the log).
 *
 * WHY -161 AND NOT -80. Straight water has no permanent dipole left, so the only
 * thing holding one molecule to another is London dispersion. The nearest real
 * molecule with no dipole, ten electrons and almost the same mass is methane,
 * and methane boils at -161.5 degrees C. Carbon dioxide is also linear and
 * non-polar, but at 44 g/mol and 22 electrons it is nearly three times as
 * polarisable, and its -78.5 degrees C says nothing about an 18 g/mol molecule.
 * Methane is the analogue that matches; the lesson's number is methane's.
 *
 * Also here: the three-panel bench layout, the molecule with its two bond arrows
 * and its net arrow, the coin with its dome, the tumbler, the globe, the
 * thermometer, and tick/cross drawn as strokes (a \u2713 glyph is tofu without the
 * course font).
 *
 * Not a scene: no class extends anything here.
 */
import {
  W, H, rr, pill, font, ellipse, blob, mix, alpha, darken, lighten, drawWall, drawShelf, drawCard, leader,
} from '../shared/StoryKit.js';
import { atomCol } from '../shared/TugKit.js';

export const ANGLE_MIN = 104;
export const ANGLE_MAX = 180;
export const BEND = ANGLE_MAX - ANGLE_MIN;   // 76 degrees: the slide's own number
export const COS52 = Math.cos((52 * Math.PI) / 180);

// -- The model ----------------------------------------------------------------

/** How much of the bond pull survives the shape, 1 at 104 degrees, 0 at 180. */
export function netPolarity(deg) {
  const p = Math.cos((deg * Math.PI) / 360) / COS52;
  return Math.max(0, Math.min(1, p));
}

/** The shared driver: one number behind all three readouts. */
export function cohesion(deg) {
  const p = netPolarity(deg);
  return p * p;
}

/** How hard the molecules hold each other, 4 (four hydrogen bonds) down to 0 (a weak, methane-like hold). */
export function hbonds(deg) { return 4 * cohesion(deg); }

/** The straight-water end of the boiling-point scale: methane's -161.5, rounded. */
export const BOIL_FLAT = -161;

/** Boiling point in degrees C. */
export function boilPoint(deg) { return Math.round(BOIL_FLAT + (100 - BOIL_FLAT) * cohesion(deg)); }

/** Where the boiling point sits on the thermometer, 0 at the flat end, 1 at 100. */
export function boilFrac(deg) { return (boilPoint(deg) - BOIL_FLAT) / (100 - BOIL_FLAT); }

/** Drops of this water that stand on the one-rupee coin. */
export function coinDrops(deg) { return Math.round(4 + 27 * cohesion(deg)); }

/** How much of the globe is still sea, 0..1. */
export function seaFraction(deg) { return cohesion(deg); }

/** Straight below this net pull the salt is left alone. */
export const SALT_MIN_POL = 0.1;

/** Seconds to dissolve a pinch of salt at this angle, or null if it never does. */
export function saltSeconds(deg) {
  const p = netPolarity(deg);
  if (p < SALT_MIN_POL) return null;
  return Math.max(0.4, Math.min(7, 0.4 + 2.2 * (1 / p - 1)));
}

export const SALT_OK = 0.5;      // pinch: about half a spoon
export const SALT_FALL = 0.45;   // the crystal's fall into the glass
// The salt test is a glass of water kept on purpose, so its level is held at a
// third whatever the sea is doing. A dry crystal would fail to dissolve for the
// wrong reason - no water in the glass, not no charged corners on the molecule.
export const SALT_LEVEL = 0.34;

/** The three predictions of s02, and how each one is checked at 180 degrees. */
export const PREDICTIONS = ['bigger', 'same', 'smaller'];

// -- The bench layout (StraightWaterScene) -------------------------------------

export const LAY = {
  a: { x: 16, y: 48, w: 318, h: 264 },
  b: { x: 16, y: 324, w: 318, h: 180 },
  c: { x: 346, y: 48, w: 318, h: 456 },
  headY: 72,
  mol: { x: 175, y: 180, len: 88, rO: 28, rH: 16 },
  coin: { x: 88, y: 452, rx: 46, ry: 13 },
  glass: { x: 272, top: 392, w: 72, h: 70 },
  globe: { x: 505, y: 200, r: 76 },
  thermo: { x: 620, top: 142, h: 128 },
  card: { x: 378, y: 322, w: 254, h: 174 },
  caption: { x: 505, y: 300 },
  state: { x: 175, y: 264 },
  stops: { x: 175, y: 296 },
};

/** The warm kitchen wall and the bench the three panels stand on. */
export function drawBench(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 8, 672, 508);
}

/** A panel card with its two header chips. right may be null. */
export function panelHead(ctx, c, box, name, right) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, name, box.x + 12, box.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
  if (right) return pill(ctx, c, right, box.x + box.w - 12, box.y + 24, { bg: c.accent, size: 15, align: 'right' });
  return null;
}

// -- The molecule panel ---------------------------------------------------------

/**
 * An atom as a character: cushion, body, highlight, eyes that squint under
 * strain, a mouth, and a name chip in a colour that reads in both themes.
 * This is drawAtomChar's recipe with two changes this lesson needs: the name
 * chip's colour is ours (drawAtomChar uses the atom's own colour, a near white
 * for hydrogen, which is unreadable on a light card), and the name can be left
 * off. o: { col, strain 0..1, mood, name, nameBg, dy }
 */
export function drawAtomFace(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.s6;
  const strain = o.strain ?? 0;
  const ink = darken(col, 0.8);
  const bob = Math.sin(t * 1.6 + (o.ph ?? 0)) * 1.2;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12 + bob, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.35, y - r * 0.42 + bob, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const s of [-1, 1]) {
    if (strain > 0.5) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.44, y - r * 0.14 + bob);
      ctx.lineTo(x + s * r * 0.2, y - r * 0.02 + bob);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * r * 0.3, y - r * 0.06 + bob, r * 0.1, r * 0.14);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (o.mood === 'sad') ctx.arc(x, y + r * 0.46 + bob, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + r * 0.22 + bob, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  if (o.name) pill(ctx, c, o.name, x, y + r + 22, { bg: o.nameBg ?? col, size: 14 });
}

/** A bond arrow from a hydrogen toward the oxygen, along the bond. */
function bondArrow(ctx, c, x0, y0, x1, y1, len, head) {
  // len is the bond length; head is the arrowhead size.
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const ex = x1 - ux * head, ey = y1 - uy * head;
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = Math.max(2.5, Math.min(4, len * 0.045));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex - uy * head * 0.5, ey + ux * head * 0.5);
  ctx.lineTo(ex + uy * head * 0.5, ey - ux * head * 0.5);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.restore();
  return { ux, uy, len };
}

/** Where the two hydrogens sit for an angle (degrees), O at (x, y). */
export function hPositions(x, y, deg, len) {
  const h = (deg * Math.PI) / 360;
  return [
    { x: x - Math.sin(h) * len, y: y - Math.cos(h) * len },
    { x: x + Math.sin(h) * len, y: y - Math.cos(h) * len },
  ];
}

/**
 * The molecule at a given angle: two bond arrows, the net arrow they add up to,
 * the angle arc, and a small partial-charge plate on each atom.
 * o: { t, strain, mood, charges, arrow (0..1 to fade the arrows in) }
 */
export function drawMolecule(ctx, c, x, y, deg, o = {}) {
  const len = o.len ?? LAY.mol.len;
  const t = o.t ?? 0;
  const p = netPolarity(deg);
  const strain = Math.max(0, Math.min(1, 1 - p * 1.25));
  const [h1, h2] = hPositions(x, y, deg, len);
  const rO = o.rO ?? 28, rH = o.rH ?? 16;
  // Bonds: a thick rounded stroke with a dot for the shared pair.
  ctx.save();
  ctx.strokeStyle = darken(mix(c.s6, c.waste, 0.4), 0.2);
  ctx.lineWidth = Math.max(3, Math.min(7, len * 0.075));
  ctx.lineCap = 'round';
  for (const h of [h1, h2]) {
    const dx = h.x - x, dy = h.y - y, d = Math.hypot(dx, dy);
    ctx.beginPath();
    ctx.moveTo(x + (dx / d) * (rO - 4), y + (dy / d) * (rO - 4));
    ctx.lineTo(h.x - (dx / d) * (rH - 3), h.y - (dy / d) * (rH - 3));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + (dx / d) * (len * 0.52), y + (dy / d) * (len * 0.52), Math.max(2.5, len * 0.055), 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
  // The angle arc, with the degree number in a chip under the vertex.
  const half = (deg * Math.PI) / 360;
  const arcR = Math.min(len * 0.24, 30);
  ctx.save();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = Math.max(2, Math.min(3, len * 0.03));
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(x, y, arcR, -Math.PI / 2 - half, -Math.PI / 2 + half);
  ctx.stroke();
  ctx.restore();
  // Atoms, drawn as the course's atom characters. Their own name chip is
  // blanked on purpose: drawAtomChar paints it in the atom's colour, which for
  // hydrogen is a near white and unreadable in the light theme, so the names go
  // on below in a colour that is legible in both.
  const mood = o.mood ?? (p > 0.2 ? 'happy' : 'sad');
  const hCol = mix(c.labelMuted, c.bgDeep, 0.25);
  for (const h of [h1, h2]) {
    drawAtomFace(ctx, c, h.x, h.y, rH, t, { col: hCol, strain, mood, ph: h.x * 0.01, ...(o.labels === false ? {} : { name: 'H', nameBg: c.labelMuted }) });
  }
  drawAtomFace(ctx, c, x, y, rO, t, { col: atomCol(c, 'O'), strain, mood, ...(o.labels === false ? {} : { name: 'O', nameBg: c.s6 }) });
  // Partial charges: the corners the whole lesson turns on. Rounded plates, not
  // discs, so each mark has its own solid plate to sit on.
  if (o.charges !== false) {
    const off = rH + 8;
    const r = Math.max(5, rH * 0.55);
    chargeMark(ctx, c, h1.x - off, h1.y - off * 0.85, r, 1, c.s6);
    chargeMark(ctx, c, h2.x + off, h2.y - off * 0.85, r, 1, c.s6);
    chargeMark(ctx, c, x + rO + off * 0.6, y + off * 0.6, r + 1, -1, c.s1);
  }
  // The two bond arrows, then the net arrow they add up to.
  const fade = o.arrow ?? 1;
  if (fade > 0.05) {
    ctx.save();
    ctx.globalAlpha *= fade;
    for (const h of [h1, h2]) {
      const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
      const sx = h.x + (dx / d) * (rH + 2), sy = h.y + (dy / d) * (rH + 2);
      const ex = x + (dx / d) * -(rO + 12), ey = y + (dy / d) * -(rO + 12);
      bondArrow(ctx, c, sx + (ex - sx) * 0.18, sy + (ey - sy) * 0.18, ex, ey, d, Math.max(6, Math.min(11, len * 0.11)));
    }
    const netLen = 36 * p;
    if (netLen > 3) {
      const top = y - rO - 10 - netLen, bot = y - rO - 5;
      ctx.save();
      ctx.strokeStyle = c.flame;
      ctx.lineWidth = Math.max(3.5, Math.min(6, rO * 0.21));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bot - 8);
      ctx.stroke();
      const hw = Math.max(4, Math.min(7, rO * 0.25));
      ctx.beginPath();
      ctx.moveTo(x, bot);
      ctx.lineTo(x - hw, bot - hw * 1.4);
      ctx.lineTo(x + hw, bot - hw * 1.4);
      ctx.closePath();
      ctx.fillStyle = c.flame;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - rO - 11);
      ctx.lineTo(x, y - rO - 24);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  return { h1, h2, netLen: 38 * p };
}

/** The one-line state of the two arrows, for a chip. */
export function arrowState(p) {
  if (p < 0.08) return 'the arrows cancel';
  if (p < 0.5) return 'a weak net arrow';
  if (p < 0.85) return 'one net arrow';
  return 'a strong net arrow';
}

// -- The kitchen panel ----------------------------------------------------------

/** The one-rupee coin with a dome of drops standing on it. */
export function drawCoin(ctx, c, cx, cy, drops, t) {
  const k = (drops - 4) / 27;
  const rx = LAY.coin.rx, ry = LAY.coin.ry;
  const col = mix(c.labelMuted, c.wood, 0.45);
  ellipse(ctx, cx, cy + 4, rx, ry);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, cx, cy, rx, ry);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx, cy - 1, rx * 0.66, ry * 0.62);
  ctx.fillStyle = darken(col, 0.18);
  ctx.fill();
  ellipse(ctx, cx - rx * 0.3, cy - 3, rx * 0.4, ry * 0.34, -0.2);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  // The dome: a low wide blob whose height is the drop count.
  const h = 5 + 33 * Math.max(0, Math.min(1, k));
  const w = rx * (0.5 + 0.36 * k);
  const base = cy - ry + 1;
  const wat = mix(c.bgSurface, c.water, 0.82);
  ellipse(ctx, cx, base + 2, w, 5);
  ctx.fillStyle = darken(wat, 0.3);
  ctx.fill();
  blob(ctx, cx, base - h * 0.45, w, h * 0.62, 7, 0.05, t * 0.7);
  ctx.fillStyle = wat;
  ctx.fill();
  ellipse(ctx, cx - w * 0.34, base - h * 0.62, w * 0.24, h * 0.18, -0.4);
  ctx.fillStyle = lighten(wat, 0.55);
  ctx.fill();
}

/**
 * A tumbler. o: { level 0..1, salt 'none'|'fall'|'whole'|'mix', mixT 0..1, t }
 * 'mix' is the crystal halfway gone; the ions it leaves drift in the liquid.
 */
export function drawGlass(ctx, c, box, o = {}) {
  const t = o.t ?? 0;
  const { x: cx, top, w, h } = box;
  const bot = top + h;
  const glass = mix(c.bgSurface, c.glass, 0.5);
  // Liquid first, so the glass wall sits over it.
  const level = Math.max(0, Math.min(1, o.level ?? 0.6));
  if (level > 0.02) {
    const lh = (h - 10) * level;
    const wat = o.salt === 'mix' || o.salt === 'none' ? mix(c.bgSurface, c.water, 0.82) : mix(c.bgSurface, c.water, 0.66);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 4, bot - lh);
    ctx.lineTo(cx + w / 2 - 4, bot - lh);
    ctx.lineTo(cx + w / 2 - 7, bot - 4);
    ctx.lineTo(cx - w / 2 + 7, bot - 4);
    ctx.closePath();
    ctx.fillStyle = wat;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 5, bot - lh);
    ctx.lineTo(cx + w / 2 - 5, bot - lh);
    ctx.strokeStyle = lighten(wat, 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  if (o.salt === 'mix' && level > 0.12) {
    // Ions loose in the liquid, on fixed offsets so the cloud is the same twice.
    const top = bot - (h - 10) * level;
    const span = Math.max(6, bot - 8 - top - 6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + i * 0.7;
      const ix = cx + Math.cos(a) * (w * 0.28);
      const iy = top + 8 + ((i * 7) % 11) / 11 * span;
      chargeMark(ctx, c, ix, iy, 7, i % 2 ? -1 : 1, i % 2 ? c.s1 : c.s6, true);
    }
  }
  if (o.salt === 'whole' || o.salt === 'mix') {
    const g = o.salt === 'mix' ? 1 - Math.max(0, Math.min(1, o.mixT ?? 0)) : 1;
    const s = 13 * g;
    if (s > 2) {
      const sx = cx + (o.salt === 'mix' ? (1 - g) * 10 : 0);
      const sy = bot - 9 - (o.salt === 'mix' ? (1 - g) * 16 : 0);
      rr(ctx, sx - s, sy - s, s * 2, s * 2, 4);
      ctx.fillStyle = darken(mix(c.bgSurface, c.label, 0.6), 0.35);
      ctx.fill();
      rr(ctx, sx - s, sy - s - 3, s * 2, s * 2, 4);
      ctx.fillStyle = mix(c.bgSurface, c.label, 0.6);
      ctx.fill();
      rr(ctx, sx - s * 0.5, sy - s * 0.75, s * 0.5, s * 0.5, 2);
      ctx.fillStyle = lighten(mix(c.bgSurface, c.label, 0.6), 0.5);
      ctx.fill();
    }
  }
  if (o.salt === 'fall') {
    const s = 13;
    ctx.beginPath();
    ctx.arc(cx, o.fallY ?? top - 14, s, 0, Math.PI * 2);
    ctx.fillStyle = darken(mix(c.bgSurface, c.label, 0.6), 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, (o.fallY ?? top - 14) - 3, s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.6);
    ctx.fill();
  }
  // The glass: a flat fill, a cushion and a highlight stripe.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx + w / 2, top);
  ctx.lineTo(cx + w / 2 - 7, bot - 4);
  ctx.lineTo(cx - w / 2 + 7, bot - 4);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, 0.12);
  ctx.fill();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 9, top + 8);
  ctx.lineTo(cx - w / 2 + 13, bot - 14);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, cx, top, w / 2, 6);
  ctx.fillStyle = alpha(c.glass, 0.2);
  ctx.fill();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

// -- The world panel -------------------------------------------------------------

/** The globe: land, a sea level that falls with the angle, and a face. */
export function drawGlobe(ctx, c, cx, cy, r, sea, t) {
  const land = mix(c.wood, c.waste, 0.42);
  ctx.beginPath();
  ctx.arc(cx, cy + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(land, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = land;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
  ctx.clip();
  // Sea: everything below the level, opaque so text on it stays readable.
  const top = cy + r - 2 * r * 0.92 * Math.max(0, Math.min(1, sea));
  if (sea > 0.004) {
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.78);
    ctx.fillRect(cx - r, top, r * 2, r * 2);
    ctx.beginPath();
    ctx.moveTo(cx - r, top);
    for (let x = -r; x <= r; x += 9) {
      ctx.lineTo(cx + x, top + Math.sin((x + t * 22) * 0.09) * 2);
    }
    ctx.lineTo(cx + r, top + 5);
    ctx.lineTo(cx - r, top + 5);
    ctx.closePath();
    ctx.fillStyle = lighten(mix(c.bgSurface, c.water, 0.78), 0.35);
    ctx.fill();
  }
  // Land: three masses, deliberately uneven, so a full sea still shows some.
  const masses = [
    [-0.58, 0.34, 0.28, 0.16], [0.5, 0.46, 0.3, 0.17], [0.02, 0.78, 0.24, 0.1],
  ];
  for (const [mx, my, mrx, mry] of masses) {
    blob(ctx, cx + r * mx, cy + r * my, r * mrx, r * mry, 7, 0.09, t * 0.4 + mx * 9);
    ctx.fillStyle = darken(land, 0.2);
    ctx.fill();
  }
  ctx.restore();
  // Highlight and rim.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 6, Math.PI * 1.05, Math.PI * 1.45);
  ctx.strokeStyle = alpha(lighten(land, 0.55), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  drawGlobeFace(ctx, c, cx, cy, r, sea, t);
  if (sea < 0.12) {
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.75);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.5 + k / 3 + i * 0.17) % 1;
        ctx.globalAlpha = 0.8 * Math.sin(u * Math.PI);
        const bx = cx + i * r * 0.5, by = cy - r * 0.8 - u * 40;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + 6, by - 6, bx, by - 12);
        ctx.quadraticCurveTo(bx - 6, by - 18, bx, by - 24);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawGlobeFace(ctx, c, cx, cy, r, sea, t) {
  const ink = darken(mix(c.wood, c.waste, 0.2), 0.72);
  const ex = r * 0.34, ey = -r * 0.18;
  const wide = sea < 0.2;
  for (const s of [-1, 1]) {
    const er = r * (wide ? 0.14 : 0.11);
    ellipse(ctx, cx + s * ex, cy + ey, er, er * 1.2);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.85);
    ctx.fill();
    ellipse(ctx, cx + s * ex + er * 0.2, cy + ey + er * 0.2, er * 0.55, er * 0.62);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (sea < 0.2) {
    ctx.ellipse(cx, cy + r * 0.3, r * 0.12, r * 0.14, 0, 0, Math.PI * 2);
  } else if (sea > 0.6) {
    ctx.arc(cx, cy + r * 0.18, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
  } else {
    ctx.moveTo(cx - r * 0.16, cy + r * 0.32);
    ctx.lineTo(cx + r * 0.16, cy + r * 0.32);
  }
  ctx.stroke();
  ctx.restore();
  if (sea < 0.2) {
    ellipse(ctx, cx - r * 0.56, cy + r * 0.22, r * 0.12, r * 0.08);
    ctx.fillStyle = alpha(c.s6, 0.4);
    ctx.fill();
  }
}

/** A thermometer whose column rises with the boiling point. */
export function drawThermo(ctx, c, x, yTop, h, frac) {
  const w = 15;
  const f = Math.max(0, Math.min(1, frac));
  const tube = mix(c.bgSurface, c.label, 0.55);
  ctx.save();
  rr(ctx, x - w / 2, yTop, w, h, w / 2);
  ctx.fillStyle = darken(tube, 0.25);
  ctx.fill();
  rr(ctx, x - w / 2, yTop, w, h, w / 2);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.42);
  ctx.fill();
  const col = mix(c.s1, c.flame, f);
  const fillH = (h - 8) * f;
  rr(ctx, x - w / 2 + 3.5, yTop + h - 4 - fillH, w - 7, fillH + 6, (w - 7) / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yTop + h + 2, 13, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, yTop + h, 13, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 1; i <= 3; i++) {
    const yy = yTop + (h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + 3, yy);
    ctx.lineTo(x + w / 2 + 9, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Four little links: how hard a molecule holds its neighbours, 4 at full, faded when weak. */
export function drawLinks(ctx, c, x0, y, n) {
  for (let i = 0; i < 4; i++) {
    const on = n >= i + 0.5;
    const x = x0 + i * 20;
    ctx.save();
    ctx.globalAlpha *= on ? 1 : 0.22;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 4, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x - 1, y);
    ctx.lineTo(x + 1, y);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * A partial charge: a small rounded plate with its sign drawn as strokes. The
 * sign is never glyph text - the course font may be missing in the preview
 * harness, and a 14 px glyph will not sit inside a plate this size anyway.
 * kind: 1 plus, -1 minus. round: a disc (the loose ions in the glass).
 */
export function chargeMark(ctx, c, x, y, r, kind, col, round = false) {
  ctx.beginPath();
  if (round) ctx.arc(x, y, r, 0, Math.PI * 2);
  else rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.35);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = lighten(col, 0.8);
  ctx.lineWidth = Math.max(2, r * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  const a = r * 0.5;
  if (kind > 0) {
    ctx.moveTo(x - a, y);
    ctx.lineTo(x + a, y);
  }
  ctx.moveTo(x, y - a);
  ctx.lineTo(x, y + a);
  ctx.stroke();
  ctx.restore();
}

/** A tick or a cross, drawn as strokes (the glyph is tofu without the course font). */
export function drawMark(ctx, c, x, y, ok, s = 8) {
  ctx.save();
  ctx.strokeStyle = ok ? c.good : c.bad;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.2, y + s * 0.75);
    ctx.lineTo(x + s, y - s * 0.8);
  } else {
    ctx.moveTo(x - s * 0.6, y - s * 0.6);
    ctx.lineTo(x + s * 0.6, y + s * 0.6);
    ctx.moveTo(x + s * 0.6, y - s * 0.6);
    ctx.lineTo(x - s * 0.6, y + s * 0.6);
  }
  ctx.stroke();
  ctx.restore();
}

/** A panel card, for a card inside a panel. */
export function innerCard(ctx, c, x, y, w, h) {
  drawCard(ctx, c, x, y, w, h);
}

/** Text in a panel card: a muted label on the left, a big reading on the right. */
export function cardRow(ctx, c, x0, x1, y, label, value, o = {}) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x0, y);
  if (value == null) return;
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, 800, o.size ?? 20, true);
  ctx.textAlign = 'right';
  ctx.fillText(value, x1, y);
}

/** A small chevron between two chain panels. */
export function drawChevron(ctx, c, x, y, col, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 9);
  ctx.lineTo(x + 4, y);
  ctx.lineTo(x - 6, y + 9);
  ctx.stroke();
  ctx.restore();
}

export { leader, atomCol };
