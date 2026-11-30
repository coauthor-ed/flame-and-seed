/**
 * PunnettKit - the crossing square, the pea plants and the garden check shared by
 * the three scenes of lesson 08-02-02 (Pairs of factors). Not a scene: no class
 * export, only the model, the drawings and one run helper.
 *
 * The model is Mendel's rule, run for real: every child of a cross takes one
 * factor at random from each parent, so a garden of 1000 children is a real
 * sample of the same rule the square lays out exactly. Every count is seeded
 * from the cross name, so a given cross always shows the same garden.
 *
 * Text on a scene is a chip; the why stays in the slide. Colours are theme
 * tokens only: c.s3 for a factor that shows, c.s5 for one that hides, c.mold for
 * the leaves, c.s2 for soil and buds.
 */
import {
  rr, ellipse, pill, font, mix, darken, lighten, alpha, mulberry32, outBack,
} from '../shared/StoryKit.js';

// -- The crosses -------------------------------------------------------------

/** The three pairs a plant can carry, as the slide writes them. */
export const PAIRS = ['TT', 'Tt', 'tt'];
/** Kabir's three-factor plant, from the what-if slide. */
export const TRIPLE = 'TtT';

/** The six distinct crosses two of {TT, Tt, tt} can make. */
export const SIX_CROSSES = [
  { a: 'TT', b: 'tt' }, { a: 'Tt', b: 'Tt' }, { a: 'Tt', b: 'tt' },
  { a: 'TT', b: 'Tt' }, { a: 'TT', b: 'TT' }, { a: 'tt', b: 'tt' },
];

/** Cross keys ignore which parent the learner put on which row: tt x TT and TT x tt are one cross. */
export const crossKey = (a, b) => [a, b].sort().join(' x ');
export const crossLabel = (a, b) => `${a} \u00d7 ${b}`;
export const isPair = (p) => PAIRS.includes(p);

/** True when the plant carries a version that hides behind a tall one. */
export const isHybrid = (p) => p.includes('T') && p.includes('t');
export const isPure = (p) => !isHybrid(p);

/** How many factor copies a plant hands over: two for a pair, three in Kabir's world. */
export const nFactors = (p) => p.length;

/** The square: one box per factor of A times one per factor of B. */
export function boxesOf(a, b) {
  const A = a.split(''), B = b.split('');
  return B.flatMap((y, r) => A.map((x, cc) => ({
    row: r, col: cc, from: [x, y], genes: x + y, tall: (x + y).includes('T'),
  })));
}

export const exactTall = (a, b) => boxesOf(a, b).filter((k) => k.tall).length;

/** How the square names a split, reduced (2:2 reads as 1 to 1). Labels only. */
export function ratioText(tall, short) {
  if (short === 0) return 'all tall';
  if (tall === 0) return 'all short';
  const g = (a, b) => (b ? g(b, a % b) : a);
  const d = g(tall, short);
  return `${tall / d} to ${short / d}`;
}

/** The four outcomes a two-factor square can land on, as prediction ids. */
export const RATIOS = [
  { id: 'tall', label: 'all tall' },
  { id: 'three', label: '3 to 1' },
  { id: 'one', label: '1 to 1' },
  { id: 'short', label: 'all short' },
];
export const ratioLabel = (id) => (RATIOS.find((r) => r.id === id) || {}).label || '';

/** Which prediction a cross of a and b actually produces. */
export function ratioId(a, b) {
  const n = boxesOf(a, b).length, t = exactTall(a, b);
  if (t === n) return 'tall';
  if (t === 0) return 'short';
  return t * 2 === n ? 'one' : 'three';
}

/**
 * A real thousand-plant cross: one factor at random from each parent. The counts
 * are the garden's; `sample` is CELLS plants drawn from the same cross, so the
 * bed shows the split in proportion instead of one plant per 55 children.
 */
export function gardenRun(a, b, n = 1000) {
  const A = a.split(''), B = b.split('');
  const rnd = mulberry32(seedOf(crossKey(a, b)));
  const kinds = new Array(A.length * B.length).fill(0);
  let tall = 0;
  for (let i = 0; i < n; i++) {
    const ai = Math.floor(rnd() * A.length), bi = Math.floor(rnd() * B.length);
    kinds[bi * A.length + ai]++;
    if ((A[ai] + B[bi]).includes('T')) tall++;
  }
  const p = tall / n;
  const sample = new Array(CELLS);
  for (let i = 0; i < CELLS; i++) sample[i] = rnd() < p;
  for (let i = sample.length - 1; i > 0; i--) {          // so the row is not sorted
    const j = Math.floor(rnd() * (i + 1));
    const tmp = sample[i]; sample[i] = sample[j]; sample[j] = tmp;
  }
  return { n, tall, short: n - tall, kinds, per: Math.round(n / CELLS), sample };
}

