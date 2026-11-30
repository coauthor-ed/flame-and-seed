/**
 * GrowTheColonyKit - the glowing squid's pouch (Book VII.3): the colony model,
 * the pouch apparatus, the cell interior with the switch, and the drawings the
 * three GrowTheColonyScene presets share. Not a scene: no simulation class.
 *
 * Model, in the pouch's own hours. The pouch is a well-mixed pool of fixed volume
 * (1 microlitre, about 100,000 bacteria when packed - the limit for bacteria).
 * Cells grow logistically to a carrying capacity K. Every cell leaks signal at the
 * same rate, and the signal is removed first order: a share of it is broken down
 * and a further share is carried away by any flow through the pouch. So the
 * concentration chases the value set by the cell count, with a time constant of
 * TAU_H hours:
 *
 *     N'  = ln2 * N * (1 - N/K)                     cells, doubling about once an hour
 *     c'  = (cTarget - c) / TAU_H                   concentration, nM
 *     cTarget = NM_PER_CELL * N / (1 + rate)         rate 0 = still, 9 = fast flow
 *
 * That single line is the whole lesson: with the water held still the steady
 * concentration is set by how many cells share it, and the flow divides it. The
 * glow genes switch on at THRESH_NM, which no flow setting moves, so the glow
 * always starts at the same concentration and at a different cell count.
 */
import {
  W, H, pill, popAt, rr, ellipse, blob, sparkle, alpha, mix, lighten, darken, font,
  mulberry32, outBack, leader, drawWall, drawSunbeam,
} from '../shared/CrowdKit.js';

// -- The numbers (all the sim's own; see the log) --------------------------------

/** Carrying capacity of one pouch: 100,000 cells in 1 microlitre. */
export const K_CELLS = 100000;
/** Concentration of signal that switches the glow genes on (nM). */
export const THRESH_NM = 150;
/** At or below this, almost no factor is bent. */
export const BEND_LO_NM = 75;
/** Steady concentration one cell adds, with the water held still (nM). */
export const NM_PER_CELL = THRESH_NM / 25000;   // 0.006
/** Cells in a settled pouch at THRESH_NM with no flow; a colony that is still
 *  dividing crosses a little above this, the concentration trailing the count. */
export const N_THRESHOLD = 25000;
/** Hours for the concentration to close most of the gap to its target. */
export const TAU_H = 0.25;
/** ln2 per hour: one doubling an hour, the growth of V. fischeri in culture. */
export const MU_H = Math.LN2;
/** Real hours per second of screen time ("hours pass in seconds"). */
export const HOURS_PER_SEC = 1.15;

/** Flow washout, in units of the signal's own decay: 0, 1, 4 and 9. */
export const RATES = { none: 0, slow: 1, flush: 4, fast: 9 };
export const RATE_LABEL = { none: 'no flow', slow: 'slow flow', flush: 'flow on', fast: 'fast flow' };
export const RATE_ARROWS = { none: 0, slow: 1, flush: 2, fast: 3 };
/** The scale of the signal gauge, in nM. */
export const METER_MAX = 600;

