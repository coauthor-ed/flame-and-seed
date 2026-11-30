/**
 * ChargaffKit - the Chargaff detective's shared model and drawing for
 * L04-08-03: the five samples Chargaff weighed, the four nucleotides as
 * tokens, a share column the learner sets and checks, the double helix with
 * real pairing (and Kabir's any-pair world), and the two-strand writing
 * model. Not a scene: no class export.
 *
 * Every share table is percent of the whole DNA of that species, so the four
 * always add to 100. A equals T and G equals C in every double-stranded
 * genome - that is Chargaff's rule. What moves from species to species is the
 * split between the two pairs.
 */
import {
  rr, ellipse, pill, font, darken, lighten, mix, alpha, mulberry32,
} from '../shared/StoryKit.js';

export const BASES = ['A', 'T', 'G', 'C'];

const BASE_KEY = { A: 's1', T: 's2', G: 's3', C: 's4' };
const BIG_BASE = { A: true, T: false, G: true, C: false };
const PARTNER = { A: 'T', T: 'A', G: 'C', C: 'G' };
const BONDS = { A: 2, T: 2, G: 3, C: 3 };

/**
 * The five samples. Human, cow, bacterium and the yeast's A come from the
 * slide; the yeast's partner shares and the whole virus table are the scene's
 * own (the virus is drawn as a double-stranded genome, and it is the one
 * G-C rich sample, so the lesson's "some species are G-C rich" has an example).
 */
export const SPECIES = [
  { key: 'human', name: 'human', tag: 'human', v: { A: 30, T: 30, G: 20, C: 20 } },
  { key: 'cow', name: 'cow', tag: 'cow', v: { A: 29, T: 29, G: 21, C: 21 } },
  { key: 'yeast', name: 'yeast', tag: 'yeast', v: { A: 31, T: 31, G: 19, C: 19 } },
  { key: 'bacterium', name: 'bacterium', tag: 'bacterium', v: { A: 25, T: 25, G: 25, C: 25 } },
  { key: 'virus', name: 'virus', tag: 'a virus', v: { A: 18, T: 18, G: 32, C: 32 } },
];
export const SPECIES_BY_KEY = Object.fromEntries(SPECIES.map((s) => [s.key, s]));

/** The share Chargaff hands the learner for a beat, and what is left to guess. */
export const GIVEN = { human: 'A', cow: 'G', yeast: 'A', bacterium: 'C', virus: 'G' };

/** True when the four numbers add to 100 (they always do, in the real world). */
export function addsUp(shares) {
  return BASES.reduce((n, b) => n + (shares[b] || 0), 0) === 100;
}

/** A equals T and G equals C. */
export function pairsMatch(shares) {
  return shares.A === shares.T && shares.G === shares.C;
}

export function baseCol(c, b) { return c[BASE_KEY[b]] ?? c.s1; }
/** A and G are the big two-ring bases; T and C the small one-ring ones. */
export function baseR(b) { return BIG_BASE[b] ? 17 : 12.5; }
export function isBig(b) { return !!BIG_BASE[b]; }
export function partnerOf(b) { return PARTNER[b] ?? 'A'; }
export function bondsOf(b) { return BONDS[b] ?? 2; }
/** The AT share and the GC share of a table. */
export function pairSplit(shares) { return { at: shares.A + shares.T, gc: shares.G + shares.C }; }

/** The partner of a strand: read it backwards, then swap each letter for its pair. */
export function complement(strand) {
  return strand.split('').reverse().map((b) => partnerOf(b)).join('');
}

/** A short strand with an even letter mix and no letter twice in a row. */
export function makeStrand(seed, n = 6) {
  const rnd = mulberry32(seed);
  const bag = 'ATGCGCAT';
  let s = '';
  let guard = 0;
  while (s.length < n && guard++ < 400) {
    const b = bag[Math.floor(rnd() * bag.length)];
    if (s[s.length - 1] === b) continue;
    s += b;
  }
  return s;
}

/** One real strand of the two the explain scene writes from. */
export const STRAND_A = 'ATGCCA';
export const STRAND_B = 'TACGAT';

/** The four shares of a single strand, to the nearest percent. */
export function strandShares(strand) {
  const out = { A: 0, T: 0, G: 0, C: 0 };
  for (const b of strand) out[b] = (out[b] || 0) + 1;
  const n = strand.length || 1;
  const pct = {};
  for (const b of BASES) pct[b] = Math.round((out[b] / n) * 100);
  pct.A += 100 - BASES.reduce((s, b) => s + pct[b], 0);
  return pct;
}

// -- Marks and links ------------------------------------------------------------------------

/** A tick or a cross in its own disc, drawn as strokes so no font glyph is needed. */
export function mark(ctx, c, x, y, ok, r = 11) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34); ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34); ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** A staple joining two values that are equal. */
export function staple(ctx, c, x0, x1, y, up, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0, y - up);
  ctx.quadraticCurveTo(x0, y - up - 5, x0 + 6, y - up - 5);
  ctx.lineTo(x1 - 6, y - up - 5);
  ctx.quadraticCurveTo(x1, y - up - 5, x1, y - up);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.restore();
}

