/**
 * BatteryKit - Book III.9, "The inverter dies": the cell Ajji and Kabir build on
 * the shelf under the stairs. Two metal strips standing in a beaker, a wire over
 * the top through a lamp, and a magnified cut-away of the strip surfaces with the
 * electrons, the ions and the bubbles. One model, three scenes.
 *
 * The model is a pure function of (setup, t): the electrons, the ions, the bubbles,
 * the pile-up and the eaten zinc are all derived from the run clock t, so a run
 * always ends in the same place and the scene comes to rest by itself.
 *
 * The metals carry the reactivity ladder from Book III.1 with the numbers Book
 * III.9.2 reads against copper (magnesium 2.7, zinc 1.1, iron 0.8, copper 0). No
 * volts are shown anywhere: that is the next lesson. The lamp is a meter, not a
 * bulb - it grades by the size of the gap, and the slide's Lens card says so. A
 * zinc-and-copper cell pushes 1.1 volts, so a real red LED would stay dark on it;
 * a small bulb really would glow dimly, which is why the load is drawn as one.
 */
import {
  alpha, mix, darken, lighten, font, rr, ellipse, blob, pill, leader, mulberry32,
  drawWall, drawShelf, outBack,
} from '../shared/StoryKit.js';
import { drawAtomCharCol } from '../shared/TugKit.js';

// -- Layout (design space 680 x 520) ------------------------------------------------------------

export const L = {
  beaker: { x: 190, y: 128, w: 300, h: 192 },   // rim y, height
  waterY: 158,
  leftX: 252, rightX: 428,
  stripW: 26, stripTop: 112, stripBot: 308,
  topY: 58, legA: 318, legB: 362, breakY: 88,  // the wire's two lamp legs, and where a cut wire gapes
  ledX: 340, ledY: 58, ledR: 21,
  shelfY: 326,
  card: { x: 20, y: 340, w: 640, h: 160 },
  row1: 358, row2: 392, band: 404, bandBot: 496, atomY: 432,
  cutL: 76, cutR: 112, cutC: 556, cutC2: 592,   // the two surfaces in the cut-away
};
export const RUN_T = 4.2;                        // one trial, seconds
const SEED = 7;

// -- Metals: the ladder from Book III.1, with Book III.9.2's numbers ------------------

const MET = {
  magnesium: { sym: 'Mg', name: 'magnesium', pull: 2.7, tint: 'light' },
  zinc: { sym: 'Zn', name: 'zinc', pull: 1.1, tint: 'zinc' },
  iron: { sym: 'Fe', name: 'iron', pull: 0.8, tint: 'iron' },
  copper: { sym: 'Cu', name: 'copper', pull: 0.0, tint: 'copper' },
};
export const METAL_KEYS = ['magnesium', 'zinc', 'iron', 'copper'];
export function metalSym(m) { return MET[m].sym; }
export function metalName(m) { return MET[m].name; }
export function gapOf(a, b) { return MET[a].pull - MET[b].pull; }
export function metalCol(c, m) {
  const t = MET[m].tint;
  if (t === 'light') return mix(c.s5, c.label, 0.2);     // magnesium
  if (t === 'zinc') return mix(c.s1, c.label, 0.25);
  if (t === 'iron') return mix(c.s6, c.label, 0.2);
  return mix(c.s8, c.label, 0.1);                          // copper
}

// -- Liquids: how much of the gap the liquid lets through -------------------------------

const LIQ = {
  salt: { name: 'salt water', short: 'salt water', factor: 1.0, col: 'water', acid: false, vessel: 'beaker' },
  vinegar: { name: 'vinegar', short: 'vinegar', factor: 0.8, col: 's2', acid: true, vessel: 'beaker' },
  nimbu: { name: 'nimbu juice', short: 'nimbu', factor: 0.55, col: 's2', acid: true, vessel: 'nimbu' },
  none: { name: 'no liquid', short: 'no liquid', factor: 0, col: null, acid: false, vessel: 'beaker' },
};
export const LIQUID_KEYS = ['salt', 'vinegar', 'nimbu', 'none'];
export function liquidName(k) { return LIQ[k].name; }
export function liquidShort(k) { return LIQ[k].short; }
export function liquidCol(c, k) {
  const t = LIQ[k].col;
  return t ? c[t] : c.glass;
}
/** How bright the lamp is, 0..1: the gap on the ladder, times what the liquid lets through. */
export function brightness(left, right, liquid, wet) {
  const g = Math.abs(gapOf(left, right));
  if (g === 0 || liquid === 'none' || wet < 1) return 0;
  return Math.min(1, g / 2.7) * LIQ[liquid].factor;
}
/** The one word the lamp gets. It grades the push; a real red LED would want about 1.8 of it. */
export function brightWord(b) {
  if (b <= 0.001) return 'dark';
  if (b < 0.3) return 'faint';
  if (b < 0.7) return 'lit';
  return 'bright';
}
export function brightCol(c, b) {
  if (b <= 0.001) return c.bad;          // a chip background must be bright in the dark theme
  if (b < 0.3) return c.labelMuted;
  if (b < 0.7) return c.warning;
  return c.good;
}