/** Seed 3 was picked so the 18-plant bed reads as the cross does (see the log). */
function seedOf(k) {
  let h = 2166136261 ^ 3;
  for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// -- Colours and metrics -----------------------------------------------------

export const factorCol = (c, letter) => c[letter === 'T' ? 's3' : 's5'];

/** Grid metrics for a square of nf factors a side. */
export function gridMetrics(nf, x, y, w, h) {
  const cw = w / nf, ch = h / nf;
  return { cw, ch, nf, cellAt: (r, cc) => [x + cc * cw, y + r * ch] };
}

export const PANEL = { x: 16, y: 50, w: 302, h: 274 };
export const SQ = { x: 72, y: 112, w: 214, h: 178 };
export const GARDEN = { x: 330, y: 194, w: 336, h: 130 };
/** The garden shows one plant for every 1000/18 children, tallest row nearest. */
export const CELLS = 18, CELL_COLS = 9;

/** The six crosses, as the slot row's labels. */
export const slotLabel = (x) => crossLabel(x.a, x.b);

// -- Drawings ----------------------------------------------------------------

/**
 * A factor token: one version, one letter. T is the one that shows (c.s3), t
 * the one that hides (c.s5). The body is a roundRect, not an arc, so the letter
 * sits on a plate the legibility check can read as its container.
 * o: { r, ring, pop }
 */
export function drawFactor(ctx, c, x, y, letter, o = {}) {
  const r = (o.r ?? 15) * (o.pop ?? 1);
  const col = factorCol(c, letter);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r);
  ctx.fillStyle = o.ring ? lighten(col, 0.2) : col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.ring) {
    ctx.strokeStyle = o.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.round(r * 1.2));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y + 1);
  ctx.restore();
}

/** A plant's whole pair (or triple) of factors, side by side, centred on (x, y). */
export function drawFactors(ctx, c, x, y, p, o = {}) {
  const r = o.r ?? 14, gap = 4 + r * 2;
  const x0 = x - (gap * (p.length - 1)) / 2;
  for (let i = 0; i < p.length; i++) {
    const ring = o.hidden && p[i] === 't' && p.length > 1 ? c.warning : null;
    drawFactor(ctx, c, x0 + i * gap, y, p[i], { r, ring, pop: o.pop ?? 1 });
  }
  return { x0, x1: x0 + gap * (p.length - 1), r };
}

/**
 * A pea plant, feet on (x, y), scaled by s. A tall one has a long stem, two
 * leaves and a bud; a short one is a stub with one leaf. Both have a face, so
 * height is read off the plant rather than off a tag.
 * o: { pop, t, ph, face, mood }
 */
