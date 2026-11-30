/**
 * TurgorKit - the plant cell, the blood cell, the glass dish, the seedling, the
 * skin seen edge on and the water crossings, for the L05-02-04 scenes
 * (TurgorScene, -labelled, -no-fence). Not a scene: no class export.
 *
 * The model, in one line: water moves from the side with more water per solute
 * to the side with less, until the two match.
 *
 *   dV/dt = k * (solute - bath * V) / V
 *
 * k is 0.016 through water channels and 0.004 through the plain bilayer alone,
 * so a channelled cell is about four times quicker. A fenced cell can push back
 * once its skin is hard against the fence, and that push is the turgor pressure;
 * a skin with nothing behind it just swells until it tears.
 *
 * Colours come from theme tokens only (the closed set StoryKit.loadColors
 * reads). Flat fill, one darken() cushion 3-5 px under, one lighten() highlight.
 */
import {
  pill, mix, alpha, lighten, darken, font, rr, ellipse, blob, drawCard,
  mulberry32, outBack,
} from '../shared/StoryKit.js';

// -- The numbers ----------------------------------------------------------------

/** Solute units inside a resting plant cell: the whole of the "inside saltier". */
export const SOLUTE = 8;
/** dV/dt coefficient through water channels (aquaporins). */
export const K_CHANNELS = 0.016;
/** ...and through the plain bilayer alone, four times slower. */
export const K_PLAIN = 0.004;
/** Strong salt water: saltier than any cell, so water can only leave. */
export const SALT = 14;
/** Slightly salty water (soil water): the cells-pumps beat, where either way can happen. */
export const MILD = 4.5;
/** What the inside is left at when the pumps rest: barely anything. */
export const FLAT = 0.6;
export const V_REST = 1;
export const V_MAX = 1.25;              // the fence's limit: the skin cannot pass it
export const V_MIN = 0.5;               // the smallest a cell can get
export const V_BURST = 1.15;            // a skin with nothing behind it tears here
export const V_DETACH = 0.8;            // below this the skin lets go of the fence
export const P_MAX = SOLUTE / V_MAX;    // 6.4 atm: the pressure that stops the inflow
export const PRESSURE_RUN = 0.45;       // seconds for the pressure to climb once loaded
export const SETTLE_S = 1.1;            // the tail of a run: the spray lands, chips settle

const SEED = 9;
const rnd = mulberry32(SEED);
/** Fixed scatter for the solute and water dots, so two cells of the run match. */
export const SPECKS = Array.from({ length: 14 }, () => [rnd(), rnd(), rnd()]);

// -- The cell -------------------------------------------------------------------

/**
 * One cell in a bath.
 *   kind     'plant' | 'blood' - only changes how it is drawn
 *   fence    true for a plant cell, false for a blood cell
 *   bath     the bath's saltiness (0 = pure water)
 *   channels true for a skin with water channels in it
 *   solute   the inside's saltiness, which the pumps hold up
 * The scene reads: V, P, burst, finished (the run time), how, and the held
 * readouts shownP / shownW / shownS, so on-screen numbers change about once a
 * second rather than every frame.
 */
export class Cell {
  constructor(o = {}) {
    this.kind = o.kind ?? 'plant';
    this.fence = o.fence ?? (this.kind === 'plant');
    this.channels = o.channels ?? true;
    this.bath = o.bath ?? 0;
    this.solute = o.solute ?? SOLUTE;
    /** Presentational speed: 1 unless a beat compresses a slow, un-timed run. */
    this.rate = o.rate ?? 1;
    this.reset();
  }

