/**
 * HelixZipperKit - the shared model and drawing for L04-08-04, the zipper
 * lesson: a double helix you can unzip and zip, a strand's partner built from
 * it, and two helices heated side by side until their rungs let go.
 *
 * The helix is drawn the way the Lens card says it is: a twisted ladder, the
 * backbones as two rails, the pairs as rungs with dotted hydrogen bonds. The
 * two rails carry their 5' and 3' ends, and the rungs read in opposite
 * directions - that is the whole lesson, so the drawing never hides it.
 *
 * A rung is two base tokens on their rails and a row of small dots between them:
 * two dots for an A-T rung, three for a G-C rung. Nothing here draws a paragraph
 * on the canvas; the scenes put short chips on top of these parts.
 *
 * Model numbers (the lesson slide gives none, so these are the scene's own):
 *   Two duplexes of 16 base pairs, drawn as 16 rungs each. For a strand this
 *   short the classroom rule for the melting point is 2 degrees per A-T pair
 *   and 4 per G-C pair, so the A-T rich helix (25% G+C) opens at 40 C and the
 *   G-C rich one (75% G+C) at 56 C. That is the right order and a fair size for
 *   the gap, which is all the slide claims; the exact values are a model, and a
 *   real duplex this short also depends on its salt. Each rung opens 1.4 C
 *   before or after its own helix's value, so the middle rung opens exactly at
 *   it and the rungs let go in order. Heat runs from 20 C to 70 C.
 */
import { rr, ellipse, pill, font, darken, lighten, mix, alpha } from '../shared/StoryKit.js';
import { baseCol, baseR, partnerOf, bondsOf, drawBaseToken, drawEmptyToken, mark } from '../L04-08-03/ChargaffKit.js';

export { baseCol, baseR, partnerOf, bondsOf, drawBaseToken, drawEmptyToken, mark };

// -- The strands ------------------------------------------------------------------------------

/** The slide's own example: the top strand, read 5' to 3'. */
export const MER = 'ATGGCA';
/** The slide's answer: swap every letter for its pair, then reverse. */
export const MER_PARTNER = 'TGCCAT';
/** The wrong answer the slide names: paired, but read the top strand's way. */
export const MER_WRONG = 'TACCGT';

/** The partner of a strand, written in the partner's OWN 5' to 3' direction. */
export function partner5to3(strand) {
  return strand.split('').reverse().map((b) => partnerOf(b)).join('');
}
/** The letters that sit under a strand, left to right (the un-reversed swap). */
export function underRow(strand) {
  return strand.split('').map((b) => partnerOf(b)).join('');
}

/** The two duplexes the heat beat compares. 16 base pairs each. */
export const DUPLEX = {
  at: { key: 'at', tag: 'A-T rich', tm: 40, gc: 0.25, top: 'ATATATATTAGCACCT' },
  gc: { key: 'gc', tag: 'G-C rich', tm: 56, gc: 0.75, top: 'GCGCGCATGCGTGCGT' },
};
export const DUPLEX_KEYS = ['at', 'gc'];

export const N = 16;
export const PITCH = 32;
export const X0 = 118;
export const HALF = 24;
export const AMP = 8;
export const PHI = 0.62;
export const OPEN_RISE = 20;
export const RUNG_R = 12;

export const MELT_LO = 20;
export const MELT_HI = 70;
export const SWEEP_S = 7.0;
export const SWEEP_HOLD_S = 2.5;
export const SWEEP_RATE = (MELT_HI - MELT_LO) / SWEEP_S;

/** Rung i of duplex k lets go at its own temperature, spread about its Tm. */
export function threshold(k, i) {
  return DUPLEX[k].tm + (i / (N - 1) - 0.5) * 1.4;
}
/** Fraction of a rung that has let go at temperature T. */
export function openFrac(k, i, T) {
  return Math.max(0, Math.min(1, (T - threshold(k, i)) / 1.6));
}

// -- Geometry ---------------------------------------------------------------------------------