/** Steady concentration (nM) for `n` cells sharing `litres` of water at washout `rate`. */
export function concFor(n, rate = 0, litres = 1e-6) {
  return (NM_PER_CELL * n) / (1 + rate) * (1e-6 / litres);
}
/** Share of the switch bent, 0 at BEND_LO_NM and 1 at twice that. Genes on at half. */
export function bendFrac(nm) {
  return Math.max(0, Math.min(1, (nm - BEND_LO_NM) / (2 * BEND_LO_NM)));
}
/** The glow genes come on once most of the factors are bent. */
export function genesOn(nm) {
  return bendFrac(nm) >= 0.5;
}
export function cellCount(v) {
  return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
export function hoursStr(h) {
  return `${Math.max(0, Math.floor(h))} h`;
}

// -- Layout, shared by the scenes -------------------------------------------------

export const POUCH = { x: 212, y: 292, rx: 114, ry: 78 };
/** The mantle in section: skin, and the body cavity the pouch hangs in. */
export const CUT = { x: 196, y: 284, rx: 214, ry: 140 };
export const CAVITY = { x: 204, y: 286, rx: 160, ry: 110 };
export const PANEL = { x: 436, w: 228 };

// -- Backdrop ---------------------------------------------------------------------

/** Night water: the moon, a soft beam (light, so it earns the gradient) and drift. */
export function drawSeaBackdrop(ctx, c, t, o = {}) {
  ctx.fillStyle = c.bgDeep;
  ctx.fillRect(0, 0, W, H);
  if (o.moon !== false) {
    drawSunbeam(ctx, c, 58, 90, 190, 560, 86, 512, 0.5);
    ctx.beginPath();
    ctx.arc(74, 60, 30, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(74, 60, 21, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(66, 54, 8, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.35);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = alpha(c.s1, 0.11);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const y = 150 + i * 54;
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 20; i += 1) {
    const x = (i * 137 + 41) % W;
    const y = 44 + ((i * 91) % 430);
    const k = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.7);
    sparkle(ctx, x + Math.sin(t * 0.5 + i) * 7, y, 1.6 + 1.8 * k, alpha(c.labelMuted, 0.12 + 0.16 * k));
  }
  // Two rocks far off, for depth.
  const rock = mix(c.bgDeep, c.s5, 0.1);
  for (const [rx, ry, rw, rh] of [[-30, 496, 170, 90], [590, 508, 200, 80]]) {
    ctx.beginPath();
    ctx.ellipse(rx + rw / 2, ry + rh, rw / 2, rh, 0, Math.PI, 0);
    ctx.fillStyle = rock;
    ctx.fill();
  }
}


// -- The pouch apparatus -------------------------------------------------------------

/** A cell as a dot: cushion, flat fill, one highlight, and a halo once it glows. */
export function drawCellDot(ctx, c, x, y, r, glow, t, ph) {
  const col = glow ? mix(c.s7, c.label, 0.25) : mix(c.mold, c.bgDeep, 0.12);
  if (glow) {
    ctx.beginPath();
    ctx.arc(x, y, r + 5 + 1.6 * Math.sin(t * 3 + ph), 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s7, 0.3);
    ctx.fill();
  }
  ellipse(ctx, x, y + r * 0.3, r * 1.15, r * 0.9);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r * 1.15, r * 0.9);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 3) {
    ellipse(ctx, x - r * 0.35, y - r * 0.36, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

/** A duct with chevrons running along it while the flow is on. */
export function drawDuct(ctx, c, x0, y0, x1, y1, arrows, t) {
  const w = 22;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = w + 4;
  ctx.strokeStyle = darken(mix(c.s5, c.bgDeep, 0.4), 0.3);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = mix(c.s5, c.bgDeep, 0.4);
  ctx.stroke();
  ctx.lineWidth = w - 10;
  ctx.strokeStyle = mix(c.bgSurface, c.s1, 0.3);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.s1, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  if (arrows > 0) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    const gap = 16;
    for (let i = 0; i < arrows; i += 1) {
      for (let k = 0; k < 3; k += 1) {
        const u = (((t * 34 + i * 14 + k * (len / 3)) % len));
        const px = x0 + ux * u, py = y0 + uy * u;
        ctx.beginPath();
        ctx.moveTo(px - ux * 5 - uy * 5, py - uy * 5 + ux * 5);
        ctx.lineTo(px + ux * 4, py + uy * 4);
        ctx.lineTo(px - ux * 5 + uy * 5, py - uy * 5 - ux * 5);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.s1;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/**
 * The pouch in the mantle. o: { nm, lit, glowT, t } - the haze's density is the
 * concentration, exactly as the Lens card says. Returns the inner ellipse, where
 * the cells go.
 */
export function drawPouch(ctx, c, box, o = {}) {
  const { x, y, rx, ry } = box;
  const t = o.t ?? 0;
  const k = Math.sqrt(Math.max(0, Math.min(1, (o.nm ?? 0) / METER_MAX)));
  const lit = !!o.lit;
  const gt = o.glowT ?? -1;
  if (lit) {
    ctx.save();
    blob(ctx, x, y, rx + 34, ry + 30, 9, 0.05, 1.2);
    ctx.fillStyle = alpha(c.s7, 0.14 + 0.05 * Math.sin(t * 3));
    ctx.fill();
    ctx.restore();
  }
  // The neck it hangs from: a tissue stalk up out of the sac.
  if (o.neck !== false) {
    const nw = Math.max(16, rx * 0.24);
    const nl = Math.max(10, Math.min(34, ry * 0.42));
    ctx.beginPath();
    ctx.moveTo(x - nw, y - ry + 6);
    ctx.quadraticCurveTo(x - nw * 0.8, y - ry - nl, x - nw * 0.5, y - ry - nl);
    ctx.lineTo(x + nw * 0.5, y - ry - nl);
    ctx.quadraticCurveTo(x + nw * 0.8, y - ry - nl, x + nw, y - ry + 6);
    ctx.closePath();
    ctx.fillStyle = darken(mix(c.s5, c.bgDeep, 0.22), 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - nw, y - ry + 2);
    ctx.quadraticCurveTo(x - nw * 0.8, y - ry - nl - 4, x - nw * 0.5, y - ry - nl - 4);
    ctx.lineTo(x + nw * 0.5, y - ry - nl - 4);
    ctx.quadraticCurveTo(x + nw * 0.8, y - ry - nl - 4, x + nw, y - ry + 2);
    ctx.closePath();
    ctx.fillStyle = mix(c.s5, c.bgDeep, 0.22);
    ctx.fill();
  }
  // Cushion, then the sac.
  blob(ctx, x, y + 6, rx + 4, ry + 4, 9, 0.035, 0.6);
  ctx.fillStyle = darken(mix(c.s5, c.bgDeep, 0.2), 0.32);
  ctx.fill();
  blob(ctx, x, y, rx + 4, ry + 4, 9, 0.035, 0.6);
  ctx.fillStyle = mix(c.s5, c.bgDeep, 0.2);
  ctx.fill();
  // The water inside.
  ctx.save();
  blob(ctx, x, y, rx, ry, 9, 0.035, 0.6);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.42);
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  // The signal's haze: a wash whose density is the concentration.
  ctx.fillStyle = alpha(c.s2, 0.05 + k * 0.55);
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  // Motes of signal, so the haze reads at a glance.
  const motes = Math.round((o.nm ?? 0) / 11);
  for (let i = 0; i < motes; i += 1) {
    const a = (i * 2.399) % (Math.PI * 2);
    const u = ((i * 0.618) % 1);
    const dx = Math.cos(a) * Math.sqrt(u) * rx * 0.82;
    const dy = Math.sin(a) * Math.sqrt(u) * ry * 0.78;
    const jx = dx + Math.sin(t * 0.9 + i) * 4;
    const jy = dy + Math.cos(t * 0.8 + i * 1.3) * 3;
    ctx.beginPath();
    ctx.arc(x + jx, y + jy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.s2, 0.25), 0.85);
    ctx.fill();
  }
  if (lit) {
    ctx.fillStyle = alpha(c.s7, 0.14 + 0.06 * Math.sin(t * 3));
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  }
  ctx.restore();
  // A crescent of light along the top-left inside edge.
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.9, ry * 0.88, 0, Math.PI * 0.82, Math.PI * 1.4);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (lit && gt >= 0 && gt < 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx * (0.2 + 1.2 * gt), ry * (0.2 + 1.2 * gt), 0, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.s7, 1 - gt);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  return { x, y, rx: rx * 0.9, ry: ry * 0.86 };
}

/** The squid's mantle, cut open: skin, body cavity, tissue folds and one eye. */
export function drawMantle(ctx, c, o = {}) {
  const t = o.t ?? 0;
  const skin = mix(c.s5, c.bgDeep, 0.42);
  ellipse(ctx, CUT.x, CUT.y + 7, CUT.rx, CUT.ry);
  ctx.fillStyle = darken(skin, 0.32);
  ctx.fill();
  ellipse(ctx, CUT.x, CUT.y, CUT.rx, CUT.ry);
  ctx.fillStyle = skin;
  ctx.fill();
  // Skin speckles, clipped to the skin.
  const rnd = mulberry32(88);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(CUT.x, CUT.y, CUT.rx, CUT.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 46; i += 1) {
    const a = rnd() * Math.PI * 2;
    const u = Math.sqrt(rnd());
    const x = CUT.x + Math.cos(a) * u * CUT.rx;
    const y = CUT.y + Math.sin(a) * u * CUT.ry;
    ctx.beginPath();
    ctx.arc(x, y, 2 + rnd() * 3.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(darken(skin, 0.35), 0.45);
    ctx.fill();
  }
  ctx.restore();
  // A soft light along the top-left of the skin.
  ctx.beginPath();
  ctx.ellipse(CUT.x, CUT.y, CUT.rx * 0.86, CUT.ry * 0.86, 0, Math.PI * 1.06, Math.PI * 1.5);
  ctx.strokeStyle = alpha(lighten(skin, 0.42), 0.7);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The body cavity, cut open.
  ellipse(ctx, CAVITY.x, CAVITY.y + 5, CAVITY.rx, CAVITY.ry);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ellipse(ctx, CAVITY.x, CAVITY.y, CAVITY.rx, CAVITY.ry);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.2);
  ctx.fill();
  // Two smaller crypts of the same organ, dark and empty.
  for (const [cx2, cy2, crx, cry] of [[74, 342, 24, 18], [344, 226, 20, 15]]) {
    ellipse(ctx, cx2, cy2 + 3, crx, cry);
    ctx.fillStyle = darken(c.bgDeep, 0.2);
    ctx.fill();
    ellipse(ctx, cx2, cy2, crx, cry);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx2, cy2, crx, cry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = mix(c.s5, c.bgDeep, 0.2);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx2 - crx * 0.3, cy2 - cry * 0.4, crx * 0.34, cry * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.5), 0.4);
    ctx.fill();
  }
  // Tissue folds across the cavity, so it is not an empty hole.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(CAVITY.x, CAVITY.y, CAVITY.rx, CAVITY.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  for (const [ax, ay, bx, by] of [[46, 214, 140, 196], [280, 200, 356, 226], [52, 372, 150, 392], [286, 372, 358, 344]]) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 12, bx, by);
    ctx.strokeStyle = alpha(lighten(c.s5, 0.1), 0.28);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(CAVITY.x, CAVITY.y, CAVITY.rx * 0.97, CAVITY.ry * 0.95, 0, Math.PI * 1.02, Math.PI * 1.52);
  ctx.strokeStyle = alpha(darken(c.bgDeep, 0.35), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  // The eye on the skin, which blinks.
  const ex = 72, ey = 200, r = 22;
  const blink = (t % 5.4) < 0.2 ? 0.12 : 1;
  ellipse(ctx, ex, ey + 4, r, r * 0.9);
  ctx.fillStyle = darken(skin, 0.35);
  ctx.fill();
  ellipse(ctx, ex, ey, r, r * 0.9);
  ctx.fillStyle = mix(c.s5, c.bgDeep, 0.28);
  ctx.fill();
  ellipse(ctx, ex, ey, r * 0.72, r * 0.72 * blink);
  ctx.fillStyle = lighten(c.label, 0.4);
  ctx.fill();
  ellipse(ctx, ex + 3, ey, r * 0.35, r * 0.35 * blink);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  if (blink > 0.5) {
    ellipse(ctx, ex + 8, ey - 7, 3.8, 3.8 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
}


/**
 * The cloud of cell dots inside the pouch. One dot stands for a few hundred cells
 * (the Lens says so); the readout carries the real count. Dots are laid out
 * centre-out from a fixed seed, so a run fills the pouch outward.
 */
export class CellCloud {
  constructor(box, o = {}) {
    this.max = o.max ?? 300;
    this.rnd = mulberry32(o.seed ?? 17);
    this.pts = [];
    for (let i = 0; i < this.max; i += 1) {
      const a = this.rnd() * Math.PI * 2;
      const u = Math.sqrt((i + 0.5) / this.max);
      this.pts.push({
        dx: Math.cos(a) * u * 0.9 + (this.rnd() - 0.5) * 0.12,
        dy: Math.sin(a) * u * 0.9 + (this.rnd() - 0.5) * 0.12,
        ph: this.rnd() * 6.28,
        r: 2.8 + this.rnd() * 1.8,
      });
    }
    this.pts.sort((p, q) => (p.dx * p.dx + p.dy * p.dy) - (q.dx * q.dx + q.dy * q.dy));
    this.born = [];
  }
  reset() { this.born = []; }
  /** Dots on screen for n cells: two at ten cells, a full pouch at the capacity. */
  count(n) {
    return Math.max(2, Math.min(this.max, Math.round(Math.pow(Math.max(1, n), 0.62) / 2)));
  }
  /** Note the time each new dot appeared, so it can pop in as a division. */
  mark(n, t) {
    const k = this.count(n);
    while (this.born.length < k) this.born.push(t);
  }
  draw(ctx, c, box, n, lit, t) {
    const k = this.count(n);
    for (let i = 0; i < k; i += 1) {
      const p = this.pts[i];
      const born = this.born[i] ?? 0;
      const u = Math.max(0, Math.min(1, (t - born) / 0.5));
      const s = 0.5 + 0.5 * outBack(u);
      const x = box.x + p.dx * box.rx + Math.sin(t * 0.7 + p.ph) * 2.2;
      const y = box.y + p.dy * box.ry + Math.cos(t * 0.6 + p.ph) * 2.2;
      drawCellDot(ctx, c, x, y, p.r * s, lit, t, p.ph);
    }
  }
}

// -- The colony ----------------------------------------------------------------------

/**
 * The pouch's model. step(d) returns 'cross' on the frame the glow starts and 'end'
 * when the run is over, null otherwise. busy while running.
 */
export class Colony {
  constructor(o = {}) {
    this.rate = o.rate ?? 0;
    this.speed = o.speed ?? HOURS_PER_SEC;
    this.capH = o.capH ?? 16;
    this.cloud = o.cloud ?? null;
    this.reset(o.start ?? 10);
  }
  set start(v) { this.reset(v); }
  reset(start) {
    this.N0 = start;
    this.N = start;
    this.t = 0;
    this.nm = concFor(start, this.rate);
    this.running = false;
    this.crossed = false;
    this.crossN = 0;
    this.crossNm = 0;
    this.crossH = 0;
    this.sinceCross = 0;
    this.glowT = -1;
    this.dirty = true;
    if (this.cloud) this.cloud.reset();
  }
  setRate(rate) {
    this.rate = rate;
    if (!this.running) this.nm = concFor(this.N, rate);
  }
  run() { this.reset(this.N0); this.running = true; }
  target() { return concFor(this.N, this.rate); }
  get lit() { return this.crossed; }
  get bent() { return bendFrac(this.nm); }
  get progress() { return Math.max(0, Math.min(1, this.nm / METER_MAX)); }

  step(dt) {
    if (!this.running) return null;
    const h = dt * this.speed;
    this.t += h;
    // Cells, logistically to the pouch's capacity.
    let left = h;
    while (left > 1e-6) {
      const s = Math.min(0.02, left);
      this.N += MU_H * this.N * (1 - this.N / K_CELLS) * s;
      this.nm += (this.target() - this.nm) * (s / TAU_H);
      left -= s;
    }
    if (this.cloud) this.cloud.mark(this.N, this.t);
    let ev = null;
    if (!this.crossed && this.nm >= THRESH_NM) {
      this.crossed = true;
      this.crossN = this.N;
      this.crossNm = this.nm;
      this.crossH = this.t;
      this.glowT = 0;
      ev = 'cross';
    }
    if (this.crossed) {
      this.sinceCross += dt;
      if (this.glowT >= 0) this.glowT += dt;
    }
    if ((this.crossed && this.sinceCross > 1.7) || this.t >= this.capH) {
      this.running = false;
      return ev ?? 'end';
    }
    return ev;
  }
}

// -- The switch, inside one cell -------------------------------------------------------

/** A signal molecule: a small notched hexagon, so it reads as a piece, not a dot. */
export function drawSignal(ctx, c, x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r * 0.82, py = y + Math.sin(a) * r * 0.82;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/**
 * A transcription factor as Lock and Shape: a body with a little face and a latch
 * underneath that closes on a signal molecule. `bend` 0..1.
 */
export function drawFactor(ctx, c, x, y, r, bend, t, ph) {
  const col = c.s5;
  const bob = Math.sin(t * 1.6 + ph) * 2.4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(bend * 0.22);
  ellipse(ctx, 0, 5, r * 1.06, r * 0.98);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, r, r * 0.94, 8, 0.06, ph + t * 1.2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.36, -r * 0.44, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // The latch: a C underneath that closes as the factor bends.
  const a = (0.95 - 0.8 * bend);
  ctx.beginPath();
  ctx.arc(0, r * 0.52, r * 0.36, -Math.PI / 2 - a, -Math.PI / 2 + a);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = r * 0.26;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (bend > 0.04) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, r * 0.52, r * 0.36 * bend, 0, Math.PI * 2);
    ctx.clip();
    drawSignal(ctx, c, 0, r * 0.52, r * 0.3, c.s2);
    ctx.restore();
  }
  // A face.
  for (const s of [-1, 1]) {
    ellipse(ctx, s * r * 0.32, -r * 0.14, r * 0.11, r * 0.15);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (bend > 0.5) ctx.arc(0, r * 0.16, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI);
  else ctx.arc(0, r * 0.3, r * 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The tape: two rails with rungs, and the stretch that carries the glow. */
export function drawTape(ctx, c, x, y, w, on, t) {
  const h = 26;
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * h * 0.5);
    ctx.quadraticCurveTo(x + w * 0.5, y + s * h * 0.5 + 7, x + w, y + s * h * 0.5);
    ctx.lineWidth = 5;
    ctx.strokeStyle = darken(c.s3, 0.35);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.s3;
    ctx.stroke();
  }
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 9; i += 1) {
    const u = (i + 0.5) / 9;
    const px = x + w * u;
    const bow = 7 * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.moveTo(px, y - h * 0.5 + bow * 0.2);
    ctx.lineTo(px, y + h * 0.5 - bow * 0.2);
    ctx.strokeStyle = mix(c.s3, c.bgSurface, 0.35);
    ctx.stroke();
  }
  // The glow gene: the middle third, lit when the switch has thrown.
  const gx = x + w * 0.34, gw = w * 0.32;
  rr(ctx, gx, y - h * 0.5 - 6, gw, h + 12, 7);
  ctx.fillStyle = on ? mix(c.bgSurface, c.s7, 0.35) : mix(c.bgSurface, c.s3, 0.3);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const u = (i + 0.5) / 4;
    const px = gx + gw * u;
    ctx.beginPath();
    ctx.moveTo(px, y - h * 0.5 + 2);
    ctx.lineTo(px, y + h * 0.5 - 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = on ? c.s7 : mix(c.s3, c.bgSurface, 0.2);
    ctx.stroke();
  }
  if (on) {
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      const L = 16 + 5 * Math.sin(t * 4 + i);
      ctx.beginPath();
      ctx.moveTo(gx + gw / 2 + Math.cos(a) * L, y + Math.sin(a) * L - 4);
      ctx.lineTo(gx + gw / 2 + Math.cos(a) * (L + 12), y + Math.sin(a) * (L + 12) - 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = c.s7;
      ctx.stroke();
    }
  }
  ctx.restore();
  return { x: gx + gw / 2, y, w: gw };
}

/**
 * The inside of one cell. nm is the concentration outside; the factors bend over
 * about half a second, and the genes come on when most of them are bent. Step it
 * with step(d); it reports itself busy until the bend has settled.
 */
export class CellInside {
  constructor(o = {}) {
    this.nm = o.nm ?? 0;
    this.rnd = mulberry32(o.seed ?? 31);
    this.factors = [
      { x: -0.44, y: -0.26, ph: 0.4 }, { x: 0.4, y: -0.34, ph: 2.1 },
      { x: -0.36, y: 0.34, ph: 3.6 }, { x: 0.46, y: 0.3, ph: 5.1 },
    ].map((f) => ({ ...f, bend: 0, free: true }));
    this.mols = Array.from({ length: 9 }, () => ({ u0: this.rnd(), a: this.rnd() * 6.28 }));
    this.reset();
  }
  reset() {
    this.bend = 0;
    for (const f of this.factors) { f.bend = 0; }
    this.moving = false;
  }
  set(nm) { this.nm = nm; }
  get bent() { return this.factors.filter((f) => f.bend >= 0.5).length; }
  get lit() { return this.bent >= Math.ceil(this.factors.length / 2); }
  step(dt) {
    const target = bendFrac(this.nm);
    const k = Math.min(1, dt / 0.45);
    this.moving = false;
    for (const f of this.factors) {
      const d = target - f.bend;
      if (Math.abs(d) > 0.002) {
        f.bend += d * k;
        this.moving = true;
      } else f.bend = target;
    }
    this.bend = this.bent / this.factors.length;
    return this.moving;
  }
  /**
   * Draw the cell. o: { r, cx, cy, tags, showOutside, t }. The outside haze is a
   * ring of soft puffs whose density is the concentration.
   */
  draw(ctx, c, o) {
    const cx = o.cx, cy = o.cy, r = o.r, t = o.t ?? 0;
    const k = Math.max(0, Math.min(1, this.nm / METER_MAX));
    const lit = this.lit;
    // The haze outside the wall.
    if (o.showOutside !== false) {
      ctx.save();
      if (this.nm > 4) {
        for (let i = 0; i < 16; i += 1) {
          const a = (i / 16) * Math.PI * 2 + t * 0.1;
          const rr2 = r * (1.24 + ((i * 37) % 46) / r);
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * 0.86, 62 + (i % 4) * 13, 0, Math.PI * 2);
          ctx.fillStyle = alpha(c.s2, k * 0.07);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    // The cell.
    if (lit) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 22 + 6 * Math.sin(t * 3), 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.14);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy + 6, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(mix(c.s5, c.bgDeep, 0.3), 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s5, c.bgDeep, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = lit ? mix(c.bgSurface, c.s7, 0.22) : mix(c.bgSurface, c.s7, 0.06);
    ctx.fill();
    if (lit) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.14 + 0.05 * Math.sin(t * 3));
      ctx.fill();
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx - r * 0.38, cy - r * 0.52, r * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.s7, 0.5), 0.18);
    ctx.fill();
    ctx.restore();
    // Signal molecules drifting in from the wall (their drift is read off the clock,
    // so the model stays still when the loop parks).
    const anchors = this.factors.map((f) => ({ x: cx + f.x * r * 1.1, y: cy + f.y * r * 1.1 }));
    for (const m of this.mols) {
      const ang = m.a + t * 0.25;
      const u = (m.u0 + t * 0.1) % 1;
      const rr3 = r * (1.22 - u * 0.5);
      const px = cx + Math.cos(ang) * rr3;
      const py = cy + Math.sin(ang) * rr3 * 0.9;
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.7 * Math.min(1, this.nm / (THRESH_NM * 0.6));
      drawSignal(ctx, c, px, py, 7, c.s2);
      ctx.restore();
    }
    // The factors.
    const fr = r * 0.2;
    this.factors.forEach((f, i) => {
      const a = anchors[i];
      drawFactor(ctx, c, a.x, a.y, fr, f.bend, t, f.ph);
    });
    // The tape and the glow gene.
    const gene = drawTape(ctx, c, cx - r * 0.42, cy + r * 0.02, r * 0.84, lit, t);
    if (lit) {
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + t * 0.4;
        sparkle(ctx, cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.7, 4 + 2 * Math.sin(t * 5 + i), c.s7);
      }
    }
    return { gene, factors: anchors, fr, wall: { x: cx + r, y: cy } };
  }
}

// -- Panels -----------------------------------------------------------------------------

/** A readout card: a label and a big number per row, drawn untransformed. */
export function drawReadoutCard(ctx, c, x, y, w, h, title, rows) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 20);
  let yy = y + 22;
  rows.forEach((r) => {
    yy += 36;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 14, yy);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'right';
    ctx.fillText(r.value, x + w - 14, yy + 2);
  });
  return yy;
}