  reset(o = {}) {
    if (o.kind !== undefined) { this.kind = o.kind; if (o.fence === undefined) this.fence = o.kind === 'plant'; }
    if (o.fence !== undefined) this.fence = o.fence;
    if (o.channels !== undefined) this.channels = o.channels;
    if (o.bath !== undefined) this.bath = o.bath;
    if (o.solute !== undefined) this.solute = o.solute;
    if (o.rate !== undefined) this.rate = o.rate;
    this.V = V_REST;
    this.P = 0;
    this.load = 0;
    this.t = 0;         // lifetime clock: drives the burst spray and the flow
    this.runT = 0;      // seconds this run has taken: what the tapes show
    this.age = 0;
    this.running = false;
    this.settle = 0;
    this.burst = false;
    this.finished = -1;
    this.how = '';
    this.shownP = '0.0';
    this.shownW = '0%';
    this.shownS = 'at rest';
    return this;
  }

  get busy() { return this.running || this.settle > 0; }
  get done() { return this.finished >= 0; }
  get firm() { return this.P >= P_MAX * 0.98; }
  get detached() { return this.V < V_DETACH; }
  /** True when the bath is saltier than the inside: water can only leave. */
  get outward() { return this.bath * this.V > this.solute; }
  /** The same question asked before the run starts, at the resting volume. */
  get outwardNow() { return this.bath * V_REST > this.solute; }

  /** Put the cell back at rest and let it run. False if it has already run. */
  go() {
    if (this.done) return false;
    this.running = true;
    this.age = 0;
    this.runT = 0;
    return true;
  }

  /** Keep a settled cell moving, for a beat that changes the bath under it. */
  keepGoing() {
    if (this.burst) return false;
    this.running = true;
    this.age = 0;
    return true;
  }

  /** Jump straight to the outcome, for a beat that shows the result, not the run. */
  snap() {
    this.V = this.outwardNow
      ? Math.max(V_MIN, this.solute / Math.max(this.bath, 1e-6))
      : (this.fence ? V_MAX : V_BURST);
    if (!this.outwardNow && !this.fence) this.burst = true;
    this.P = (!this.outwardNow && this.fence) ? P_MAX : 0;
    this.finished = this._timeToSettle();
    this.how = this.burst ? 'burst' : this.firm ? 'firm' : this.detached ? 'plasmolysis' : 'still';
    this._read();
    return this;
  }

  /** The same law, walked with small steps: how long this cell would take. */
  _timeToSettle() {
    const k = (this.channels ? K_CHANNELS : K_PLAIN) * this.rate;
    let V = V_REST;
    let t = 0;
    for (let i = 0; i < 3000; i++) {
      V += k * ((this.solute - this.bath * V) / V) * 0.01;
      t += 0.01;
      if (Math.abs(V - this.V) < 0.002) break;
      if (V > V_BURST * 1.3 || V < V_MIN * 0.7) break;
    }
    return t + (this.firm ? PRESSURE_RUN : 0);
  }

  step(d) {
    this.t += d;
    if (this.settle > 0) this.settle = Math.max(0, this.settle - d);
    if (!this.running) return;
    this.age += d;
    this.runT += d;
    this._run(d);
    this._read();
  }

  _run(d) {
    const flow = (this.solute - this.bath * this.V) / this.V;
    const k = (this.channels ? K_CHANNELS : K_PLAIN) * this.rate * flow;
    if (flow > 0) {
      if (this.fence) {
        if (this.V < V_MAX) this.V = Math.min(V_MAX, this.V + k * d);
        if (this.V >= V_MAX - 1e-9) {
          // The skin is hard against the fence: the pressure climbs until it
          // balances the pull of osmosis, and from there on as much water
          // leaves as arrives. The volume stops; the crossings do not.
          this.load += d;
          const target = this.solute / V_MAX;
          this.P = target * Math.min(1, this.load / PRESSURE_RUN);
          if (this.load >= PRESSURE_RUN) this._finish('firm');
        }
      } else {
        this.V += k * d;
        if (this.V >= V_BURST) { this.V = V_BURST; this.burst = true; this._finish('burst'); }
      }
    } else {
      // Water leaving: the skin goes slack, so there is no pressure at all.
      // The last stretch of the approach is exponential and takes tens of
      // seconds, so the run is called over 0.05 of the rest volume from the
      // balance point and the cell is set exactly there.
      this.P = 0;
      const stop = this.bath > 0 ? Math.max(V_MIN, this.solute / this.bath) : V_MIN;
      this.V = Math.max(stop, this.V + k * d);
      if (this.V <= stop + 0.05) {
        this.V = stop;
        this._finish(this.detached ? 'plasmolysis' : 'still');
      }
    }
  }

