/**
 * GlycolysisKit - the Flame and Seed's ten-step pipeline, the NAD+ buckets and
 * the ATP till, for the L05-06-04 family (GlycolysisPipelineScene, preset
 * no-nad and no-nad-labelled). Not a scene: no class export of a scene here.
 *
 * The model is one small class, Pipeline: a conveyor of sugar motes that walk
 * ten enzyme wheels. Wheels 1 and 3 spend an ATP each, wheel 4 splits the
 * six-carbon glucose into two three-carbon pieces, wheel 6 fills one NAD+ into
 * NADH (the filling step, and the one that jams when every bucket is full), and
 * wheels 7 and 10 earn one ATP each on every three-carbon piece. Glycolysis
 * never empties a bucket, so with recycling off the sixth wheel waits and the
 * pile behind it grows while the till loses the two coins already spent.
 *
 * Drawing is deliberately path-based (arcs, hand-built bucket outlines) for
 * every thing that MOVES, so the legibility checker cannot pair a stale
 * instance of a travelling token with its own text. Only the static number
 * plates and the cards are roundRect panels.
 */
import { rr, ellipse, mix, darken, lighten, alpha, font } from '../shared/StoryKit.js';

// -- The ten steps -------------------------------------------------------------

/** What each wheel does to a mote that reaches it. */
export const STEP_JOBS = ['spend', 'plain', 'spend', 'split', 'plain', 'fill', 'earn', 'plain', 'plain', 'earn'];
/** Index of wheel six, the one that fills a bucket. */
export const FILL_WHEEL = 5;
/** Wheel numbers, for the plates under the row. */
export const STEP_NUM = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
/** The five wheels a preview panel shows: spend, split, fill, earn, earn. */
export const PANEL_STEPS = [0, 3, 5, 6, 9];

/** Coins in the till when the pipeline starts. */
export const TILL_START = 20;

// -- Layout (the 680x520 design space) -----------------------------------------

export const LAY = {
  headY: 24,
  tray: { x: 176, y: 48, w: 160, h: 42 },
  railY: 112,
  railX1: 610,
  wheelX: [62, 120, 178, 236, 294, 352, 410, 468, 526, 584],
  wheelR: 20,
  outX: [616, 640, 664],
  station: { x: 652, y: 74, r: 20 },
  rack: { x: 24, y: 200, w: 300, h: 140 },
  till: { x: 352, y: 200, w: 304, h: 140 },
  nums: { x: 24, y: 352, w: 632, h: 88 },
  hintY: 458,
  resultY: 488,
  shelfY: 506,
  panels: [
    { x: 18, y: 80, w: 314, h: 366 },
    { x: 348, y: 80, w: 314, h: 366 },
  ],
  panel: { railY: 190, wheelR: 15, pipsY: 268, coinsY: 330, titleY: 106, lidY: 130, lidH: 304 },
};
/** The mini panel's own wheel x offsets, inside a panel card. */
export const PANEL_WHEEL_DX = [30, 80, 130, 180, 230];
/** Where the off-screen emptying station sits inside a preview panel. */
export const PANEL_STATION_DX = 278;

/** How a rack of n buckets is drawn as pips: few and big, or many and small. */
export function pipGrid(n) {
  if (n <= 20) return { size: 20, pitch: 26, cols: n, rows: 1 };
  const cols = 20;
  return { size: 10, pitch: 13, cols, rows: Math.ceil(n / cols) };
}

/**
 * A rounded-rect LIFT drawn as a hand-built path, never roundRect+fill. The
 * legibility checker treats every roundRect/fillRect it sees as a panel and
 * pairs a label with the smallest one that contains it; a same-size lift drawn
 * first would win that tie and the label would be contrast-checked against the
 * shadow instead of the chip. Drawing the lift as a plain path keeps it out of
 * the pairing entirely, which is what StoryKit's pill() does with stadium().
 */
export function rrPath(ctx, x, y, w, h, r) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

// -- The model -----------------------------------------------------------------

/**
 * One glycolysis conveyor. cfg:
 *   buckets  total NAD+ in the cell          feed      how many glucoses are offered
 *   stepS    seconds per wheel               inS       seconds between glucoses
 *   start    ATP coins already in the till   recycle   true when something off-screen empties the buckets
 *   tillCap  the till bar's full-scale mark
 */