/**
 * The signal gauge: a bar over 0..METER_MAX nM with the threshold marked. The
 * numbers live in a readout card, so no text sits on the bar.
 */
export function drawMeter(ctx, c, x, y, w, nm, o = {}) {
  const h = o.h ?? 22;
  rr(ctx, x, y + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.5);
  ctx.fill();
  const k = Math.max(0, Math.min(1, nm / METER_MAX));
  if (k > 0.01) {
    rr(ctx, x + 3, y + 3, Math.max(6, (w - 6) * k), h - 6, 7);
    ctx.fillStyle = mix(c.bgSurface, c.s2, 0.75);
    ctx.fill();
  }
  const tx = x + w * (THRESH_NM / METER_MAX);
  ctx.beginPath();
  ctx.moveTo(tx, y - 5);
  ctx.lineTo(tx, y + h + 5);
  ctx.lineWidth = 3;
  ctx.strokeStyle = k >= THRESH_NM / METER_MAX ? c.good : c.labelMuted;
  ctx.stroke();
  return { tx, h };
}

/** A small log card: title plus one line per run. */
export function drawLogCard(ctx, c, x, y, w, h, title, rows, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 20);
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(o.empty ?? 'runs appear here', x + 14, y + 50);
    return;
  }
  rows.forEach((r, i) => {
    const ry = y + 44 + i * 26;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.text, x + 14, ry);
    pill(ctx, c, r.tag, x + w - 12, ry, { bg: r.col ?? c.good, size: 14, align: 'right' });
  });
}

/** A dashed tag pointing at the part it names; it pops in `delay` seconds into the beat. */
export function drawTag(ctx, c, text, x, y, tx, ty, col, age, delay) {
  const p = popAt(age, delay);
  leader(ctx, x, y, tx, ty, col, p ? p.alpha * 0.9 : 0.9);
  pill(ctx, c, text, x, y, { bg: col, size: 14, align: 'left', ...(p || {}) });
}