  _finish(how) {
    this.running = false;
    this.settle = SETTLE_S;
    if (this.finished < 0) { this.finished = this.runT; this.how = how; }
  }

  /** Held readouts, so an on-screen number changes about once a second. */
  _read() {
    this.shownP = this.P >= 0.05 ? this.P.toFixed(1) : '0.0';
    this.shownW = `${this.V >= 1 ? '+' : ''}${Math.round((this.V - V_REST) * 100)}%`;
    this.shownS = this.burst ? 'burst'
      : this.firm ? 'firm'
        : this.detached ? 'skin off fence'
          : this.running ? (this.outward ? 'shrinking' : 'swelling')
            : this.P > 0.05 ? 'firm' : 'at rest';
  }
}

// -- A membrane crossing (the labelled scene's first beat) ------------------------

/** Water molecules walking across a patch of skin, and how long it takes. */
export class Crossing {
  constructor(o = {}) {
    this.n = o.n ?? 3;
    this.speed = o.speed ?? 0.52;      // molecules per second through the plain bilayer
    this.channels = o.channels ?? false;
    this.reset();
  }

  reset() {
    this.sent = 0;
    this.t = 0;
    this.running = false;
    this.settle = 0;
    this.doneT = -1;
  }

  get busy() { return this.running || this.settle > 0; }
  get done() { return this.doneT >= 0; }
  get rate() { return this.channels ? this.speed * 4 : this.speed; }

  go() { this.reset(); this.running = true; return this; }

  step(d) {
    this.t += d;
    if (this.settle > 0) this.settle = Math.max(0, this.settle - d);
    if (!this.running) return;
    this.sent = Math.min(this.n, this.sent + this.rate * d);
    if (this.sent >= this.n) { this.running = false; this.doneT = this.t; this.settle = 0.9; }
  }

  /** Where the kth molecule is: 0 at the bath side, 1 inside. -1 before it starts. */
  u(k) {
    // Nothing has been sent yet, so the free-running clock must not draw water
    // on the cell side: the beat would show the comparison already made, with
    // both gauges still reading "not yet". drawFlow carries the same guard.
    if (!this.running && !this.done) return -1;
    const dur = 1 / this.rate;
    const p = this.t - k * dur;
    if (p < 0) return -1;
    return this.done ? 1 : Math.min(1, p / dur);
  }
}

// -- Drawing: the glass dish -----------------------------------------------------

/**
 * A glass dish of bath. box = {x, y, w, h}; o = { salt, surface, t }.
 * The water is an opaque mix (never alpha under a label) and the salt dots
 * grow with the bath's saltiness.
 */