// -- Base tokens ------------------------------------------------------------------------------

/**
 * A nucleotide as a flat token: cushion shade, body, highlight. o.face gives it
 * eyes and a mouth (then the caller puts the letter on a chip of its own);
 * without a face the letter goes on the token on a plate of its own colour.
 */
export function drawBaseToken(ctx, c, b, x, y, r, t, o = {}) {
  const col = baseCol(c, b);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  if (o.face && r >= 12) {
    ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.55); ctx.fill();
    const ph = t * 1.4 + x * 0.05;
    const blink = Math.sin(ph) > 0.965 ? 0.18 : 1;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.33, y - r * 0.14, r * 0.13, r * 0.17 * blink);
      ctx.fillStyle = lighten(col, 0.9); ctx.fill();
      ellipse(ctx, x + s * r * 0.33 + r * 0.03, y - r * 0.12, r * 0.07, r * 0.09 * blink);
      ctx.fillStyle = darken(col, 0.8); ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y + r * 0.2, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (b) {
    // A plate of the token's own colour: invisible, but it is the letter's container.
    const pw = Math.max(24, r * 2.2);
    rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x, y - r * 0.66, r * 0.5, r * 0.13, 0);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
    ctx.fillStyle = darken(col, 0.72);
    ctx.font = font(c, 800, Math.max(14, Math.round(r * 0.95)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b, x, y + 1);
  }
  if (o.ring) {
    ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

/** An empty ring where a letter has not been written yet. */
export function drawEmptyToken(ctx, c, x, y, r, tint) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(tint, 0.75);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- The weighing bench -----------------------------------------------------------------------

export const PX_PER_PCT = 2.9;
export const BAR_HALF = 16;
export const STEP_W = 24, STEP_H = 56;

/**
 * One base's weighed heap: the full-scale track, the column that rises to
 * `pct`, the value chip on a fixed row above it, and (for a value the learner
 * owns) a + / - stepper beside it. o: { pct, value, solid, given, tick, t, pop }
 */
export function drawShareColumn(ctx, c, b, cx, baseY, topY, o) {
  const col = baseCol(c, b);
  const h = Math.max(0, o.pct) * PX_PER_PCT;
  const y = baseY - h;
  // full-scale track
  rr(ctx, cx - BAR_HALF, topY, BAR_HALF * 2, baseY - topY, 8);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (h > 3) {
    rr(ctx, cx - BAR_HALF, y + 4, BAR_HALF * 2, h, 8);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    rr(ctx, cx - BAR_HALF, y, BAR_HALF * 2, h, 8);
    ctx.fillStyle = o.solid ? col : mix(c.bgSurface, col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - BAR_HALF + 4, y + h - 4);
    ctx.lineTo(cx - BAR_HALF + 4, y + 8);
    ctx.quadraticCurveTo(cx - BAR_HALF + 4, y + 4, cx - BAR_HALF + 8, y + 4);
    ctx.lineTo(cx + BAR_HALF - 6, y + 4);
    ctx.lineWidth = 3;
    ctx.strokeStyle = lighten(col, 0.45);
    ctx.stroke();
  }
  // value chip on a fixed row, so a rising heap never moves its own label
  const v = o.value;
  pill(ctx, c, `${v}%`, cx, topY - 26, {
    bg: o.solid ? col : mix(c.bgSurface, col, 0.44),
    ink: o.solid ? undefined : c.label,
    size: 15,
    ...(o.pop || {}),
  });
  if (o.given) {
    pill(ctx, c, 'given', cx, topY - 54, { bg: c.good, size: 14, ...(o.givenPop || {}) });
  }
  if (o.tick != null) mark(ctx, c, cx + BAR_HALF + 2, topY - 26, o.tick, 10);
  return y;
}

/** The + / - stepper beside a guess column. */
export function drawStepper(ctx, c, x, y) {
  rr(ctx, x, y + 4, STEP_W, STEP_H, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, STEP_W, STEP_H, 8);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.14); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 4, y + STEP_H / 2); ctx.lineTo(x + STEP_W - 4, y + STEP_H / 2);
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = c.label;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + STEP_W / 2, y + 16); ctx.lineTo(x + STEP_W / 2, y + 8);
  ctx.moveTo(x + STEP_W / 2 - 5, y + 13); ctx.lineTo(x + STEP_W / 2, y + 8);
  ctx.lineTo(x + STEP_W / 2 + 5, y + 13);
  ctx.moveTo(x + STEP_W / 2 - 5, y + STEP_H - 13); ctx.lineTo(x + STEP_W / 2, y + STEP_H - 8);
  ctx.lineTo(x + STEP_W / 2 + 5, y + STEP_H - 13);
  ctx.stroke();
}

/** The stepper half under point p: 1 for the top (plus), 2 for the bottom (minus), 0 for a miss. */
export function stepperHit(p, x, y) {
  if (p.x < x - 4 || p.x > x + STEP_W + 4 || p.y < y - 4 || p.y > y + STEP_H + 4) return 0;
  return p.y < y + STEP_H / 2 ? 1 : 2;
}

