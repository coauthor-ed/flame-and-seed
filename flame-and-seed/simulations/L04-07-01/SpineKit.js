/**
 * SpineKit - lesson L04-07-01, "The spine": Ajji's chain bench.
 *
 * One nucleotide is three pieces - a flat nitrogenous base ring, a ribose
 * pentagon and a charged phosphate. A chain is those three pieces repeated,
 * joined phosphate-to-sugar at the hydroxyl on the sugar's third carbon, with
 * one water leaving at every join (the same condensation rung as the ester
 * link and the peptide link, from II and IV).
 *
 * Not a scene: no class here is a StoryScene. Shared by SpineBuilderScene
 * (observe), SpineBuilderScene-labelled (explain) and SpineBuilderScene-
 * base-backbone (what-if), so one comb, one colour language and one set of
 * numbers serve all three.
 *
 * The look follows the lesson's own point: the backbone is the SAME in every
 * nucleotide and carries no information, so sugar and phosphate are two quiet
 * desaturated tones; the bases are the only bright things, one per sugar, one
 * hue each. Letters on the rings are the BENCH's labels - the Lens card of the
 * observe scene says so, because the molecule carries no letters.
 *
 * Geometry is fixed so the printer strip under the chain can sit exactly under
 * the base it prints: the chain is left-anchored at SLOT0 and grows right.
 *   sugar i   at (slotX(i), SPINE_Y)
 *   phosphate at (slotX(i) - PITCH/2, SPINE_Y)  - shared with sugar i-1
 *   base      at (slotX(i), SPINE_Y - BASE_DY)
 * The leftmost phosphate is the free five-prime end; the rightmost sugar keeps
 * its free hydroxyl, the three-prime end. Chains are read left to right.
 */
import { rr, ellipse, mix, lighten, darken, alpha, font } from '../shared/StoryKit.js';

// -- The numbers ----------------------------------------------------------------

/** px between neighbouring sugars. Fourteen units span 70..635 in a 680 canvas. */
export const PITCH = 44;
/** x of the first sugar; the chain is left-anchored and grows to the right. */
export const SLOT0 = 60;
/** The sugar / phosphate row, and how far up the base hangs. */
export const SPINE_Y = 268;
export const BASE_DY = 54;
/**
 * How long the lesson's chain is: "Take an A. Take a G... Add C. Add U. Add
 * ten more" - fourteen nucleotides.
 */
export const MAXN = 14;

/**
 * The four bases of the RNA alphabet, each with a hue of its own and the small
 * groups on the edge of its ring. Two big ones (A, G: two rings fused) and two
 * small (C, U: one ring). The group positions differ base to base - that is
 * the thing L04-06-02 asked the learner to remember.
 */
export const BASES = {
  A: { col: 's1', big: true, groups: [-9, 1, 10] },
  G: { col: 's3', big: true, groups: [-12, -1, 8] },
  C: { col: 's5', big: false, groups: [-5, 5] },
  U: { col: 's4', big: false, groups: [-6, 2, 9] },
};
export const LETTERS = ['A', 'G', 'C', 'U'];

// -- Colours (closed palette: mixes of theme tokens only) ------------------------

/** The sugar: a quiet cool ring - the same in every nucleotide. */
export const sugarCol = (c) => mix(c.glass, c.bgSurface, 0.18);
/** The phosphate: a quiet warm disc - also the same in every nucleotide. */
export const phosCol = (c) => mix(c.s2, c.bgSurface, 0.42);
/** The small groups on a base's edge (hydroxyl, amine, carbon-oxygen). */
export const groupCol = (c) => mix(c.glass, c.label, 0.4);
/** Water: one oxygen, two hydrogens. */
export const waterOCol = (c) => mix(c.s7, c.bgSurface, 0.12);
export const waterHCol = (c) => mix(c.glass, c.label, 0.45);

export const baseCol = (c, L) => (BASES[L] ? c[BASES[L].col] : c.labelMuted);

// -- Where things are -----------------------------------------------------------

export const slotX = (i) => slotXp(SLOT0, PITCH, i);
export const phosX = (i) => phosXp(SLOT0, PITCH, i);
/** Sugar i of a chain that starts at x0 with its own pitch: the explain scene
 *  draws a shorter chain bigger, and centred. */