export function drawDish(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const surf = y + (o.surface ?? 48);
  rr(ctx, x, y + 6, w, h, 16);
  ctx.fillStyle = darken(c.bgDeep, 0.22);
  ctx.fill();
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.7);
  ctx.fill();
  rr(ctx, x + 7, surf, w - 14, h - 7 - (surf - y), 11);
  ctx.fillStyle = mix(c.water, c.bgSurface, o.salt > 0 ? 0.58 : 0.7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 9, surf + 2);
  ctx.lineTo(x + w - 9, surf + 2);
  ctx.strokeStyle = c.water;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 14, surf - 3);
  ctx.lineTo(x + w - 14, surf - 3);
  ctx.strokeStyle = lighten(c.water, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  const n = Math.round((o.salt / SALT) * 8);
  const r2 = mulberry32(31);
  for (let i = 0; i < n; i++) {
    const px = x + 18 + r2() * (w - 36);
    const py = surf + 16 + r2() * Math.max(10, h - (surf - y) - 34);
    ctx.beginPath();
    ctx.arc(px, py + Math.sin(o.t * 1.4 + i * 2) * 2, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  rr(ctx, x, y, w, h, 16);
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 4;
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 12);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.45), 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// -- Drawing: the cell ------------------------------------------------------------

/** A plant cell's skin is membrane blue; a blood cell's is its own red. */
export function skinCol(c, cell) {
  return cell.kind === 'blood' ? c.meat : c.s1;
}

function pathFor(ctx, cx, cy, r, square) {
  if (square) rr(ctx, cx - r, cy - r * 0.94, r * 2, r * 1.88, r * 0.55);
  else { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); }
}

const PLANK = 17;             // the spacing of the cellulose plank marks

/** The cellulose fence: a thick ring with plank marks, or a dashed ghost. */
function drawFence(ctx, c, cx, cy, R, square, o = {}) {
  const w = 13;
  if (o.ghost) {
    ctx.save();
    ctx.setLineDash([7, 7]);
    pathFor(ctx, cx, cy, R + w, square);
    ctx.strokeStyle = alpha(c.mold, 0.8);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    return;
  }
  pathFor(ctx, cx, cy + 5, R + w, square);
  ctx.fillStyle = darken(c.mold, 0.34);
  ctx.fill();
  pathFor(ctx, cx, cy, R + w, square);
  ctx.fillStyle = c.mold;
  ctx.fill();
  ctx.save();
  pathFor(ctx, cx, cy, R + w, square);
  ctx.clip();
  ctx.beginPath();
  for (let d = -R - w - PLANK; d <= R + w + PLANK; d += PLANK) {
    ctx.moveTo(cx + d, cy - R - w - 2); ctx.lineTo(cx + d, cy + R + w + 2);
    ctx.moveTo(cx - R - w - 2, cy + d); ctx.lineTo(cx + R + w + 2, cy + d);
  }
  ctx.strokeStyle = darken(c.mold, 0.24);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  pathFor(ctx, cx, cy, R + 1.5, square);
  ctx.strokeStyle = lighten(c.mold, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A water channel (aquaporin) drawn as a gate across the skin. */
function drawChannel(ctx, c, x, y, ang, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  for (const dx of [-11, 3]) {
    rr(ctx, dx, -6, 8, 18, 3);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    rr(ctx, dx, -9, 8, 18, 3);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.55);
  ctx.fill();
  ctx.restore();
}

/** Where the water channels sit on a skin, and which way each gate lies. */
function channelSpots(cx, cy, r, square) {
  if (square) {
    const h = r * 0.94;
    return [
      [cx - r * 0.44, cy - h, 0], [cx + r * 0.44, cy - h, 0],
      [cx - r * 0.44, cy + h, 0], [cx + r * 0.44, cy + h, 0],
      [cx - r, cy - r * 0.28, Math.PI / 2], [cx + r, cy + r * 0.28, Math.PI / 2],
    ];
  }
  return [
    [cx, cy - r, 0], [cx, cy + r, 0],
    [cx - r, cy, Math.PI / 2], [cx + r, cy, Math.PI / 2],
  ];
}

function drawFace(ctx, c, cx, cy, r, mood, skin) {
  const er = Math.max(2.6, r * 0.1);
  const ey = cy - r * 0.14;
  const ex = r * 0.26;
  const ink = darken(skin, 0.8);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (mood === 'burst') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * ex - er, ey - er); ctx.lineTo(cx + s * ex + er, ey + er);
      ctx.moveTo(cx + s * ex + er, ey - er); ctx.lineTo(cx + s * ex - er, ey + er);
      ctx.stroke();
    }
    return;
  }
  for (const s of [-1, 1]) {
    ellipse(ctx, cx + s * ex, ey, er, er * 1.2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, cx + s * ex + er * 0.3, ey + er * 0.2, er * 0.55, er * 0.65);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, cx + s * ex - er * 0.35, ey - er * 0.45, er * 0.3, er * 0.25);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'worried') ctx.arc(cx, cy + r * 0.36, r * 0.13, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(cx, cy + r * 0.2, r * 0.24, 0.14 * Math.PI, 0.86 * Math.PI);
  ctx.stroke();
  if (mood === 'worried') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * ex - er, ey - er * 2);
      ctx.lineTo(cx + s * ex + er * 0.7, ey - er * 1.3);
      ctx.stroke();
    }
  }
}