// -- The model ---------------------------------------------------------------------------

export class Cell {
  constructor() {
    this.left = 'zinc';
    this.right = 'copper';
    this.liquid = 'salt';
    this.wire = 'on';           // 'on' | 'cut'
    this.wet = 1;               // 0 = dry glass, 1 = full
    this.open = false;          // the cut-away is open
    this.openT = 0;             // 0 shut, 1 open (clamped, so it settles)
    this.t = 0;
    this.running = false;
    const rnd = mulberry32(SEED);
    this.dots = Array.from({ length: 26 }, () => ({ off: rnd(), sp: 0.8 + rnd() * 0.5 }));
    this.pile = Array.from({ length: 24 }, (_, i) => {
      const a = i * 2.399, r = 3 + 3.4 * Math.sqrt(i);
      return { dx: Math.cos(a) * r, dy: Math.sin(a) * r };
    });
    this.ions = Array.from({ length: 16 }, () => ({
      x: rnd(), y: 0.06 + rnd() * 0.86, ph: rnd() * 6.28, k: rnd() < 0.5 ? 0 : 1, sp: 0.2 + rnd() * 0.3,
    }));
    this.bubbles = Array.from({ length: 6 }, () => ({ x: rnd(), ph: rnd(), sp: 0.5 + rnd() * 0.5, r: 4 + rnd() * 3 }));
    this.splash = Array.from({ length: 7 }, () => ({ x: rnd(), ph: rnd(), sp: 0.6 + rnd() * 0.6 }));
  }

  /** Set the bench up again. */
  reset(o = {}) {
    Object.assign(this, { left: 'zinc', right: 'copper', liquid: 'salt', wire: 'on', wet: 1, open: false, openT: 0 }, o);
    this.wetTarget = null;
    this.t = 0;
    this.running = false;
  }

  /** Start one trial. */
  trial() { this.t = 0; this.running = true; }

  /** Open or shut the cut-away. */
  toggleOpen() { this.open = !this.open; }

  /** Advance. Returns 'end' on the frame a trial finishes. */
  step(d) {
    // the level moves toward wetTarget and stops exactly on it, filling or draining
    if (this.wetTarget != null && this.wet !== this.wetTarget) {
      const k = d / (this.wetTarget > this.wet ? 1.1 : 0.8);
      this.wet = this.wetTarget > this.wet
        ? Math.min(this.wetTarget, this.wet + k)
        : Math.max(this.wetTarget, this.wet - k);
    }
    if (this.openT > 0 || this.open) {
      this.openT = Math.max(0, Math.min(1, this.openT + (this.open ? d / 0.35 : -d / 0.3)));
    }
    if (!this.running) return null;
    this.t += d;
    if (this.t >= RUN_T) { this.running = false; return 'end'; }
    return null;
  }

  get anode() { return gapOf(this.left, this.right) >= 0 ? this.left : this.right; }
  get cathode() { return gapOf(this.left, this.right) >= 0 ? this.right : this.left; }
  get anodeX() { return this.anode === this.left ? L.leftX : L.rightX; }
  get cathodeX() { return this.cathode === this.left ? L.leftX : L.rightX; }
  get bright() {
    // a cut wire is a cut circuit: whatever the ladder says, no current gets through
    return this.wire === 'on' ? brightness(this.left, this.right, this.liquid, this.wet) : 0;
  }
  /** Electrons only move when the wire is whole and there is a difference to push them. */
  get pushing() { return gapOf(this.left, this.right) !== 0; }
  get flowing() { return this.pushing && this.wire === 'on' && this.bright > 0; }
  /** Electrons with nowhere to go: at a cut wire, or piled on a strip with no liquid. */
  get piling() { return this.pushing && !this.flowing; }
  get eaten() { return this.flowing ? Math.min(1, this.t / RUN_T) : 0; }
  get stuckN() { return this.piling ? Math.min(24, Math.floor(this.t * 9)) : 0; }
  get dotN() { return this.flowing ? 4 + Math.round(21 * this.bright) : 0; }