export const slotXp = (x0, pitch, i) => x0 + i * pitch;
export const phosXp = (x0, pitch, i) => x0 + i * pitch - pitch / 2;
export const baseYY = () => SPINE_Y - BASE_DY;
/** x of the free hydroxyl on the right-hand sugar of an n-long chain. */
export const freeX = (n) => slotX(n - 1) + 25;
/** x of the free phosphate at the left-hand end of the chain. */
export const freePhosX = (x0 = SLOT0, pitch = PITCH) => phosXp(x0, pitch, 0) - 26;

/** Where every beat of the observe scene puts things. */
export const LAY = {
  readY: 312,        // the "read this way" chip
  arrowY: 340,
  strip: { x: 24, y: 356, w: 632, h: 66 },   // the bench printer card
  stripMid: 389,     // the row of letter tiles inside it
  tray: { cx: 78, cy: 482 },
  trayLabel: 200,
  hintY: 150,
  // beat 4: two chains, stacked and column-aligned, and a comparison card
  c1Y: 134,
  c2Y: 248,
  cmp: { x: 24, y: 322, w: 632, h: 150 },
  cmpRow1: 374,
  cmpRow2: 412,
  cmpVerdict: 452,
  // beat 1: the second nucleotide waits over here before it joins
  stageX: 470,     // where the second nucleotide waits before it joins
};

// -- The pieces -----------------------------------------------------------------

function poly(ctx, x, y, r, n, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/**
 * The ribose sugar: a pentagon, flat fill, one dark cushion, one highlight.
 * o.hydroxyl draws the free -OH nub on its right: the third carbon, the one a
 * join happens at.
 */
export function drawSugar(ctx, c, x, y, o = {}) {
  const col = o.col || sugarCol(c);
  const r = 17;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  poly(ctx, x, y + 4, r, 5, -Math.PI / 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  poly(ctx, x, y, r, 5, -Math.PI / 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 3.5, y - 4.5, 4.6, 3, -0.5);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (o.hydroxyl) {
    // the free hydroxyl on the sugar's third carbon
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + r - 3, y + 5);
    ctx.lineTo(x + r + 5, y + 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r + 8, y + 7.5, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(groupCol(c), 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r + 8, y + 7, 5, 0, Math.PI * 2);
    ctx.fillStyle = groupCol(c);
    ctx.fill();
  }
  ctx.restore();
}

/** The phosphate: a warm disc with a negative charge bar and three oxygens. */
export function drawPhosphate(ctx, c, x, y, o = {}) {
  const col = o.col || phosCol(c);
  const r = 12;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 3, y - 3.6, 3.4, 2.2, -0.5);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  for (const a of [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6]) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), 2.4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  // the negative charge, a short bar (no glyph: the font has no minus)
  ctx.fillStyle = darken(col, 0.55);
  ctx.fillRect(x - 5, y - 1.2, 10, 2.8);
  if (o.ring) {
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A base: a flat nitrogenous ring, wide for the two fused purines (A, G) and
 * narrow for the one-ring pyrimidines (C, U), with the small groups standing
 * off its top edge. The letter is the BENCH's label, on its own dark plate.
 * o.blocked draws the groups flattened under the joins (the what-if world).
 */
export function drawBase(ctx, c, L, x, y, o = {}) {
  const spec = BASES[L] || BASES.C;
  const col = o.col || baseCol(c, L);
  const w = spec.big ? 42 : 30;
  const h = spec.big ? 34 : 32;
  const r = spec.big ? 10 : 9;
  const top = y - h / 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, r);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - w * 0.16, top + 5, w * 0.2, 3, -0.2);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  if (spec.big) {
    // the seam where the two rings are fused
    ctx.strokeStyle = darken(col, 0.28);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 2, top + 3);
    ctx.lineTo(x + 2, y + h / 2 - 3);
    ctx.stroke();
  }
  // the letter, on its own plate so it never sits straight on the fill
  rr(ctx, x - 10, y - 11, 20, 22, 6);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(L, x, y + 1);
  // the small groups standing off the edge of the ring
  for (const gx of spec.groups) {
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + gx, top + 2);
    ctx.lineTo(x + gx, top - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + gx, top - 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = groupCol(c);
    ctx.fill();
  }
  ctx.restore();
}