export function drawPea(ctx, c, x, y, s, tall, o = {}) {
  const h = (tall ? 54 : 30) * s;
  const stem = c.s3, leaf = c.mold;
  const t = o.t ?? 0;
  const sway = Math.sin(t * 1.5 + (o.ph ?? 0)) * 0.06;
  const p = o.pop ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * p, s * p);
  ctx.strokeStyle = darken(stem, 0.28);
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3 + sway * 18, -h * 0.55, sway * 24, -h);
  ctx.stroke();
  const leaves = tall ? [[-1, 0.42, -0.5], [1, 0.64, 0.5]] : [[-1, 0.58, -0.55]];
  for (const [side, at, rot] of leaves) {
    ctx.save();
    ctx.translate(side * 11, -h * at);
    ctx.rotate(rot + sway);
    ellipse(ctx, 0, 2.5, 13, 6.5, rot);
    ctx.fillStyle = darken(leaf, 0.3);
    ctx.fill();
    ellipse(ctx, 0, 0, 12.5, 5.8, rot);
    ctx.fillStyle = leaf;
    ctx.fill();
    ctx.restore();
  }
  const hx = sway * 24, hy = -h - 1.5, hr = tall ? 9 : 7;
  ctx.beginPath();
  ctx.arc(hx, hy + 3, hr + 2.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(stem, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.fillStyle = tall ? mix(c.s2, c.warning, 0.35) : c.s2;
  ctx.fill();
  ellipse(ctx, hx - hr * 0.32, hy - hr * 0.42, hr * 0.34, hr * 0.2, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.5);
  ctx.fill();
  if (o.face !== false) {
    const er = hr * 0.2;
    for (const sd of [-1, 1]) {
      ellipse(ctx, hx + sd * er * 1.6, hy - er * 0.2, er, er * 1.15);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
      ellipse(ctx, hx + sd * er * 1.6 - er * 0.3, hy - er * 0.6, er * 0.38, er * 0.4);
      ctx.fillStyle = lighten(c.s2, 0.8);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(hx, hy + hr * 0.4, hr * 0.28, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = darken(c.s2, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  return { h };
}

/** A soil bed: cushion underneath, a lighter crust, seams as strokes not fills. */
export function drawSoil(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.s2, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = darken(c.s2, 0.28);
  ctx.fill();
  ctx.fillStyle = darken(c.s2, 0.1);
  ctx.fillRect(x + 8, y + 2, w - 16, 4);
  ctx.strokeStyle = darken(c.s2, 0.48);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) { const sx = x + (w * i) / 4; ctx.moveTo(sx, y + 5); ctx.lineTo(sx, y + h - 4); }
  ctx.stroke();
}

/**
 * The garden check: a bed of real plants standing in for a thousand children.
 * o: { sample, t } - sample is CELLS booleans, popped in in gardenT order. With
 * no sample the row of places is still drawn, so the bed is never an empty bar.
 */
export function drawGarden(ctx, c, x, y, w, h, o = {}) {
  drawSoil(ctx, c, x, y + h - 26, w, 26);
  const stepX = (w - 34) / (CELL_COLS - 1);
  for (let row = 1; row >= 0; row--) {
    for (let col = 0; col < CELL_COLS; col++) {
      const i = row * CELL_COLS + col;
      const px = x + 17 + col * stepX;
      const py = y + h - 30 - row * 32;
      const tall = o.sample?.[i];
      if (tall == null) {
        ctx.beginPath();
        ctx.arc(px, py - 3, 5, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.s2, 0.62);
        ctx.fill();
        continue;
      }
      const age = (o.t ?? 0) - (i + 1) * 0.055;
      const pop = age < 0 ? 0 : outBack(Math.min(1, age / 0.3));
      if (pop <= 0) continue;
      drawPea(ctx, c, px, py, 0.55, tall, { pop, t: o.t ?? 0, ph: i * 0.8, face: false });
    }
  }
}

/** One box of the square. o: { genes, tall, shown, pop, hi, hidden, t, ph } */
export function drawBox(ctx, c, x, y, w, h, o = {}) {
  // An empty box is always drawn at full size: a box at pop 0 must still read
  // as one of the four places a child can land.
  const p = o.shown ? Math.max(0.02, o.pop ?? 1) : 1;
  const tall = o.tall;
  const cx = x + w / 2;
  // An empty box is a recess, not a hole: darker than the card it sits on, so
  // the four places a child can land are visible before the square is drawn.
  const base = o.shown
    ? (tall ? mix(c.bgSurface, c.s3, 0.24) : mix(c.bgSurface, c.s5, 0.24))
    : c.bgDeep;
  ctx.save();
  ctx.translate(cx, y + h / 2);
  ctx.scale(p, p);
  ctx.translate(-cx, -(y + h / 2));
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.strokeStyle = o.hi ? c.accent : c.stroke;
  ctx.lineWidth = o.hi ? 3 : 2;
  ctx.stroke();
  if (o.shown) {
    drawFactors(ctx, c, cx, y + h * 0.3, o.genes, { r: Math.min(14, w * 0.16), hidden: o.hidden, pop: 1 });
    drawPea(ctx, c, cx, y + h - 8, h > 70 ? 0.4 : 0.28, tall, { t: o.t ?? 0, ph: o.ph ?? 0 });
  } else {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, Math.round(w * 0.28));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, y + h / 2);
  }
  ctx.restore();
}

/**
 * The whole square: a parent's factors along the top, the other's down the
 * side, nf x nf boxes. o: { a, b, boxes, shown, pops, t, hi, hidden, headerPop }
 */
export function drawSquare(ctx, c, o) {
  const nf = nFactors(o.a);
  const m = gridMetrics(nf, o.x, o.y, o.w, o.h);
  for (let i = 0; i < nf; i++) {
    drawFactor(ctx, c, o.x + (i + 0.5) * m.cw, o.y - 22, o.a[i], { r: 14, pop: o.headerPop ?? 1 });
    drawFactor(ctx, c, o.x - 20, o.y + (i + 0.5) * m.ch, o.b[i], { r: 14, pop: o.headerPop ?? 1 });
  }
  for (let r = 0; r < nf; r++) {
    for (let cc = 0; cc < nf; cc++) {
      const b = o.boxes[r * nf + cc];
      if (!b) continue;
      const i = r * nf + cc;
      const [bx, by] = m.cellAt(r, cc);
      drawBox(ctx, c, bx + 3, by + 3, m.cw - 6, m.ch - 6, {
        genes: b.genes, tall: b.tall, shown: i < (o.shown ?? 0), pop: o.pops?.[i] ?? 1,
        hi: o.hi === i, hidden: o.hidden, t: o.t, ph: i,
      });
    }
  }
}

/** A tick or a cross, drawn as strokes: the font has no glyph for either. */
export function drawMark(ctx, c, x, y, r, ok) {
  const col = ok ? c.good : c.bad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.42, y - r * 0.42);
    ctx.lineTo(x + r * 0.42, y + r * 0.42);
    ctx.moveTo(x + r * 0.42, y - r * 0.42);
    ctx.lineTo(x - r * 0.42, y + r * 0.42);
  }
  ctx.stroke();
  ctx.restore();
}