  /** The wire from the giving strip to the taking strip, as a polyline. */
  path() {
    const ax = this.anodeX, cx = this.cathodeX, left = ax <= cx;
    return [
      [ax, L.stripTop], [ax, L.topY], [left ? L.legA : L.legB, L.topY],
      [left ? L.legB : L.legA, L.topY], [cx, L.topY], [cx, L.stripTop],
    ];
  }
  /** Where the electrons stop when they cannot get through. */
  pileAt() {
    if (this.wire === 'cut') return [this.anodeX, L.breakY];
    return [this.cathodeX, L.stripTop - 6];
  }
}

// -- The apparatus ------------------------------------------------------------------------

/** A point along a polyline, by arc length. */
function poly(pts, u) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d); total += d;
  }
  let want = Math.max(0, Math.min(0.999999, u)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? want / seg[i] : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    want -= seg[i];
  }
  return pts[0];
}

function liquidSurface(cell) {
  const b = L.beaker;
  return b.y + b.h - (b.y + b.h - L.waterY) * Math.max(0, Math.min(1, cell.wet));
}

function nimbuBox() {
  return { x: 340, y: 242, rx: 112, ry: 80 };
}

/** The juice (or nothing) behind the strips. */
export function drawVesselBack(ctx, c, cell) {
  if (cell.wet <= 0.01) return;
  if (cell.liquid === 'nimbu') {
    const n = nimbuBox();
    blob(ctx, n.x, n.y, n.rx, n.ry, 7, 0.02, cell.t * 0.4);
    ctx.fillStyle = darken(c.s2, 0.34);
    ctx.fill();
    blob(ctx, n.x, n.y + 4, n.rx, n.ry, 7, 0.02, cell.t * 0.4);
    ctx.fillStyle = lighten(mix(c.s2, c.warning, 0.35), 0.18);
    ctx.fill();
    return;
  }
  const b = L.beaker, sy = liquidSurface(cell);
  ctx.save();
  rr(ctx, b.x, sy, b.w, b.y + b.h - sy, 9);
  ctx.clip();
  const g = ctx.createLinearGradient(0, sy, 0, b.y + b.h);
  g.addColorStop(0, alpha(liquidCol(c, cell.liquid), 0.34));
  g.addColorStop(1, alpha(liquidCol(c, cell.liquid), 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(b.x, sy, b.w, b.y + b.h - sy);
  ctx.restore();
  // the surface line, a gentle wobble
  ctx.beginPath();
  for (let x = b.x + 6; x <= b.x + b.w - 6; x += 8) {
    const yy = sy + Math.sin(x * 0.09 + cell.t * 1.6) * 1.6;
    if (x === b.x + 6) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.strokeStyle = alpha(lighten(liquidCol(c, cell.liquid), 0.4), 0.85);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** Both strips, with the giving one eaten away as the trial runs. */
export function drawStrips(ctx, c, cell) {
  const side = (m, x) => {
    const eaten = cell.anode === m ? cell.eaten : 0;
    const w = L.stripW * (1 - 0.32 * eaten);
    const col = metalCol(c, m);
    const top = L.stripTop, bot = L.stripBot;
    // cushion
    rr(ctx, x - w / 2, top + 4, w, bot - top, 6);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    // body
    rr(ctx, x - w / 2, top, w, bot - top, 6);
    ctx.fillStyle = col;
    ctx.fill();
    // highlight
    rr(ctx, x - w / 2 + 3, top + 4, Math.max(3, w * 0.22), bot - top - 12, 3);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.75);
    ctx.fill();
    // the terminal tab
    rr(ctx, x - 7, top - 9, 14, 12, 4);
    ctx.fillStyle = darken(col, 0.15);
    ctx.fill();
    if (eaten > 0.05) {
      // the eaten top edge, a wavy bite
      ctx.beginPath();
      const bite = eaten * 9;
      for (let k = 0; k <= 4; k++) {
        const yy = top + k * 3;
        const off = k % 2 ? bite * 0.5 : 0;
        if (k === 0) ctx.moveTo(x - w / 2 + off, yy); else ctx.lineTo(x - w / 2 + off, yy);
      }
      ctx.strokeStyle = darken(col, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  side(cell.left, L.leftX);
  side(cell.right, L.rightX);
}

/** Ions drifting in the liquid: cations toward the taking strip, anions toward the giving one. */
export function drawIons(ctx, c, cell) {
  if (cell.wet < 0.35) return;
  const b = L.beaker, top = liquidSurface(cell) + 12, bot = b.y + b.h - 14;
  const n = nimbuBox();
  if (cell.liquid === 'nimbu') {
    ctx.save();
    blob(ctx, n.x, n.y + 4, n.rx - 6, n.ry - 6, 7, 0.02, cell.t * 0.4);
    ctx.clip();
  }
  const anodeF = (cell.anodeX - b.x) / b.w, cathF = (cell.cathodeX - b.x) / b.w;
  const live = cell.bright > 0;
  for (const ion of cell.ions) {
    const to = ion.k === 0 ? cathF : anodeF;
    const u = live ? Math.min(1, cell.t * ion.sp * 0.5) : 0;
    const fx = ion.x + (to - ion.x) * u;
    const x = b.x + 14 + fx * (b.w - 28);
    const y = top + ion.y * (bot - top) + (live ? Math.sin(cell.t * 1.4 + ion.ph) * 3 : 0);
    const col = cell.liquid === 'salt' && ion.k === 0 ? c.s7 : ion.k === 0 ? c.s4 : c.s3;
    ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x - 1.8, y - 2, 2.2, 1.4, -0.5);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.8); ctx.fill();
  }
  if (cell.liquid === 'nimbu') ctx.restore();
}

/** Bubbles off the taking strip while the current runs. */
export function drawBubbles(ctx, c, cell) {
  if (!cell.running || !cell.flowing) return;
  const b = L.beaker, top = liquidSurface(cell) + 6, bot = b.y + b.h - 8;
  const x0 = cell.cathodeX + (cell.cathodeX < 340 ? 26 : -26);
  for (const bu of cell.bubbles) {
    const life = (cell.t * 0.42 * bu.sp + bu.ph) % 1;
    const y = bot - life * (bot - top);
    const x = x0 + (bu.x - 0.5) * 22 + Math.sin(cell.t * 2 + bu.ph) * 4;
    const r = bu.r * (0.5 + 0.7 * Math.sin(Math.min(1, life * 3) * Math.PI * 0.5));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.glass, 0.55), 0.5 * Math.min(1, (1 - life) * 3));
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Splashes when the liquid is poured in or away. */
function drawSplash(ctx, c, cell) {
  if (cell.wetTarget == null || cell.wet === cell.wetTarget) return;
  const b = L.beaker, sy = liquidSurface(cell);
  for (const s of cell.splash) {
    const life = (cell.t * 1.5 * s.sp + s.ph) % 1;
    if (life > 0.5) continue;
    const x = b.x + 40 + s.x * (b.w - 80);
    const y = sy - 4 - life * 46;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(liquidCol(c, cell.liquid), 0.35), 0.9 * (1 - life * 2));
    ctx.fill();
  }
}

/** The glass in front of everything, or the nimbu's skin. */
export function drawVesselFront(ctx, c, cell) {
  drawSplash(ctx, c, cell);
  if (cell.liquid === 'nimbu') {
    const n = nimbuBox();
    // the skin, the stalk and the face sit in front of the strips
    ellipse(ctx, n.x - 40, n.y - 42, 32, 14, -0.5);
    ctx.fillStyle = alpha(lighten(c.s2, 0.7), 0.6);
    ctx.fill();
    // the little stalk
    rr(ctx, n.x - 6, n.y - n.ry - 10, 12, 20, 5);
    ctx.fillStyle = mix(c.mold, c.waste, 0.4);
    ctx.fill();
    // a face: this nimbu is on the bench, not in a beaker
    for (const s of [-1, 1]) {
      ellipse(ctx, n.x + s * 30, n.y - 4, 7.5, 9);
      ctx.fillStyle = darken(c.s2, 0.74);
      ctx.fill();
      ellipse(ctx, n.x + s * 30 + 2, n.y - 7, 2.8, 3);
      ctx.fillStyle = lighten(c.s2, 0.85);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(n.x, n.y + 16, 16, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(c.s2, 0.62);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }
  const b = L.beaker;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = alpha(c.glass, 0.07);
  ctx.fill();
  ctx.strokeStyle = c.glass;
  ctx.lineWidth = 3;
  ctx.stroke();
  // the rim
  ctx.beginPath();
  ctx.moveTo(b.x - 7, b.y);
  ctx.lineTo(b.x + b.w + 7, b.y);
  ctx.strokeStyle = lighten(c.glass, 0.3);
  ctx.lineWidth = 4;
  ctx.stroke();
  // a highlight down the left wall
  rr(ctx, b.x + 8, b.y + 16, 6, b.h - 42, 3);
  ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.6);
  ctx.fill();
  // a tick mark for the level
  ctx.beginPath();
  ctx.moveTo(b.x + b.w - 20, L.waterY);
  ctx.lineTo(b.x + b.w - 6, L.waterY);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** The wire over the top, with a gap where it is cut. */
export function drawWire(ctx, c, cell) {
  const ax = cell.anodeX, cx = cell.cathodeX, left = ax <= cx;
  const stroke = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = darken(c.waste, 0.35);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.label;
    ctx.stroke();
  };
  const lA = left ? L.legA : L.legB, lB = left ? L.legB : L.legA;
  if (cell.wire === 'cut') {
    stroke([[ax, L.stripTop], [ax, L.breakY + 14]]);
    stroke([[ax, L.breakY - 14], [ax, L.topY], [lA, L.topY], [lB, L.topY], [cx, L.topY], [cx, L.stripTop]]);
    for (const y of [L.breakY - 14, L.breakY + 14]) {
      ctx.beginPath();
      ctx.arc(ax, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.bad, 0.25);
      ctx.fill();
    }
    return;
  }
  stroke([[ax, L.stripTop], [ax, L.topY], [lA, L.topY], [lB, L.topY], [cx, L.topY], [cx, L.stripTop]]);
  // two little pins holding it to the wall
  for (const [x, y] of [[ax, L.topY - 4], [cx, L.topY - 4]]) {
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.wood, 0.25);
    ctx.fill();
  }
}

/** Electrons running the wire, and the pile-up when they cannot get home. */
export function drawElectrons(ctx, c, cell) {
  const b = cell.bright;
  const live = cell.flowing && cell.t > 0.15;
  if (live) {
    const pts = cell.path();
    const n = cell.dotN;
    const speed = 0.1 + 0.42 * b;
    for (let i = 0; i < n; i++) {
      const d = cell.dots[i];
      const u = (d.off + cell.t * speed * d.sp) % 1;
      const [x, y] = poly(pts, u);
      electron(ctx, c, x, y, 4.4);
      // a short tail, so the direction reads
      const [px, py] = poly(pts, (u - 0.02 + 1) % 1);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.strokeStyle = alpha(c.s1, 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const stuck = cell.stuckN;
  if (stuck > 0) {
    const [px, py] = cell.pileAt();
    for (let i = 0; i < stuck; i++) {
      const p = cell.pile[i];
      electron(ctx, c, px + p.dx, py + p.dy, 4);
    }
  }
}

/** A blue dot with a cushion and a shine: the Lens draws electrons like this, which they are not. */
function electron(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s1, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.34, r * 0.24, -0.5);
  ctx.fillStyle = alpha(lighten(c.s1, 0.8), 0.85);
  ctx.fill();
}

/** The lamp on the wire. It is a meter for the size of the gap, not a bulb that really lights. */
export function drawLed(ctx, c, cell) {
  const b = cell.bright, x = L.ledX, y = L.ledY;
  if (b > 0.01) {                       // the lamp really glows, so it earns light
    ctx.beginPath();
    ctx.arc(x, y - 12, 34 + 12 * b, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.1 * b);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 12, 24 + 6 * b, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.22 * b);
    ctx.fill();
  }
  // base plate
  rr(ctx, x - 30, y - 2, 60, 13, 6);
  ctx.fillStyle = darken(c.raised, 0.35);
  ctx.fill();
  rr(ctx, x - 30, y - 7, 60, 13, 6);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.3);
  ctx.fill();
  // the flat side faces the anode, so the polarity reads
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 3);
  ctx.lineTo(x - 12, y - 3);
  ctx.lineTo(x - 12, y - 7);
  ctx.strokeStyle = darken(c.raised, 0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // dome
  ctx.beginPath();
  ctx.moveTo(x - 23, y - 6);
  ctx.arc(x, y - 6, 23, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 19, y - 7);
  ctx.arc(x, y - 7, 19, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = b > 0.01 ? c.warning : mix(c.raised, c.waste, 0.4);
  ctx.fill();
  if (b > 0.01) {
    ctx.beginPath();
    ctx.arc(x, y - 7, 10, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.warning, 0.75), 0.55 * b);
    ctx.fill();
  }
  ellipse(ctx, x - 8, y - 17, 7, 3.6, -0.6);
  ctx.fillStyle = alpha(lighten(c.label, 0.7), 0.55);
  ctx.fill();
}

/** The two metal names and the lamp's word. */
export function drawApparatusChips(ctx, c, cell) {
  pill(ctx, c, metalName(cell.left), L.leftX - 34, 96, { bg: metalCol(c, cell.left), size: 14, align: 'right' });
  pill(ctx, c, metalName(cell.right), L.rightX + 34, 96, { bg: metalCol(c, cell.right), size: 14, align: 'left' });
  const b = cell.bright;
  pill(ctx, c, `lamp: ${brightWord(b)}`, L.ledX, 96, { bg: brightCol(c, b), size: 15 });
}

// -- The cut-away: the same cell, a hundred million times closer --------------------------

export function drawCutaway(ctx, c, cell) {
  const card = L.card;
  // the panel
  rr(ctx, card.x, card.y + 5, card.w, card.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, card.x, card.y, card.w, card.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();

  // The lid: a cover with a handle, and on it the two views the slide promises - the cell
  // as big as your hand, and the same cell a hundred million times closer. No words.
  function drawLidArt(ctx, c, cell, ly, lidTo) {
    const cy = Math.min(ly + (lidTo - ly) / 2, lidTo - 42);
    // the Lens, held over the cell
    ctx.beginPath();
    ctx.arc(150, cy, 50, 0, Math.PI * 2);
    ctx.strokeStyle = darken(c.glass, 0.3);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(150, cy, 47, 0, Math.PI * 2);
    ctx.strokeStyle = c.glass;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();                                    // the handle, a filled shape
    ctx.translate(188, cy + 30);
    ctx.rotate(0.8);
    rr(ctx, -6, 0, 12, 34, 6);
    ctx.fillStyle = darken(mix(c.wood, c.waste, 0.4), 0.2);
    ctx.fill();
    rr(ctx, -6, -3, 12, 34, 6);
    ctx.fillStyle = mix(c.wood, c.waste, 0.4);
    ctx.fill();
    ctx.restore();
    // inside the lens: the cell, as big as your hand
    rr(ctx, 118, cy - 28, 66, 58, 7);
    ctx.fillStyle = alpha(c.water, 0.26);
    ctx.fill();
    ctx.strokeStyle = alpha(c.glass, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (const dx of [-16, 16]) {
      const m = dx < 0 ? cell.left : cell.right;
      rr(ctx, 151 + dx - 3.5, cy - 34, 7, 46, 3);
      ctx.fillStyle = darken(metalCol(c, m), 0.3);
      ctx.fill();
      rr(ctx, 151 + dx - 3.5, cy - 37, 7, 46, 3);
      ctx.fillStyle = metalCol(c, m);
      ctx.fill();
    }
    if (cell.wet > 0.5) {
      for (const d of [[132, cy + 8], [146, cy - 14], [166, cy + 16], [140, cy - 2]]) {
        ctx.beginPath();
        ctx.arc(d[0], d[1], 4.5, 0, Math.PI * 2);
        ctx.fillStyle = d[0] < 151 ? c.s7 : c.s3;
        ctx.fill();
      }
    }
    // and the two views are joined by the Lens's reach
    ctx.save();
    ctx.strokeStyle = alpha(c.glass, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(214, cy - 30); ctx.lineTo(374, cy - 40);
    ctx.moveTo(214, cy + 30); ctx.lineTo(374, cy + 40);
    ctx.stroke();
    ctx.restore();
    // what the lens sees: the same two strips, a hundred million times closer
    const zl = 398, zr = 540;
    for (const [x, m] of [[zl, cell.left], [zr, cell.right]]) {
      rr(ctx, x - 14, cy - 42, 28, 84, 5);
      ctx.fillStyle = darken(metalCol(c, m), 0.62);
      ctx.fill();
      rr(ctx, x - 14, cy - 46, 28, 84, 5);
      ctx.fillStyle = darken(metalCol(c, m), 0.34);
      ctx.fill();
      rr(ctx, x - 11, cy - 42, 5, 74, 2.5);
      ctx.fillStyle = alpha(lighten(metalCol(c, m), 0.4), 0.55);
      ctx.fill();
    }
    drawAtomCharCol(ctx, c, MET[cell.left].sym, zl, cy, 14, cell.t, { label: MET[cell.left].sym, mood: 'happy' }, metalCol(c, cell.left));
    drawAtomCharCol(ctx, c, MET[cell.right].sym, zr, cy, 14, cell.t, { label: MET[cell.right].sym, mood: 'happy' }, metalCol(c, cell.right));
    for (let i = 0; i < 5; i++) {
      const x = zl + 32 + i * 23, y = cy - 28 + (i % 3) * 28;
      ctx.beginPath();
      ctx.arc(x, y + 2, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = darken(i % 2 ? c.s7 : c.s3, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? c.s7 : c.s3;
      ctx.fill();
    }
    for (let i = 0; i < 3; i++) electron(ctx, c, zl + 34 + i * 30, cy + (i % 2 ? 20 : -20), 4.5);
  }

  // The lid slides down out of the card and shrinks away. It never reaches the part-tag
  // row above, and the words that ask for it live in the chip row, which it never covers.
  const lidFrom = card.y + 36, lidTo = card.y + card.h - 4;
  const lidA = Math.max(0, 1 - cell.openT * 1.9);
  if (lidA > 0.06) {
    const ly = lidFrom + 112 * outBack(Math.min(1, cell.openT * 1.5));
    ctx.save();
    ctx.globalAlpha = lidA;
    rr(ctx, card.x + 4, ly, card.w - 8, lidTo - ly, 9);
    ctx.fillStyle = mix(c.raised, c.bgSurface, 0.4);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawLidArt(ctx, c, cell, ly, lidTo);
    ctx.restore();
  }
  if (cell.openT <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = Math.min(1, cell.openT * 1.6);
  // the two surfaces, seen edge on
  const surf = (x0, x1, m) => {
    rr(ctx, x0, L.band, x1 - x0, L.bandBot - L.band, 6);
    ctx.fillStyle = darken(metalCol(c, m), 0.62);
    ctx.fill();
    rr(ctx, x0, L.band - 4, x1 - x0, L.bandBot - L.band, 6);
    ctx.fillStyle = darken(metalCol(c, m), 0.34);
    ctx.fill();
    rr(ctx, x0 + 3, L.band, 5, L.bandBot - L.band - 10, 2.5);
    ctx.fillStyle = alpha(lighten(metalCol(c, m), 0.4), 0.55);
    ctx.fill();
  };
  surf(L.cutL, L.cutR, cell.left);
  surf(L.cutC, L.cutC2, cell.right);

  const leftGives = gapOf(cell.left, cell.right) >= 0;      // the same test the getters use
  const ax = leftGives ? (L.cutL + L.cutR) / 2 : (L.cutC + L.cutC2) / 2;
  const cx = leftGives ? (L.cutC + L.cutC2) / 2 : (L.cutL + L.cutR) / 2;
  const live = cell.flowing && cell.t > 0.15;
  const moving = cell.running && live;

  // ions in the magnified water
  const w0 = L.cutR + 8, w1 = L.cutC - 8;
  const rnd = mulberry32(SEED + 11);
  for (let i = 0; i < 7; i++) {
    const x0 = w0 + rnd() * (w1 - w0), y0 = 416 + rnd() * 40, ph = rnd() * 6.3, k = i % 2;
    const to = k === 0 ? cx : ax;
    const u = live ? Math.min(1, cell.t * 0.4) : 0;
    const x = x0 + (to - x0) * u;
    const y = y0 + (live ? Math.sin(cell.t * 1.5 + ph) * 2.5 : 0);
    const col = k === 0 ? (cell.liquid === 'salt' ? c.s7 : c.s4) : c.s3;
    ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  }

  // one electron tries to cross the water and turns back: electrons do not go through liquid
  const ex = 372, ey = 470;
  ctx.save();
  ctx.strokeStyle = alpha(c.s1, 0.4);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(ex - 96, ey);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();
  const eu = moving ? Math.abs(((cell.t * 0.3) % 0.5) / 0.5 * 2 - 1) : 0.3;
  electron(ctx, c, ex - 96 * (1 - eu), ey, 4.4);
  ctx.beginPath();
  ctx.moveTo(ex - 8, ey - 8); ctx.lineTo(ex + 8, ey + 8);
  ctx.moveTo(ex + 8, ey - 8); ctx.lineTo(ex - 8, ey + 8);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // the giving surface: an atom letting two electrons go, and the ion it leaves behind
  drawAtomCharCol(ctx, c, MET[cell.left].sym, ax, L.atomY, 15, cell.t, {
    label: MET[cell.left].sym, mood: moving ? 'sad' : 'happy',
    armTo: leftGives ? [ax + 54, L.atomY - 12] : [ax - 54, L.atomY - 12],
  }, metalCol(c, cell.left));
  if (leftGives) {
    const dir = ax < 340 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const e = 22 + i * 24 + (moving ? (cell.t * 46) % 28 : 0);
      electron(ctx, c, ax + dir * (e + 16), L.atomY - 12 + i * 11, 5);
    }
    if (moving || cell.eaten > 0) {
      const zx = ax + dir * (86 + (moving ? (cell.t * 24) % 30 : 0));
      drawAtomCharCol(ctx, c, MET[cell.left].sym, zx, L.atomY - 18, 10, cell.t, { label: MET[cell.left].sym + '2+', mood: 'happy' }, metalCol(c, cell.left));
    }
  }
  // the taking surface: electrons land, something takes them, gas comes off
  drawAtomCharCol(ctx, c, MET[cell.right].sym, cx, L.atomY, 15, cell.t, {
    label: MET[cell.right].sym, mood: 'happy',
  }, metalCol(c, cell.right));
  if (!leftGives) {
    const dir = cx > 340 ? -1 : 1;
    for (let i = 0; i < 4; i++) {
      const e = 20 + i * 24 + (moving ? (cell.t * 40) % 26 : 0);
      electron(ctx, c, cx + dir * (e + 18), L.atomY - 12 + i * 11, 5);
    }
    if (live) {
      drawAtomCharCol(ctx, c, 'H', cx + dir * 60, L.atomY - 14, 9, cell.t, { label: 'H+' });
      for (let i = 0; i < 3; i++) {
        const life = (cell.t * 0.5 * (0.7 + i * 0.2) + i * 0.31) % 1;
        const bx = cx + (cx > 340 ? 32 : -32) + Math.sin(cell.t * 2 + i) * 3;
        const by = 490 - life * 78;
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 + i * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.5 * Math.min(1, (1 - life) * 3));
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by, 4.5 + i * 1.4, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.glass, 0.8);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  // part tags, with a leader down to each surface
  if (cell.tags !== false) {
    const tag = (text, x, tx) => {
      pill(ctx, c, text, x, L.row2, { bg: c.s5, size: 14 });
      leader(ctx, x, L.row2 + 14, tx, L.band + 2, c.labelMuted, 0.6);
    };
    tag(`${MET[cell.left].sym} strip`, 94, ax);
    tag('the water', 334, 334);
    tag(`${MET[cell.right].sym} strip`, 574, cx);
  }
  ctx.restore();
}

/** The whole bench, in the order a body reads it: liquid, strips, ions, glass, wire, lamp, cut-away. */
export function drawCell(ctx, c, cell, t) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 20, 660, L.shelfY);
  drawVesselBack(ctx, c, cell);
  drawStrips(ctx, c, cell);
  drawIons(ctx, c, cell);
  drawBubbles(ctx, c, cell);
  drawVesselFront(ctx, c, cell);
  drawWire(ctx, c, cell);
  drawLed(ctx, c, cell);
  drawElectrons(ctx, c, cell);
  drawCutaway(ctx, c, cell);
  drawApparatusChips(ctx, c, cell);
}

function chipW(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

/**
 * A chip row that never overflows: items run left to right and the oldest are
 * dropped until the rest fit, with one chip pinned to the right edge.
 * items: [{ text, bg, size?, pulse?, pop? }], right: { text, bg }, y: row centre.
 */
export function drawChipRow(ctx, c, items, y, right, t) {
  const x0 = L.card.x, x1 = L.card.x + L.card.w;
  const rw = right ? chipW(ctx, c, right.text, 14) + 10 : 0;
  const keep = items.slice();
  const total = () => keep.reduce((s, it) => s + chipW(ctx, c, it.text, it.size ?? 14) + 8, 0);
  while (keep.length > 1 && x0 + total() + rw > x1) keep.splice(1, 1);
  let px = x0;
  for (const it of keep) {
    const o = { bg: it.bg, size: it.size ?? 14, align: 'left', ...(it.pop || {}) };
    if (it.pulse) o.scale = 1 + 0.05 * Math.sin(t * 5);
    const r = pill(ctx, c, it.text, px, y, o);
    px = r.x0 + r.w + 8;
  }
  if (right) pill(ctx, c, right.text, x1, y, { bg: right.bg, size: 14, align: 'right' });
}