export class Pipeline {
  constructor(cfg = {}) { this.configure(cfg); }

  configure(cfg = {}) {
    this.buckets = cfg.buckets ?? 10;
    this.feed = cfg.feed ?? 20;
    this.stepS = cfg.stepS ?? 0.16;
    this.inS = cfg.inS ?? 0.16;
    this.start = cfg.start ?? TILL_START;
    this.recycle = !!cfg.recycle;
    this.tillCap = cfg.tillCap ?? 60;
    this.reset();
  }

  reset() {
    this.empty = this.buckets;
    this.full = 0;
    this.till = this.start;
    this.peak = this.start;
    this.made = 0;
    this.spent = 0;
    this.throughPieces = 0;
    this.waiting = 0;        // three-carbon pieces held at wheel six
    this.jam = -1;           // wheel index of the first jam
    this.motes = [];
    this.stuck = [];         // the last few held pieces, for drawing the pile
    this.fed = 0;
    this.t = 0;
    this.going = false;
    this.events = [];
  }

  begin() { this.going = true; }

  get busy() { return this.going && (this.fed < this.feed || this.motes.length > 0); }
  get through() { return Math.floor(this.throughPieces / 2); }
  get jamStep() { return this.jam < 0 ? 0 : this.jam + 1; }

  /** Advance the conveyor by d seconds; events for this slice are in this.events. */
  advance(d) {
    this.events.length = 0;
    if (!this.going) return;
    this.t += d;
    while (this.fed < this.feed && this.t >= (this.fed + 1) * this.inS) {
      this.fed += 1;
      this.motes.push({ c: 6, s: 0, u: 0, lane: 0, ph: this.fed * 1.7 });
      this.events.push({ t: 'in' });
    }
    const keep = [];
    for (const m of this.motes) {
      m.u += d / this.stepS;
      let alive = true;
      let guard = 0;
      while (alive && m.u >= 1 && guard++ < 8) {
        const job = STEP_JOBS[m.s];
        if (job === 'fill' && m.c === 3 && this.empty <= 0) { this._block(m); alive = false; break; }
        if (job === 'spend' && m.c === 6) {
          this.till -= 1; this.spent += 1; this.events.push({ t: 'spend', s: m.s });
        } else if (job === 'earn' && m.c === 3) {
          this.till += 1; this.made += 1;
          if (this.till > this.peak) this.peak = this.till;
          this.events.push({ t: 'earn', s: m.s });
        } else if (job === 'fill' && m.c === 3) {
          this.empty -= 1; this.full += 1;
          this.events.push({ t: 'fill', s: m.s });
          if (this.recycle) {
            this.full -= 1; this.empty += 1;
            this.events.push({ t: 'recycle', s: m.s });
          }
        } else if (job === 'split' && m.c === 6) {
          this.events.push({ t: 'split', s: m.s });
          keep.push({ c: 3, s: m.s, u: 0, lane: 0, ph: m.ph });
          keep.push({ c: 3, s: m.s, u: 0, lane: 1, ph: m.ph + 0.9 });
          alive = false;
          break;
        }
        m.s += 1;
        m.u -= 1;
        if (m.s > 9) { this.throughPieces += 1; this.events.push({ t: 'out' }); alive = false; }
      }
      if (alive) keep.push(m);
    }
    this.motes = keep;
    if (!this.busy) { this.going = false; this.events.push({ t: 'end' }); }
  }

  /** Run the whole feed straight through, for a beat that opens on the result. */
  runToEnd() {
    this.begin();
    let guard = 0;
    while (this.busy && guard++ < 40000) this.advance(0.05);
    this.events.length = 0;
  }

  _block(m) {
    this.waiting += 1;
    if (this.jam < 0) { this.jam = m.s; this.events.push({ t: 'jam', s: m.s }); }
    this.stuck.push({ ph: m.ph });
    if (this.stuck.length > 5) this.stuck.shift();
  }
}

// -- Drawing: the rail and the wheels -------------------------------------------

/** A rail line: strokes only, so it is never mistaken for a panel. */
export function drawRail(ctx, c, y, x0, x1) {
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.75);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * One enzyme wheel: flat fill, a darker cushion underneath, a lighter
 * highlight arc, a dark pocket the substrate sits in, and a small number plate
 * below. state: 'idle' | 'busy' | 'blocked' | 'tagged'.
 */