/** One nucleotide: phosphate disc, sugar pentagon, base ring, and the link. */
export function drawUnit(ctx, c, L, i, o = {}) {
  const x0 = o.x0 != null ? o.x0 : SLOT0;
  const pit = o.pitch != null ? o.pitch : PITCH;
  const x = o.x != null ? o.x : slotXp(x0, pit, i);
  const y = o.y != null ? o.y : SPINE_Y;
  const linked = o.linked !== false;
  if (i > 0 && linked) {
    ctx.strokeStyle = darken(c.s2, 0.45);
    ctx.lineWidth = o.lw || 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(slotXp(x0, pit, i - 1) + 16, y + 2);
    ctx.lineTo(phosXp(x0, pit, i) - 12, y + 2);
    ctx.stroke();
  }
  drawPhosphate(ctx, c, phosXp(x0, pit, i), y, { alpha: o.alpha, ring: o.ring });
  drawSugar(ctx, c, x, y, {
    alpha: o.alpha,
    hydroxyl: !!o.hydroxyl,
    attack: o.attack,
    t: o.t,
  });
  if (L) {
    ctx.strokeStyle = darken(c.glass, 0.3);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x, y - 38);
    ctx.stroke();
    drawBase(ctx, c, L, x, baseYY() + (o.y != null ? (o.y - SPINE_Y) : 0), { alpha: o.alpha });
  }
}

/**
 * A whole chain as a comb: alternating sugar and phosphate, one base hanging
 * above every sugar. o.seq is the letter list; the left end carries the free
 * phosphate, the right end the free hydroxyl.
 */
export function drawChain(ctx, c, o) {
  const seq = o.seq;
  const y = o.y != null ? o.y : SPINE_Y;
  const x0 = o.x0 != null ? o.x0 : SLOT0;
  const pit = o.pitch != null ? o.pitch : PITCH;
  const n = seq.length;
  for (let i = 0; i < n; i++) {
    drawUnit(ctx, c, seq[i], i, {
      x0,
      pitch: pit,
      y,
      linked: o.linked,
      lw: o.lw,
      alpha: o.alpha,
      hydroxyl: i === n - 1 && o.freeHy,
      attack: i === n - 1 && o.attack,
      t: o.t,
      ring: o.ringIndex === i ? o.ring : null,
    });
  }
  if (o.freePhos) {
    // a dashed open bond off the left-hand phosphate: nothing joined to it
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(phosXp(x0, pit, 0) - 13, y);
    ctx.lineTo(phosXp(x0, pit, 0) - 26, y);
    ctx.stroke();
    ctx.restore();
  }
}

// -- The bench printer -----------------------------------------------------------

/**
 * The card under the chain that prints the sequence, one letter tile per
 * nucleotide, each tile directly under its own base. o.xs gives an x per
 * nucleotide for a chain that does not sit on an even pitch (the what-if
 * world); otherwise the chain's own x0/pitch is used. blank: true prints an
 * empty tile (the unreadable what-if world).
 */
export function drawStrip(ctx, c, o) {
  const seq = o.seq;
  const k = o.card || LAY.strip;
  rr(ctx, k.x, k.y + 4, k.w, k.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, k.x, k.y, k.w, k.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const y = o.y != null ? o.y : LAY.stripMid;
  const x0 = o.x0 != null ? o.x0 : SLOT0;
  const pit = o.pitch != null ? o.pitch : PITCH;
  for (let i = 0; i < seq.length; i++) {
    const x = o.xs ? o.xs[i] : slotXp(x0, pit, i);
    if (o.blank) {
      rr(ctx, x - 20, y - 17, 40, 40, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.45);
      ctx.fill();
      rr(ctx, x - 18, y - 18, 36, 36, 8);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.18);
      ctx.fill();
      continue;
    }
    const col = o.col || baseCol(c, seq[i]);
    // The fill is a shade smaller than its cushion, so the letter's own
    // contrast is measured against the bright tile and not against the shade
    // underneath it.
    rr(ctx, x - 20, y - 17, 40, 40, 9);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x - 18, y - 18, 36, 36, 8);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.font = font(c, 800, 18, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.bgDeep;
    ctx.fillText(seq[i], x, y + 1);
  }
}

// -- Water and the dish that catches it -------------------------------------------