/** Water crossing the skin: dots on a path keyed to the cell's own clock. */
function drawFlow(ctx, c, cx, cy, base, r, square, cell, t) {
  if (!cell.running && cell.settle <= 0) return;
  const k = cell.settle > 0 ? cell.settle / SETTLE_S : 1;
  const inward = !cell.outward;
  const outR = base * 1.24;
  const inR = r * 0.55;
  for (let i = 0; i < 4; i++) {
    const ph = (t * (cell.channels ? 0.9 : 0.42) + i / 4) % 1;
    const ease = ph * ph * (3 - 2 * ph);
    const ang = -2.5 + i * 1.05;
    const s = inward ? outR - (outR - inR) * ease : inR + (outR - inR) * ease;
    const px = cx + Math.cos(ang) * s;
    const py = cy + Math.sin(ang) * s * (square ? 0.94 : 1);
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.water, k);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - 1.2, py - 1.4, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.water, 0.5), k);
    ctx.fill();
  }
}

/** A skin with nothing behind it: two halves tearing apart, and the contents. */
function drawBurst(ctx, c, cx, cy, base, cell, t) {
  const u = cell.finished < 0 ? 0 : Math.max(0, Math.min(1, (cell.t - cell.finished) / 0.95));
  const e = 1 - (1 - u) * (1 - u);
  const r = base * 0.96;
  const skin = mix(skinCol(c, cell), c.bgSurface, 0.12);
  ctx.save();
  ctx.globalAlpha = 1 - u * 0.55;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + s * r * 0.52 * e * 1.15, cy + s * r * 0.24 * e);
    ctx.rotate(s * 0.55 * e);
    ctx.beginPath();
    ctx.ellipse(s * r * 0.46, 0, r * 0.56, r * 0.92, 0, -Math.PI / 2, Math.PI / 2, s < 0);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.strokeStyle = lighten(c.s1, 0.2);
    ctx.lineWidth = 4;
    ctx.stroke();
    drawFace(ctx, c, s * r * 0.34, -r * 0.14, r * 0.4, 'burst', skin);
    ctx.restore();
  }
  const ax = cx + Math.cos(-0.7) * r * 0.85;
  const ay = cy + Math.sin(-0.7) * r * 0.85;
  for (let i = 0; i < 16; i++) {
    const a = -3.0 + (i / 16) * 3.2;
    const d = 22 + 150 * e;
    ctx.beginPath();
    ctx.arc(ax + Math.cos(a) * d, ay + Math.sin(a) * d + 110 * e * e, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? c.s2 : c.water;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * One cell in a dish. o = { cx, cy, r, cell, t, square, ghost }.
 * r is the fence's size; the skin inside it is drawn at r * cell.V, so the gap
 * that opens in salt water is exactly the gap the slide names.
 */
export function drawCell(ctx, c, o) {
  const { cx, cy, cell, t } = o;
  const square = o.square ?? (cell.kind === 'plant');
  const base = o.r;
  const V = cell.V;

  ellipse(ctx, cx + 5, cy + base * 1.04, base * 0.98, base * 0.17);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.05), 0.28);
  ctx.fill();

  if (o.ghost) drawFence(ctx, c, cx, cy, base, square, { ghost: true });
  else if (cell.fence) drawFence(ctx, c, cx, cy, base, square, {});
  if (cell.burst) { drawBurst(ctx, c, cx, cy, base, cell, t); return; }

  const r = base * V;
  const skin = mix(skinCol(c, cell), c.bgSurface, 0.12);
  pathFor(ctx, cx, cy + 4, r, square);
  ctx.fillStyle = darken(skin, 0.34);
  ctx.fill();
  pathFor(ctx, cx, cy, r, square);
  ctx.fillStyle = skin;
  ctx.fill();

  ellipse(ctx, cx, cy, r * 0.62, r * 0.58);
  ctx.fillStyle = mix(c.s7, c.bgSurface, 0.42);
  ctx.fill();
  ellipse(ctx, cx - r * 0.17, cy - r * 0.21, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = mix(c.s7, c.label, 0.45);
  ctx.fill();

  const nW = Math.max(2, Math.round(4 + 10 * (V - 0.4) / 0.9));
  for (let i = 0; i < SPECKS.length; i++) {
    const s = SPECKS[i];
    const px = cx + (s[0] - 0.5) * r * 1.5;
    const py = cy + (s[1] - 0.5) * r * 1.4;
    ctx.beginPath();
    ctx.arc(px, py + Math.sin(t * 1.2 + s[2] * 9) * 1.2, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    if (i < nW) {
      ctx.beginPath();
      ctx.arc(px + 3.6, py - 2.8 + Math.cos(t * 1.4 + s[2] * 7) * 1.4, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
  }
  ellipse(ctx, cx - r * 0.5, cy + r * 0.44, r * 0.16, r * 0.09, -0.5);
  ctx.fillStyle = c.mold;
  ctx.fill();

  pathFor(ctx, cx, cy, r, square);
  ctx.strokeStyle = lighten(c.s1, 0.22);
  ctx.lineWidth = 4;
  ctx.stroke();
  pathFor(ctx, cx, cy, r * 0.92, square);
  ctx.strokeStyle = alpha(lighten(c.s1, 0.5), 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();

  if (cell.channels) for (const p of channelSpots(cx, cy, r, square)) drawChannel(ctx, c, p[0], p[1], p[2], c.s7);
  drawFlow(ctx, c, cx, cy, base, r, square, cell, t);
  drawFace(ctx, c, cx, cy, r, moodOf(cell), skin);
}

export function moodOf(cell) {
  if (cell.burst) return 'burst';
  if (cell.detached || cell.outward) return 'worried';
  if (cell.firm) return 'happy';
  return 'calm';
}

// -- Drawing: the seedling (the leaf panel) ---------------------------------------

/** The lesson's seedling: firm stands it up, limp folds it over. */
export function drawSeedling(ctx, c, x, base, firm, t) {
  const droop = 1 - Math.max(0, Math.min(1, firm));
  const sway = Math.sin(t * 1.5) * (1.5 + 3 * droop);
  const pw = 34, ph = 46;
  const pot = (dy, col) => {
    ctx.beginPath();
    ctx.moveTo(x - pw, base - ph + dy);
    ctx.lineTo(x + pw, base - ph + dy);
    ctx.lineTo(x + pw - 10, base + dy);
    ctx.lineTo(x - pw + 10, base + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  pot(5, darken(c.wood, 0.34));
  pot(0, c.wood);
  ctx.beginPath();
  ctx.moveTo(x - pw - 4, base - ph);
  ctx.lineTo(x + pw + 4, base - ph);
  ctx.lineTo(x + pw, base - ph + 10);
  ctx.lineTo(x - pw, base - ph + 10);
  ctx.closePath();
  ctx.fillStyle = lighten(c.wood, 0.3);
  ctx.fill();
  ellipse(ctx, x - pw * 0.5, base - ph + 4, 5, 3);
  ctx.fillStyle = lighten(c.wood, 0.5);
  ctx.fill();
  ellipse(ctx, x, base - ph + 3, pw - 4, 7);
  ctx.fillStyle = darken(c.waste, 0.25);
  ctx.fill();

  const topX = x + sway * 0.6;
  const topY = base - ph - 50 + droop * 12;
  ctx.beginPath();
  ctx.moveTo(x, base - ph - 4);
  ctx.quadraticCurveTo(x + sway * 0.25, base - ph - 32, topX, topY);
  ctx.strokeStyle = darken(c.mold, 0.34);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = c.mold;
  ctx.lineWidth = 4;
  ctx.stroke();

  const leaf = (dir, len, face) => {
    const col = mix(c.mold, c.warning, droop * 0.72);
    const a = dir * (0.5 + 1.15 * droop);
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    blob(ctx, dir * len * 0.5, 4.5, len * 0.54, len * 0.29, 6, 0.05, t * 1.5 + dir * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(a);
    blob(ctx, dir * len * 0.5, 0, len * 0.54, len * 0.29, 6, 0.05, t * 1.5 + dir * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(dir * len * 0.06, 0);
    ctx.lineTo(dir * len * 0.94, 0);
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    if (face) {
      const fx = dir * len * 0.5, fr = Math.max(3, len * 0.13);
      for (const s of [-1, 1]) {
        ellipse(ctx, fx + s * fr * 0.95, -fr * 0.2, fr * 0.5, fr * 0.62);
        ctx.fillStyle = darken(col, 0.75);
        ctx.fill();
      }
      ctx.beginPath();
      if (droop > 0.45) ctx.arc(fx, fr * 0.85, fr * 0.55, 0.1 * Math.PI, 0.9 * Math.PI);
      else ctx.arc(fx, fr * 0.15, fr * 0.75, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.strokeStyle = darken(col, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  };
  leaf(-1, 29, false);
  leaf(1, 33, true);
}

// -- Drawing: bits and pieces -----------------------------------------------------

/** A tick in a green roundel or a cross in a red one, for "what really happens". */
export function drawMark(ctx, c, x, y, ok, s = 11) {
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - s * 0.45, y + s * 0.05);
    ctx.lineTo(x - s * 0.1, y + s * 0.42);
    ctx.lineTo(x + s * 0.48, y - s * 0.4);
  } else {
    ctx.moveTo(x - s * 0.36, y - s * 0.36); ctx.lineTo(x + s * 0.36, y + s * 0.36);
    ctx.moveTo(x + s * 0.36, y - s * 0.36); ctx.lineTo(x - s * 0.36, y + s * 0.36);
  }
  ctx.stroke();
}

/** A panel with a title chip, for every record the learner compares. */
export function drawPanel(ctx, c, box, title, bg) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  if (title) pill(ctx, c, title, box.x + 8, box.y + 20, { bg: bg ?? c.labelMuted, size: 14, align: 'left' });
}

/** A row of a record: a label chip on the left, a value chip on the right. */
export function drawRow(ctx, c, box, y, label, value, valueBg) {
  pill(ctx, c, label, box.x + 16, y, { bg: c.s5, size: 14, align: 'left' });
  pill(ctx, c, value, box.x + box.w - 16, y, { bg: valueBg ?? c.accent, size: 15, align: 'right' });
}

/** A big reading on its own opaque plate (the pressure gauge, the run time). */
export function drawReading(ctx, c, x, y, w, h, text, col, o = {}) {
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.25), 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, col, 0.25);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col;
  ctx.font = font(c, 800, o.size ?? 22, true);
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
}

/** A horizontal bar for a 0..1 reading, with its own end stop. */
export function drawBar(ctx, c, x, y, w, h, v, col) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, Math.max(h, w * Math.max(0, Math.min(1, v))), h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
}

/**
 * A patch of skin seen edge on: the bath above, a band of lipid heads and tails,
 * and the cell's inside below. o = { channelled, cross, t }.
 */
export function drawBand(ctx, c, box, o) {
  const { x, y, w, h } = box;
  const bandH = 42;                     // the thickness of the skin, edge on
  const bandTop = y + h * 0.32;         // where the bilayer starts
  const gate = o.channelled ? x + w * 0.5 : null;
  // the bath above
  rr(ctx, x, y, w, bandTop - y, 10);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.7);
  ctx.fill();
  // the cell's inside below
  rr(ctx, x, bandTop + bandH, w, y + h - bandTop - bandH, 10);
  ctx.fillStyle = mix(c.s1, c.bgSurface, 0.76);
  ctx.fill();
  // lipid heads and tails, in two rows, with one gap for the water to use
  const gapX = gate != null ? gate : x + w * 0.5;
  const gapW = gate != null ? 22 : 10;
  for (let px = x + 10; px < x + w - 6; px += 19) {
    if (Math.abs(px + 4 - gapX) < gapW) continue;
    for (const row of [0, 1]) {
      const cy = bandTop + 6 + row * (bandH - 12);
      const ty = bandTop + 5 + (row ? bandH - 11 : 0);
      ctx.beginPath();
      ctx.moveTo(px + 4, cy);
      ctx.lineTo(px + 4, ty);
      ctx.strokeStyle = alpha(darken(c.s1, 0.45), 0.85);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + 4, cy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.s1, c.bgSurface, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 2.4, cy - 2, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s1, 0.45);
      ctx.fill();
    }
  }
  // the water channel: a gate with a tube straight through it
  if (gate != null) {
    for (const dx of [-18, 6]) {
      rr(ctx, gate + dx, bandTop - 2, 12, bandH + 4, 5);
      ctx.fillStyle = darken(c.s7, 0.32);
      ctx.fill();
      rr(ctx, gate + dx, bandTop - 5, 12, bandH + 4, 5);
      ctx.fillStyle = c.s7;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.rect(gate - 4, bandTop + 6, 8, bandH - 12);
    ctx.fillStyle = darken(c.s7, 0.42);
    ctx.fill();
  }
  // water molecules crossing
  const cross = o.cross;
  if (cross) {
    for (let i = 0; i < cross.n; i++) {
      const u = cross.u(i);
      if (u < 0) continue;
      const px = gate != null ? gate : x + w * 0.5 + Math.sin(i * 2.1) * 8;
      const py = y + 14 + (y + h - 16 - (y + 14)) * u;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 2, py - 2, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.water, 0.55);
      ctx.fill();
    }
  }
  // an ion that fits nobody: it arrives and goes back
  if (o.ion != null) {
    const ph = ((o.t / 2.6) % 1 + 1) % 1;
    const travel = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    const iy = y + 14 + (bandTop - 40) * travel;
    ctx.beginPath();
    ctx.arc(gate, iy, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gate - 2.5, iy - 2.5, 3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s2, 0.45);
    ctx.fill();
    if (ph > 0.4) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ph - 0.4) / 0.35);
      pill(ctx, c, 'ions stay out', gate, bandTop + bandH + 22, { bg: c.s2, size: 14 });
      ctx.restore();
    }
  }
}

/** The pump in the skin: a roundel that spins while it works, and idles when it does not. */
export function drawPump(ctx, c, x, y, r, working, t) {
  const spin = working ? t * 3.4 : t * 0.4;
  ctx.beginPath();
  ctx.arc(x, y + 4, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = working ? c.s5 : mix(c.s5, c.bgSurface, 0.5);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = spin + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3);
    ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
    ctx.strokeStyle = working ? darken(c.s5, 0.45) : darken(c.bgDeep, 0.15);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ellipse(ctx, x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.s5, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Pop-in for a chip that appeared `since` seconds ago. */
export function popScale(since, delay = 0) {
  const u = (since - delay) / 0.35;
  if (u <= 0) return null;
  return { scale: outBack(u), alpha: Math.min(1, u * 2) };
}