/** Where rung i sits, and how far it has opened. o: { yc, x0, pitch, half, amp, phi, open, rise } */
export function rungAt(o, i) {
  const half = o.half ?? HALF;
  const amp = o.amp ?? AMP;
  const s = Math.sin(i * (o.phi ?? PHI));
  const f = o.open ? o.open[i] : 0;
  const rise = (o.rise ?? OPEN_RISE) * f;
  return {
    x: (o.x0 ?? X0) + i * (o.pitch ?? PITCH),
    yA: o.yc - half + s * amp - rise,
    yB: o.yc + half - s * amp + rise,
    f,
  };
}

export const X_LAST = X0 + (N - 1) * PITCH;

// -- The strands and their ends ----------------------------------------------------------------

/** The end label chip of one strand end. A disc, with the text on a plate of its own colour. */
export function drawEnd(ctx, c, x, y, label, col) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, 14, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  // the plate: a rounded rect the checker reads as the text's container
  rr(ctx, x - 15, y - 11, 30, 22, 7);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

/**
 * One strand's direction axis: a dashed rail above or below the strand with its
 * 5' and 3' ends, a head at the end it points to, and the strand's name in the
 * middle of the rail. This is the thing the "opposite ways" beat is about, so
 * it is drawn big.
 * o: { x0, x1, y, left, right, dir: 1 | -1, col, label, t }
 */
export function drawStrandAxis(ctx, c, o) {
  const col = o.col ?? c.labelMuted;
  const dir = o.dir ?? 1;
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.75);
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(o.x0, o.y); ctx.lineTo(o.x1, o.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // the head, at the end the strand runs towards
  const hx = dir > 0 ? o.x1 : o.x0;
  const back = dir > 0 ? -1 : 1;
  ctx.beginPath();
  ctx.moveTo(hx + back * 13, o.y);
  ctx.lineTo(hx - back * 3, o.y - 9);
  ctx.lineTo(hx - back * 3, o.y + 9);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  drawEnd(ctx, c, o.x0, o.y, o.left, col);
  drawEnd(ctx, c, o.x1, o.y, o.right, col);
  if (o.label) pill(ctx, c, o.label, (o.x0 + o.x1) / 2, o.y, { bg: col, size: 14 });
}

// -- The rails ---------------------------------------------------------------------------------

/** One backbone: a rope of sugar pucks through the base centres, plus a lighter dashed line. */
export function drawRail(ctx, c, pts, col, o = {}) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = darken(col, 0.34);
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.stroke();
  // the sugar puck behind each base
  for (const p of pts) {
    if (p.r === 0) continue;
    rr(ctx, p.x - p.r - 5, p.y - p.r - 5 + 3, (p.r + 5) * 2, (p.r + 5) * 2, 8);
    ctx.fillStyle = darken(mix(c.glass, c.bgSurface, 0.2), 0.34);
    ctx.fill();
    rr(ctx, p.x - p.r - 5, p.y - p.r - 5, (p.r + 5) * 2, (p.r + 5) * 2, 8);
    ctx.fillStyle = mix(c.glass, c.bgSurface, 0.2);
    ctx.fill();
    ellipse(ctx, p.x - p.r * 0.5, p.y - p.r * 0.62, p.r * 0.5, p.r * 0.24, -0.5);
    ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.5);
    ctx.fill();
  }
  ctx.restore();
}

// -- A rung ------------------------------------------------------------------------------------

/**
 * One pair: the two base tokens on their rails and the hydrogen bonds between
 * them. `gap` pushes the two bases apart without changing the rails (a mispair);
 * `broken` fades the bonds out. The bonds are drawn as short dashed strokes so
 * the checker never reads them as a text container.
 */