// -- The double helix --------------------------------------------------------------------------

/**
 * A stretch of double helix. rungs: [{ top, bot }], top drawn on the upper
 * strand. In the real world bot is always partnerOf(top) and every rung is the
 * same width; in Kabir's any-pair world the partners are random, so a big base
 * can face a big one (a bulge) and a small one a small one (a pinch).
 * o: { x, yTop, yBot, half, halfAt, drift, t, r, showBonds, onRung }
 */
export function drawHelix(ctx, c, rungs, o) {
  const n = rungs.length;
  const yBot = o.yBot, yTop = o.yTop;
  const step = n > 1 ? (yBot - yTop) / (n - 1) : 0;
  const tr = o.r ?? 12;
  const rungY = (i) => yTop + i * step;
  const halfAt = o.halfAt || (() => o.half);
  // The two backbones weave: they cross where the twist turns them over.
  const weave = (i, side) => {
    const th = i * 0.92 + (o.drift || 0);
    return o.x + side * halfAt(i) * Math.cos(th);
  };
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let k = 0; k <= (n - 1) * 4; k++) {
      const f = k / 4;
      const i = Math.min(n - 1, Math.floor(f));
      const j = Math.min(n - 1, i + 1);
      const y = rungY(i) + (rungY(j) - rungY(i)) * (f - i);
      const th = f * 0.92 + (o.drift || 0);
      const h = halfAt(f);
      const px = o.x + side * h * Math.cos(th);
      if (k === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
    }
    ctx.strokeStyle = side < 0 ? darken(c.labelMuted, 0.35) : c.labelMuted;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // Rungs and their two bases.
  for (let i = 0; i < n; i++) {
    const y = rungY(i);
    const h = halfAt(i);
    const a = rungs[i].top, b = rungs[i].bot;
    const lx = o.x - h, rx = o.x + h;
    ctx.beginPath();
    ctx.moveTo(lx + 4, y); ctx.lineTo(rx - 4, y);
    ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.55);
    ctx.lineWidth = 4;
    ctx.stroke();
    if (o.showBonds !== false && a && b) {
      const nb = bondsOf(a);
      for (let k = 0; k < nb; k++) {
        const bx = o.x + (k - (nb - 1) / 2) * 9;
        ctx.beginPath();
        ctx.arc(bx, y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
    }
    const rA = isBig(a) ? tr : tr * 0.78;
    const rB = isBig(b) ? tr : tr * 0.78;
    if (a) drawBaseToken(ctx, c, a, lx, y, rA, o.t || 0, {}); else drawEmptyToken(ctx, c, lx, y, rA, c.labelMuted);
    if (b) drawBaseToken(ctx, c, b, rx, y, rB, o.t || 0, {}); else drawEmptyToken(ctx, c, rx, y, rB, c.labelMuted);
    if (o.onRung) o.onRung(i, lx, rx, y);
  }
  ctx.restore();
}

// -- A strand drawn as a row of letters -----------------------------------------------------------

/**
 * One strand: backbone, then a token per letter. shown: how many letters are
 * written (the rest are empty rings). o: { y, step, r, t, reverse }
 *
 * reverse lays the letters out right to left, which is how a partner strand is
 * drawn: complement() gives the partner written 5' to 3', and the bottom of a
 * duplex reads the other way, so each letter lands under the base it pairs
 * with. Without it both rows run left to right and only the first and last
 * rungs line up.
 */
export function drawStrand(ctx, c, letters, cx, y, o) {
  const n = letters.length;
  const step = o.step ?? 56;
  const r = o.r ?? 18;
  const x0 = cx - ((n - 1) * step) / 2;
  const at = (i) => (o.reverse ? n - 1 - i : i);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 - r - 10, y); ctx.lineTo(x0 + (n - 1) * step + r + 10, y);
  ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.7);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = alpha(c.labelMuted, 0.55);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    if (i < (o.shown ?? n)) drawBaseToken(ctx, c, letters[at(i)], x, y, r, o.t || 0, {});
    else drawEmptyToken(ctx, c, x, y, r, c.labelMuted);
  }
  ctx.restore();
  return x0;
}

/** Rung links between two strands written face to face. */
export function drawPairLinks(ctx, c, cx, yTop, yBot, top, o = {}) {
  const n = top.length;
  const step = o.step ?? 56;
  const x0 = cx - ((n - 1) * step) / 2;
  const shown = o.shown ?? 0;
  for (let i = 0; i < Math.min(n, shown); i++) {
    const x = x0 + i * step;
    const nb = bondsOf(top[i]);
    ctx.save();
    ctx.beginPath();
    for (let k = 0; k < nb; k++) {
      const ox = x + (k - (nb - 1) / 2) * 8;
      ctx.moveTo(ox, yTop + 26);
      ctx.lineTo(ox, yBot - 26);
    }
    ctx.strokeStyle = alpha(c.warning, 0.85);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.restore();
  }
  return x0;
}