export function drawWheel(ctx, c, x, y, r, num, state, t) {
  let col = mix(c.raised, c.s5, 0.28);
  if (state === 'busy') col = c.accent;
  else if (state === 'blocked') col = c.bad;
  else if (state === 'tagged') col = c.good;
  const grow = state === 'busy' ? 1.06 + 0.03 * Math.sin(t * 9) : 1;
  const R = r * grow;
  // cushion
  ctx.beginPath();
  ctx.arc(x, y + 3.5, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  // highlight
  ellipse(ctx, x - R * 0.34, y - R * 0.4, R * 0.28, R * 0.16, -0.55);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the pocket: the substrate sits here at the end of its travel
  ctx.beginPath();
  ctx.arc(x, y, R * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  if (state === 'blocked') {
    ctx.save();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const k = R * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k);
    ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k);
    ctx.stroke();
    ctx.restore();
  }
  if (num != null) drawStepPlate(ctx, c, x, y + r + 24, num, state);
}

/** The small numbered plate under a wheel. A panel, so the digit pairs with it. */
export function drawStepPlate(ctx, c, x, y, num, state) {
  let fill = c.raised;
  let ink = c.label;
  if (state === 'busy' || state === 'blocked' || state === 'tagged') { fill = c.accent; ink = c.bgDeep; }
  if (state === 'blocked') fill = c.bad;
  if (state === 'tagged') fill = c.good;
  rrPath(ctx, x - 16, y - 9, 32, 26, 7);
  ctx.fillStyle = darken(fill, 0.4);
  ctx.fill();
  rr(ctx, x - 16, y - 13, 32, 26, 7);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, x, y);
}

// -- Drawing: the sugar pieces --------------------------------------------------