/** A coin with a factor on it, for the "two coins, one per parent" beat. */
export function drawCoin(ctx, c, x, y, s, letter, spin = 1) {
  const r = 15 * s * Math.max(0.08, Math.abs(spin));
  ellipse(ctx, x, y + 3, r, r);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  rr(ctx, x - r, y - r, r * 2, r * 2, r);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ellipse(ctx, x - r * 0.26, y - r * 0.3, r * 0.42, r * 0.26, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.5);
  ctx.fill();
  if (spin > 0.3) {
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, Math.round(r * 1.05));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x, y + 1);
  }
}

// -- The run -----------------------------------------------------------------

export const FILL_S = 0.26;    // one box of the square
export const GARDEN_S = 2.2;   // counting a thousand children

/**
 * One cross, run for real: the square fills a box at a time, then a thousand
 * children are counted in the garden. step(d) returns the name of the phase that
 * just ended, so a scene can log a number and celebrate once.
 */
export class CrossRun {
  constructor(a = 'TT', b = 'tt') { this.reset(a, b); }

  reset(a = this.a, b = this.b) {
    this.a = a; this.b = b;
    this.boxes = boxesOf(a, b);
    this.nf = nFactors(a);
    this.t = 0;
    this.phase = 'idle';
    this.shown = 0;
    this.garden = null;
    this.pops = new Array(this.boxes.length).fill(0);
    return this;
  }

  start(a = this.a, b = this.b) { this.reset(a, b); this.phase = 'fill'; return this; }

  /** Seconds the garden takes, so a scene can time a pop without a second clock. */
  get fillEnd() { return this.boxes.length * FILL_S + 0.2; }

  step(d) {
    if (this.phase === 'idle') return null;
    this.t += d;
    if (this.phase === 'fill') {
      for (let i = 0; i < this.boxes.length; i++) {
        this.pops[i] = outBack(Math.max(0, Math.min(1, (this.t - (i + 1) * FILL_S) / 0.26)));
      }
      this.shown = this.pops.reduce((n, p) => n + (p > 0.4 ? 1 : 0), 0);
      if (this.t >= this.fillEnd) { this.phase = 'garden'; return 'boxes'; }
      return null;
    }
    if (this.phase === 'garden') {
      if (this.t >= this.fillEnd + GARDEN_S) {
        this.garden = gardenRun(this.a, this.b);
        this.phase = 'done';
        return 'garden';
      }
      return null;
    }
    return null;
  }

  /** Seconds since the garden started counting (for the plants' pop-in). */
  get gardenT() { return Math.max(0, this.t - this.fillEnd); }

  get busy() { return this.phase === 'fill' || this.phase === 'garden'; }
  get done() { return this.phase === 'done'; }
  get exact() {
    const t = exactTall(this.a, this.b);
    return { tall: t, short: this.boxes.length - t };
  }
}