/** One water molecule: an oxygen with two hydrogens. */
export function drawWater(ctx, c, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const a of [-2.5, -0.64]) {
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = waterHCol(c);
    ctx.fill();
    ctx.strokeStyle = darken(waterHCol(c), 0.3);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 4.4, Math.sin(a) * 4.4);
    ctx.lineTo(Math.cos(a) * 6.2, Math.sin(a) * 6.2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 3, 6.4, 0, Math.PI * 2);
  ctx.fillStyle = darken(waterOCol(c), 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
  ctx.fillStyle = waterOCol(c);
  ctx.fill();
  ellipse(ctx, -2, -2, 2.2, 1.5, -0.5);
  ctx.fillStyle = lighten(waterOCol(c), 0.5);
  ctx.fill();
  ctx.restore();
}

/** The shallow dish the condensation water falls into. */
export function drawDish(ctx, c, cx, cy, rx = 62) {
  ellipse(ctx, cx, cy + 6, rx, 17);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  ellipse(ctx, cx, cy, rx, 17);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.3);
  ctx.fill();
  ellipse(ctx, cx, cy + 1, rx - 7, 12);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3);
  ctx.fill();
  ctx.strokeStyle = lighten(mix(c.labelMuted, c.bgSurface, 0.3), 0.35);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 1, rx - 2, 16, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

/** The dish, with the caught water sitting in it (up to `shown` molecules). */
export function drawCaught(ctx, c, waters, shown = 5) {
  drawDish(ctx, c, LAY.tray.cx, LAY.tray.cy);
  const n = Math.min(shown, waters);
  for (let i = 0; i < n; i++) {
    const x = LAY.tray.cx - 30 + (i % 3) * 26;
    const y = LAY.tray.cy - 1 + Math.floor(i / 3) * 7;
    drawWater(ctx, c, x, y, 0.72);
  }
}

// -- Small parts on the bench ------------------------------------------------------

/** A tile of a loose nucleotide on the bench tray: the base ring, big, tappable. */
export function drawLooseBase(ctx, c, L, x, y, o = {}) {
  const col = baseCol(c, L);
  const w = o.big ? 62 : 50;
  const h = o.big ? 46 : 44;
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, 10);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - w * 0.16, y - h / 2 + 6, w * 0.2, 3.4, -0.2);
  ctx.fillStyle = lighten(col, 0.45);
  ctx.fill();
  rr(ctx, x - 11, y - 12, 22, 24, 6);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.font = font(c, 800, 17, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(L, x, y + 1);
  for (const gx of BASES[L].groups) {
    ctx.beginPath();
    ctx.arc(x + gx * 1.15, y - h / 2 - 6, 5, 0, Math.PI * 2);
    ctx.fillStyle = groupCol(c);
    ctx.fill();
  }
  if (o.armed) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    rr(ctx, x - w / 2 - 7, y - h / 2 - 7, w + 14, h + 14, 12);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (o.used) {
    ctx.save();
    ctx.globalAlpha *= 0.5;
    rr(ctx, x - w / 2, y - h / 2, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.restore();
  }
}

/** A read-direction arrow from the free phosphate to the free hydroxyl. */
export function drawReadArrow(ctx, c, y, x0, x1, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.strokeStyle = o.col || c.accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - 9, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - 11, y - 7);
  ctx.lineTo(x1 - 11, y + 7);
  ctx.closePath();
  ctx.fillStyle = o.col || c.accent;
  ctx.fill();
  ctx.restore();
}

/**
 * A dashed guide from where the second nucleotide is waiting to the slot it is
 * about to take, with an arrowhead. Drawn flat, so the dashed run shows which
 * way it travels.
 */
export function drawAimArrow(ctx, c, x0, y, x1, t) {
  ctx.save();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.lineDashOffset = -((t || 0) * 30) % 15;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y + 64, x1 - 10, y + 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - 14, y - 9);
  ctx.lineTo(x1 - 14, y + 9);
  ctx.closePath();
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.restore();
}

/** A dashed empty slot: where the next nucleotide is going to land. */
export function drawEmptySlot(ctx, c, x, y, t, w = PITCH) {
  ctx.save();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -((t || 0) * 22) % 12;
  rr(ctx, x - w / 2 + 5, y - 27, w - 10, 54, 12);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** Text on a card, left aligned, untransformed (the kit's own small helper). */
export function cardText(ctx, c, x, y, text, o = {}) {
  ctx.font = font(c, o.weight || 700, o.size || 15, o.display);
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.col || c.label;
  ctx.fillText(text, x, y);
}