export function drawRung(ctx, c, a, b, x, yA, yB, o = {}) {
  const ra = o.r ?? RUNG_R;
  const gap = o.gap ?? 0;
  const yTa = yA - gap, yTb = yB + gap;
  const bonds = o.bonds ?? (a ? bondsOf(a) : 2);
  // open: the rung has let go (heat); fade: the strand has been pulled apart
  // (a zip), so the bonds are already gone before the two rows drift.
  const open = o.open ?? 0;
  const fade = o.fade ?? 0;
  if (a && b && open < 0.98 && fade < 0.98) {
    ctx.save();
    ctx.globalAlpha *= (1 - open) * (1 - fade);
    ctx.beginPath();
    const ym = (yTa + yTb) / 2;
    for (let k = 0; k < bonds; k++) {
      const ox = x + (k - (bonds - 1) / 2) * 9;
      ctx.moveTo(ox, yTa + ra * 0.75);
      ctx.lineTo(ox, yTb - ra * 0.75);
    }
    ctx.strokeStyle = o.badBond ? c.bad : c.warning;
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  drawBaseToken(ctx, c, a, x, yTa, ra, o.t || 0, {});
  drawBaseToken(ctx, c, b, x, yTb, ra, o.t || 0, {});
}

// -- The double helix, zipped or open ----------------------------------------------------------

/**
 * A stretch of double helix, drawn as a twisted ladder. o:
 *   x0, pitch, yc, half, amp, phi, rise   the geometry
 *   top: string of the upper strand's letters
 *   bot: string of the lower strand's letters, or null while it is unbuilt
 *   open: number[] per rung, 0 zipped .. 1 let go
 *   fade: number[] per rung, 0 zipped .. 1 pulled apart with the bonds gone
 *   shownBot: how many lower letters have been written
 *   shownTop: how many upper letters are there
 *   gap: (i) => px, a mispair pushing the two bases apart
 *   r: base token radius
 * Returns the rung points, so a scene can hit-test on them.
 */
export function drawHelix(ctx, c, o) {
  const n = o.top.length;
  const out = [];
  const cols = o.railCol ?? mix(c.labelMuted, c.bgSurface, 0.2);
  const botLetters = o.bot || null;
  for (let i = 0; i < n; i++) {
    const g = rungAt(o, i);
    const a = i < (o.shownTop ?? n) ? o.top[i] : null;
    const b = botLetters && i < (o.shownBot ?? n) ? botLetters[i] : null;
    out.push({ x: g.x, yA: g.yA, yB: g.yB, a, b, f: g.f });
  }
  drawRail(ctx, c, out.filter((r, i) => i < (o.shownTop ?? n)).map((r) => ({ x: r.x, y: r.yA, r: o.r ?? RUNG_R })), cols);
  if (botLetters) {
    drawRail(ctx, c, out.filter((r, i) => i < (o.shownBot ?? n)).map((r) => ({ x: r.x, y: r.yB, r: o.r ?? RUNG_R })), cols);
  }
  for (let i = 0; i < n; i++) {
    const r = out[i];
    if (!r.a && !r.b) continue;
    if (!r.b) {
      // the partner is not written yet: the top base is still there, and the
      // rung below it is an empty ring waiting to be filled
      if (r.a) drawBaseToken(ctx, c, r.a, r.x, r.yA, o.r ?? RUNG_R, o.t || 0, {});
      drawEmptyToken(ctx, c, r.x, r.yB, o.r ?? RUNG_R, c.labelMuted);
      continue;
    }
    drawRung(ctx, c, r.a, r.b, r.x, r.yA, r.yB, {
      r: o.r ?? RUNG_R,
      t: o.t,
      open: o.open ? o.open[i] : 0,
      fade: o.fade ? o.fade[i] : 0,
      gap: o.gap ? o.gap(i) : 0,
      badBond: o.badBond,
    });
  }
  return out;
}

// -- The thermometer ---------------------------------------------------------------------------

/** A horizontal temperature track with a mercury column, its marker and its two end labels. */
export function drawThermo(ctx, c, o) {
  const { x0, x1, y, T } = o;
  const w = x1 - x0;
  const u = Math.max(0, Math.min(1, (T - MELT_LO) / (MELT_HI - MELT_LO)));
  const h = o.h ?? 16;
  rr(ctx, x0, y, w, h, 8);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.22);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (u > 0.005) {
    rr(ctx, x0 + 3, y + 3, Math.max(6, (w - 6) * u), h - 6, 5);
    ctx.fillStyle = c.flame;
    ctx.fill();
    rr(ctx, x0 + 5, y + 5, Math.max(4, (w - 10) * u), 4, 2);
    ctx.fillStyle = alpha(lighten(c.flame, 0.5), 0.8);
    ctx.fill();
  }
  for (const T0 of o.ticks || []) {
    const tx = x0 + ((T0 - MELT_LO) / (MELT_HI - MELT_LO)) * w;
    ctx.beginPath();
    ctx.moveTo(tx, y - 5); ctx.lineTo(tx, y + h + 5);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x0, y - 7); ctx.lineTo(x1, y - 7);
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** One pip per rung: lit once that rung has let go. */
export function drawPips(ctx, c, x0, y, n, lit, col, pipW = 13) {
  const w = (n * pipW - 5) / 1;
  for (let i = 0; i < n; i++) {
    const px = x0 + i * pipW;
    rr(ctx, px, y, 9, 14, 4);
    ctx.fillStyle = i < lit ? col : mix(c.bgSurface, c.labelMuted, 0.28);
    ctx.fill();
    if (i >= lit) {
      ctx.strokeStyle = alpha(c.stroke, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  return w;
}

// -- The heat board, shared by the two scenes that heat the pair --------------------------------

/**
 * One duplex's header line: its name on the left, its sixteen rung pips in the
 * middle, and the temperature it opened at on the right. The reading sits on
 * this line rather than over the helix, so it never covers the evidence.
 */
export const HEAT_ROW = { y: { at: 72, gc: 264 }, yc: { at: 156, gc: 348 } };
export const HEAT_HX0 = 32;
export const HEAT_PITCH = 32;
export const HEAT_RISE = 16;
export const HEAT_THERMO = { x0: 150, x1: 530, y: 446, h: 16 };
export const HEAT_TICKS = [20, 40, 56, 70];

/** A helix and its header line. `open` is the rig's per-rung open fraction. */
export function drawHeatRow(ctx, c, k, rig, t, o = {}) {
  const d = DUPLEX[k];
  const hy = HEAT_ROW.y[k];
  const yc = HEAT_ROW.yc[k];
  pill(ctx, c, d.tag, 20, hy, { bg: baseCol(c, d.top[0]), size: 15, align: 'left' });
  if (o.bondChip) {
    // chained by measured width, so the bond count and the reading never collide
    const r = pill(ctx, c, k === 'at' ? '2 bonds a rung' : '3 bonds a rung', 150, hy, {
      bg: k === 'at' ? c.s1 : c.s3, size: 14, align: 'left',
    });
    const text = rig.logged[k] ? `opens at ${d.tm}\u00b0C` : 'still zipped';
    pill(ctx, c, text, r.x0 + r.w + 8, hy, {
      bg: rig.logged[k] ? (k === 'at' ? c.s1 : c.s3) : c.labelMuted, size: 15, align: 'left',
    });
  } else {
    let lit = 0;
    for (let i = 0; i < N; i++) if (rig.open[k][i] > 0.5) lit++;
    drawPips(ctx, c, 150, hy - 7, N, lit, c.warning);
    const text = rig.logged[k] ? `opens at ${d.tm}\u00b0C` : 'still zipped';
    pill(ctx, c, text, 660, hy, {
      bg: rig.logged[k] ? (k === 'at' ? c.s1 : c.s3) : c.labelMuted, size: 15, align: 'right',
    });
  }
  drawHelix(ctx, c, {
    x0: HEAT_HX0, pitch: HEAT_PITCH, yc, half: HALF, amp: AMP, phi: PHI, rise: HEAT_RISE,
    r: RUNG_R, t, top: d.top, bot: underRow(d.top), open: rig.open[k],
  });
}

/** The thermometer under the two helices, with its end labels and tick numbers. */
export function drawHeatThermo(ctx, c, T) {
  const th = HEAT_THERMO;
  drawThermo(ctx, c, { ...th, T, ticks: HEAT_TICKS });
  for (const T0 of HEAT_TICKS) {
    const tx = th.x0 + ((T0 - MELT_LO) / (MELT_HI - MELT_LO)) * (th.x1 - th.x0);
    pill(ctx, c, `${T0}\u00b0`, tx, th.y - 24, { bg: c.labelMuted, size: 14 });
  }
}

// -- The heat rig ------------------------------------------------------------------------------

/**
 * Both duplexes and the temperature. The learner owns the temperature (a slider)
 * or lets "heat slowly" sweep it; the rig works out which rungs have let go and
 * logs the temperature at which each helix opened.
 */
export class HeatRig {
  constructor() {
    this.T = MELT_LO;
    this.target = MELT_LO;
    this.runT = -1;
    this.open = { at: new Array(N).fill(0), gc: new Array(N).fill(0) };
    this.logged = { at: false, gc: false };
    this.sweeping = false;
    this.ticked = false;
  }

  reset() {
    this.T = MELT_LO;
    this.target = MELT_LO;
    this.runT = -1;
    this.open = { at: new Array(N).fill(0), gc: new Array(N).fill(0) };
    this.logged = { at: false, gc: false };
    this.sweeping = false;
    this.ticked = false;
  }

  start() {
    this.reset();
    this.runT = 0;
    this.sweeping = true;
  }

  setTarget(T) { this.target = Math.max(MELT_LO, Math.min(MELT_HI, T)); }

  /** Returns 'open' when the A-T helix lets go first, 'done' when the sweep ends. */
  step(d) {
    let event = null;
    if (this.sweeping && this.runT >= 0) {
      this.runT += d;
      this.target = Math.min(MELT_HI, MELT_LO + SWEEP_RATE * Math.min(this.runT, SWEEP_S));
      if (this.runT >= SWEEP_S + SWEEP_HOLD_S) {
        this.runT = -1;
        this.sweeping = false;
        this.target = MELT_HI;
        event = 'done';
      }
    }
    const prev = this.T;
    const rate = this.sweeping ? 26 : 22;
    const diff = this.target - this.T;
    this.T += Math.abs(diff) <= rate * d ? diff : Math.sign(diff) * rate * d;
    if (this.T < MELT_LO) this.T = MELT_LO;
    for (const k of DUPLEX_KEYS) {
      for (let i = 0; i < N; i++) this.open[k][i] = openFrac(k, i, this.T);
      if (!this.logged[k] && prev < DUPLEX[k].tm && this.T >= DUPLEX[k].tm) {
        this.logged[k] = true;
        if (k === 'at') event = 'open';
      }
    }
    return event;
  }

  /** Rungs more than half open: the pairs-open readout. */
  openCount(k) {
    let n = 0;
    for (let i = 0; i < N; i++) if (this.open[k][i] > 0.5) n++;
    return n;
  }

  get moving() { return Math.abs(this.target - this.T) > 0.25; }
}

// -- The parallel world (what-if) ----------------------------------------------------------------

/**
 * Kabir's parallel helix: both rails run the same way, so every base meets the
 * wrong face. The bonds are not one short of three - they are none at all, which
 * is why the pairs gape and the zip will not close. The slide's "G and C manage
 * one bond" is not what happens, so the kit does not draw it (see the log).
 */
export const PARALLEL_BONDS = { A: 0, T: 0, G: 0, C: 0 };

/**
 * How far along the zip got before the kink stopped it, as a fraction of the
 * rungs: three of the parallel scene's eight, so the two counts in its verdict
 * are the same number the board shows.
 */
export const PARALLEL_ZIP_MAX = 0.375;

/**
 * How far the two parallel rails are pushed apart at rung i, for a kink of
 * strength `kink` (0 = the rails hold their spacing, 1 = gaped right open). The
 * bulge is a bell around the middle of the stretch, so the ends stay in line and
 * the middle is where the pairs cannot meet.
 */
export function parallelKink(i, n, kink) {
  const mid = (n - 1) / 2;
  return Math.exp(-((i - mid) ** 2) / 5.5) * kink;
}