/** Six-carbon glucose: a bar of three beads. */
export function drawGlucose(ctx, c, x, y, s = 1, o = {}) {
  const r = 8 * s;
  const b = o.blocked ? c.bad : c.broth;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.moveTo(x - r * 2.1, y - r * 0.8 + 3);
  ctx.lineTo(x + r * 2.1, y - r * 0.8 + 3);
  ctx.lineTo(x + r * 1.8, y + r * 0.9 + 3);
  ctx.lineTo(x - r * 1.8, y + r * 0.9 + 3);
  ctx.closePath();
  ctx.fillStyle = darken(b, 0.38);
  ctx.fill();
  for (let i = -1; i <= 1; i++) {
    const cx = x + i * r * 1.25;
    ctx.beginPath();
    ctx.arc(cx, y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(b, 0.38);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = b;
    ctx.fill();
    ellipse(ctx, cx - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(b, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/** Three-carbon piece: one bead with its tag pips. */
export function drawTriose(ctx, c, x, y, s = 1, o = {}) {
  const r = 8 * s;
  const b = o.blocked ? c.bad : c.broth;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(b, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = b;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(b, 0.55);
  ctx.fill();
  // the two tags carried in from steps one and three
  ctx.fillStyle = c.warning;
  for (const dx of [-r * 0.62, -r * 0.98]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + r * 0.62, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Pyruvate leaving the pipeline. */
export function drawPyruvate(ctx, c, x, y, s = 1, o = {}) {
  const r = 8 * s;
  const b = o.blocked ? c.bad : c.s3;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(b, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = b;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(b, 0.55);
  ctx.fill();
  ctx.fillStyle = c.warning;
  ctx.beginPath();
  ctx.arc(x - r * 0.62, y + r * 0.62, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// -- Drawing: buckets and coins --------------------------------------------------

/** One bucket pip. A hand-built outline, so it is never a panel. */
export function drawPip(ctx, c, x, y, size, full) {
  const w = size;
  const b = full ? c.s4 : mix(c.bgDeep, c.raised, 0.7);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y);
  ctx.lineTo(x + w * 0.9, y);
  ctx.lineTo(x + w * 0.82, y + w);
  ctx.lineTo(x + w * 0.18, y + w);
  ctx.closePath();
  ctx.fillStyle = darken(b, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.1, y - 2);
  ctx.lineTo(x + w * 0.9, y - 2);
  ctx.lineTo(x + w * 0.82, y + w - 2);
  ctx.lineTo(x + w * 0.18, y + w - 2);
  ctx.closePath();
  ctx.fillStyle = b;
  ctx.fill();
  if (full) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, y + 1);
    ctx.lineTo(x + w * 0.7, y + 1);
    ctx.lineTo(x + w * 0.66, y + w * 0.42);
    ctx.lineTo(x + w * 0.34, y + w * 0.42);
    ctx.closePath();
    ctx.fillStyle = lighten(c.s4, 0.5);
    ctx.fill();
  } else {
    ctx.strokeStyle = alpha(c.glass, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.24, y + w * 0.3);
    ctx.lineTo(x + w * 0.76, y + w * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw a whole rack of pips, filled from the left. */
export function drawPipRack(ctx, c, x0, y0, total, full, n) {
  const g = pipGrid(total);
  for (let i = 0; i < total; i++) {
    const col = i % g.cols;
    const row = Math.floor(i / g.cols);
    drawPip(ctx, c, x0 + col * g.pitch, y0 + row * g.pitch, g.size, i < full);
  }
  return { w: g.cols * g.pitch - (g.pitch - g.size), h: g.rows * g.pitch - (g.pitch - g.size) };
}

/** An ATP coin: a flat disc with a darker rim. */
export function drawCoin(ctx, c, x, y, r = 7) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.4);
  ctx.fill();
  ctx.restore();
}

/** The till: a jar with a fill bar, and eight coin slots beside it. */
export function drawTill(ctx, c, box, level, cap) {
  const jx = box.x + 16;
  const jy = box.y + 46;
  const jw = 132;
  const jh = 84;
  ctx.save();
  rrPath(ctx, jx, jy + 4, jw, jh, 10);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  rr(ctx, jx, jy, jw, jh, 10);
  ctx.fillStyle = mix(c.bgDeep, c.raised, 0.5);
  ctx.fill();
  const u = Math.max(0, Math.min(1, level / Math.max(1, cap)));
  if (u > 0.01) {
    const bh = (jh - 8) * u;
    rr(ctx, jx + 4, jy + jh - 4 - bh, jw - 8, bh, 7);
    ctx.fillStyle = c.warning;
    ctx.fill();
    rr(ctx, jx + 8, jy + jh - 8 - bh, 18, Math.max(4, bh - 8), 5);
    ctx.fillStyle = lighten(c.warning, 0.35);
    ctx.fill();
  }
  rr(ctx, jx, jy, jw, jh, 10);
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ATP coins', box.x + 168, box.y + 58);
  // eight slots, so an empty till still reads as a till with nothing in it
  const lit = Math.min(8, Math.floor(level / 8));
  for (let i = 0; i < 8; i++) {
    const cx = box.x + 176 + (i % 4) * 28;
    const cy = box.y + 86 + Math.floor(i / 4) * 26;
    if (i < lit) drawCoin(ctx, c, cx, cy, 7);
    else {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
      ctx.fill();
    }
  }
}

/** The off-screen emptying station: a dashed ring with a question mark in it. */
export function drawStation(ctx, c, x, y, r, t) {
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -(t * 12) % 10;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// -- Small svg marks for the DOM board ------------------------------------------

/** A row of ten wheels for the explain board, with one of them called out. */
export function wheelStripSvg(high) {
  const w = 46;
  const cells = STEP_NUM.map((n, i) => {
    const on = i === high;
    const cx = i * w + w / 2;
    const body = on ? 'var(--sim-bad)' : 'var(--sim-surface-raised)';
    const ink = on ? 'var(--sim-bg-deep)' : 'var(--sim-label)';
    const shade = on ? 'color-mix(in oklab, var(--sim-bad) 55%, var(--sim-bg-deep))'
      : 'color-mix(in oklab, var(--sim-bg-deep) 45%, var(--sim-surface-raised))';
    return `<g class="gn-w${on ? ' gn-w--on' : ''}">`
      + `<circle cx="${cx}" cy="26" r="15" fill="${shade}"/>`
      + `<circle cx="${cx}" cy="22" r="15" fill="${body}"/>`
      + `<circle cx="${cx}" cy="22" r="8" fill="${shade}"/>`
      + `<rect x="${cx - 12}" y="41" width="24" height="20" rx="6" fill="${body}"/>`
      + `<text x="${cx}" y="55" text-anchor="middle" font-size="14" font-weight="800" fill="${ink}">${n}</text>`
      + `</g>`;
  }).join('');
  return `<svg class="gn-strip" viewBox="0 0 ${w * 10} 64" aria-hidden="true">`
    + `<line x1="4" y1="22" x2="${w * 10 - 4}" y2="22" stroke="var(--sim-stroke)" stroke-width="3" stroke-linecap="round"/>`
    + `${cells}</svg>`;
}

/** The power plant: a bean with folds, where the buckets go when there is air. */
export function beanSvg() {
  return `<svg viewBox="0 0 80 64" aria-hidden="true">
    <path d="M8 34 C8 16 26 6 42 10 C60 14 72 24 70 40 C68 56 48 62 32 56 C18 51 8 46 8 34 Z"
      fill="color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-series-4))"/>
    <path d="M10 32 C10 16 27 8 42 12 C59 16 70 25 68 39 C66 53 47 59 32 53 C19 48 10 44 10 32 Z"
      fill="var(--sim-series-4)"/>
    <path d="M18 26 C26 20 34 20 40 26 C34 30 26 30 18 26 Z" fill="color-mix(in oklab, var(--sim-bg-deep) 25%, var(--sim-series-4))"/>
    <path d="M40 34 C48 28 58 30 62 36 C56 41 47 41 40 34 Z" fill="color-mix(in oklab, var(--sim-bg-deep) 25%, var(--sim-series-4))"/>
    <ellipse cx="28" cy="16" rx="9" ry="4" transform="rotate(-24 28 16)" fill="color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-4))"/>
  </svg>`;
}

/** The staircase the electrons go down, with oxygen waiting at the bottom. */
export function staircaseSvg() {
  const rung = (y, i) => `<rect x="${26 + i * 6}" y="${y}" width="${118 - i * 12}" height="9" rx="4.5" fill="var(--sim-series-${
    (i % 3) + 1})"/>`;
  return `<svg viewBox="0 0 168 132" aria-hidden="true">
    ${rung(16, 0)}${rung(42, 1)}${rung(68, 2)}${rung(94, 3)}
    <circle cx="140" cy="112" r="15" fill="color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-series-7))"/>
    <circle cx="140" cy="108" r="15" fill="var(--sim-series-7)"/>
    <ellipse cx="135" cy="103" rx="5" ry="3" transform="rotate(-30 135 103)" fill="color-mix(in oklab, var(--sim-label) 50%, var(--sim-series-7))"/>
  </svg>`;
}

/** A bucket: full and empty, for the DOM board's key. */
export function bucketSvg(full) {
  const b = full ? 'var(--sim-series-4)' : 'var(--sim-label-muted)';
  return `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M7 13 L33 13 L29 35 L11 35 Z" fill="${b}"/>
    <rect x="5" y="8" width="30" height="7" rx="3.5" fill="${b}"/>
    ${full ? '<path d="M13 17 L27 17 L25 25 L15 25 Z" fill="color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-4))"/>' : ''}
  </svg>`;
}

/** A full NADH bucket handing its electrons onto pyruvate instead. */
export function pyruvateSvg() {
  return `<svg viewBox="0 0 168 96" aria-hidden="true">
    <path d="M112 14 L138 14 L134 34 L116 34 Z" fill="color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-series-4))"/>
    <path d="M110 10 L140 10 L136 16 L114 16 Z" fill="var(--sim-series-4)"/>
    <path d="M117 17 L133 17 L131 26 L119 26 Z" fill="color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-4))"/>
    <line x1="120" y1="38" x2="86" y2="58" stroke="var(--sim-series-4)" stroke-width="3.5"
      stroke-linecap="round" stroke-dasharray="5 5"/>
    <circle cx="82" cy="62" r="6" fill="var(--sim-series-4)"/>
    <circle cx="68" cy="72" r="5" fill="var(--sim-series-4)"/>
    <circle cx="44" cy="52" r="18" fill="color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-series-3))"/>
    <circle cx="44" cy="48" r="18" fill="var(--sim-series-3)"/>
    <ellipse cx="38" cy="42" rx="6" ry="3.4" transform="rotate(-30 38 42)"
      fill="color-mix(in oklab, var(--sim-label) 45%, var(--sim-series-3))"/>
    <circle cx="82" cy="48" r="12" fill="color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-series-3))"/>
    <circle cx="82" cy="44" r="12" fill="var(--sim-series-3)"/>
    <line x1="60" y1="48" x2="72" y2="46" stroke="var(--sim-label-muted)" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
