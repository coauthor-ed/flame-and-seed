/**
 * RelayKit - the relay-and-amplification rig for lesson 07-01-01, "One molecule
 * in": a messenger molecule in the blood, one receptor in a liver cell's wall, a
 * chain of relay proteins that each activate many of the next, and the sugar bank
 * at the bottom that the last enzyme pays out from. Shared by the three
 * RelayAmplifierScene presets. Not a scene: no class extends a simulation here.
 *
 * The counts are the lesson's own, and they come straight off slide s04: the
 * receptor is 1, every relay step multiplies by GROWTH = 100, so a four-step chain
 * reads 1, 100, 10,000, 1,000,000 - the four numbers the slide spells out. Each
 * active last enzyme clips YIELD = 2 glucose off the bank, so one messenger with a
 * four-step chain puts 2,000,000 glucose into the blood: "millions", as the slide
 * says. The bank holds BANK_UNITS, which is the only thing that stops a six-step
 * chain: it asks for twenty billion and the cell has a billion, so the bank runs dry.
 * That is the honest way to show six steps - the chain does not stop growing, the
 * bank does.
 *
 * Kabir's one-to-one relay (the what-if) sets GROWTH to 1: 1, 1, 1, 1, 1, so one
 * messenger releases 2 glucose. Getting the slide's 2,000,000 that way needs
 * 1,000,000 messengers, which is exactly the arithmetic on slide s06.
 */
import {
  W, H, rr, ellipse, blob, pill, font, mix, alpha, lighten, darken, mulberry32, outBack, drawWall, leader,
} from '../shared/StoryKit.js';
import { drawGlucose } from '../shared/WaterKit.js';

// -- the model numbers ---------------------------------------------------------

export const GROWTH = 100;            // each relay step activates this many of the next
export const YIELD = 2;               // glucose clipped off the bank per active last enzyme
export const BANK_UNITS = 1e9;        // glucose in the bank, so a six-step chain runs it dry
export const BIG = 1e12;              // ceiling on a drawn count
export const STEP_KEYS = [2, 4, 6];
export const MSG_KEYS = [1, 10, 100];

// -- layout --------------------------------------------------------------------

export const LAY = {
  blood: { y: 0, h: 62 },
  wall: { y: 62, h: 36 },
  cell: { x: 14, y: 94, w: 652, h: 336 },
  tile: { y: 140, h: 120, gap: 14, wMax: 150 },
  wide: { x0: 56, x1: 624 },          // five tiles: the chain uses the whole width
  narrow: { x0: 78, x1: 428 },        // one or three tiles, with the out card in the right flank
  chipsY: 452,
  footY: 492,
  tideTop: 100,
  tideFloor: 300,
};

/**
 * Where the chain, the receptor, the bank and the out card sit for a chain of n
 * steps. The first step is the receptor itself, so the relay proteins drawn in
 * tiles are steps 2..n: a four-step chain shows three tiles and reads 100,
 * 10,000, 1,000,000, which is the chain slide s04 spells out. A short chain
 * leaves the right flank free, so the out card moves up into it.
 */
export function layoutFor(n) {
  const th = LAY.tile.h;
  const k = Math.max(1, n - 1);
  const wide = k >= 4;
  const band = wide ? LAY.wide : LAY.narrow;
  const w = Math.min(LAY.tile.wMax, Math.floor((band.x1 - band.x0 - LAY.tile.gap * (k - 1)) / k));
  const y = LAY.tile.y;
  const tiles = [];
  for (let j = 0; j < k; j++) tiles.push({ x: band.x0 + j * (w + LAY.tile.gap), y, w });
  const bank = wide ? { x: 40, y: 296, w: 384, h: 100 } : { x: 44, y: 296, w: 592, h: 100 };
  const out = wide ? { x: 440, y: 296, w: 216, h: 100 } : { x: 452, y: y, w: 188, h: th };
  return {
    th, tiles, receptorX: tiles[0].x + tiles[0].w / 2, bank, out,
    lastX: tiles[tiles.length - 1].x + tiles[tiles.length - 1].w / 2,
  };
}

/** Which station a tap at (x, y) lands on, or -1. The whole tile is the target. */
export function hitStation(lay, p) {
  for (let i = 0; i < lay.tiles.length; i++) {
    const t = lay.tiles[i];
    if (p.x >= t.x - 6 && p.x <= t.x + t.w + 6 && p.y >= t.y - 6 && p.y <= t.y + lay.th + 6) return i;
  }
  return -1;
}
/** A tap near the receptor's outer face, or -1. */
export function hitReceptor(lay, p) {
  return Math.abs(p.x - lay.receptorX) < 48 && p.y > 8 && p.y < LAY.wall.y + 20 ? 0 : -1;
}
export function hitBank(lay, p) {
  const b = lay.bank;
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h ? 0 : -1;
}

// -- numbers -------------------------------------------------------------------

/** 1000000 -> "1,000,000" */
export function commas(n) {
  const s = String(Math.max(0, Math.round(n)));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

/** Short form for a chip: full digits up to a million, then M and B. */
export function compact(n) {
  if (n < 1e6) return commas(n);
  const m = n / 1e6;
  if (m < 999.5) return `${Math.round(m)}M`;
  return `${Math.round(n / 1e9)}B`;
}

/** A tick or a cross on a disc, drawn rather than typed: the body font has no glyph for it. */
export function drawMark(ctx, c, x, y, ok, r = 12) {
  const col = ok ? c.good : c.bad;
  ctx.beginPath();
  ctx.arc(x, y + 2, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.stroke();
}

// -- a render cache for live numbers -------------------------------------------
// A number redrawn with a new value every frame reads as a different label each
// time. Kept in a WeakMap, off the scene object, so the come-to-rest probe
// never sees it.

export class Held {
  constructor(every = 0.4) { this.every = every; this.m = new Map(); }
  reset() { this.m.clear(); }
  get(key, make) {
    const e = this.m.get(key);
    if (e && e.age < this.every) { e.age += 1; return e.v; }
    const v = String(make());
    this.m.set(key, { v, age: 0 });
    return v;
  }
}
const HELD = new WeakMap();
export function heldFor(scene, every = 0.4) {
  let h = HELD.get(scene);
  if (!h) { h = new Held(every); HELD.set(scene, h); }
  return h;
}

// -- the model -----------------------------------------------------------------

const T_IN = 0.95, T_FIT = 0.75, T_STEP = 0.42, T_OUT = 1.8;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * One relay. o: { messengers, steps, amplify, stopAt, bank }
 *   amplify  true: each step activates GROWTH of the next (the real relay)
 *             false: each step activates exactly one of the next (Kabir's rule)
 *   stopAt   'in' | 'fit' | 'wave' | 'end' - where the scripted run halts
 * step(d) returns '' or the name of the phase that just ended.
 */
export class Relay {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.messengers = o.messengers ?? 1;
    this.steps = Math.max(1, Math.min(6, o.steps ?? 4));
    this.amplify = o.amplify !== false;
    this.stopAt = o.stopAt ?? 'end';
    this.bank = o.bank ?? BANK_UNITS;
    this.n = this.counts();
    this.t = 0; this.pt = 0;
    this.phase = 'idle';
    this.fit = 0;          // 0 free .. 1 the messenger is in the pocket
    this.bend = 0;         // 0..1 the receptor's inside face has swung
    this.wave = 0;         // how far the wave has travelled, in steps
    this.flood = 0;        // 0..1 glucose leaving the bank
    this.out = 0;
    this.bankLeft = this.bank;
    this.dry = false;
    this.tideY = LAY.tideFloor;
    this.busy = false;
    this.done = false;
    return this;
  }

  /** The count at every step: the receptor, then one row per relay step. */
  counts() {
    const a = [this.messengers];
    for (let i = 1; i < this.steps; i++) a.push(this.amplify ? Math.min(a[i - 1] * GROWTH, BIG) : a[i - 1]);
    return a;
  }

  /** Glucose the chain asks for, capped by what the bank holds. */
  demand() { return Math.min(this.asked(), this.bank); }
  /** What the cell would have to be asked for, with no bank in the way. */
  asked() { return this.n[this.steps - 1] * YIELD; }
  /** Glucose released per messenger. */
  perMessenger() { return this.demand() / Math.max(1, this.messengers); }
  /** How full the bank still is, 0..1. */
  frac() { return this.bankLeft / this.bank; }

  begin() {
    this.phase = 'in'; this.pt = 0; this.t = 0;
    this.fit = 0; this.bend = 0; this.wave = 0; this.flood = 0;
    this.out = 0; this.bankLeft = this.bank; this.dry = false;
    this.tideY = LAY.tideFloor;
    this.busy = true; this.done = false;
  }

  _halt() { this.phase = 'done'; this.pt = 0; this.busy = false; this.done = true; }

  step(d) {
    if (this.phase === 'idle' || this.phase === 'done') return '';
    this.t += d; this.pt += d;
    if (this.phase === 'in') {
      this.fit = clamp01(this.pt / T_IN) * 0.3;
      if (this.pt >= T_IN) {
        if (this.stopAt === 'in') { this._halt(); return 'in'; }
        this.phase = 'fit'; this.pt = 0; return 'in';
      }
    } else if (this.phase === 'fit') {
      const u = clamp01(this.pt / T_FIT);
      this.fit = 0.3 + 0.7 * u;
      this.bend = u;
      if (this.pt >= T_FIT) {
        if (this.stopAt === 'fit') { this._halt(); return 'fit'; }
        this.phase = 'wave'; this.pt = 0; return 'fit';
      }
    } else if (this.phase === 'wave') {
      this.wave = Math.min(this.steps, this.pt / T_STEP);
      if (this.pt >= T_STEP * this.steps) {
        if (this.stopAt === 'wave') { this._halt(); return 'wave'; }
        this.phase = 'out'; this.pt = 0; return 'wave';
      }
    } else if (this.phase === 'out') {
      const u = clamp01(this.pt / T_OUT);
      this.flood = u;
      this.out = Math.round(this.demand() * u);
      this.bankLeft = this.bank - this.out;
      this.dry = u > 0.98 && this.asked() >= this.bank;
      this.tideY = LAY.tideFloor - (LAY.tideFloor - LAY.tideTop) * Math.pow(u, 0.75) * (this.amplify ? 1 : 0.3);
      if (this.pt >= T_OUT) {
        this.out = this.demand();
        this.bankLeft = this.bank - this.out;
        this.dry = this.asked() >= this.bank;
        this.tideY = LAY.tideFloor - (LAY.tideFloor - LAY.tideTop) * (this.amplify ? 1 : 0.3);
        this._halt();
        return 'end';
      }
    }
    return '';
  }

  /** 0..1: how lit station i is right now. */
  on(i) { return clamp01(this.wave - i); }
  /** 0..1: how far the one drawn messenger has come along the blood. */
  arrive() { return clamp01(this.pt / T_IN); }
  /** How many messenger dots drift in the blood. */
  dots() { return Math.min(4, this.messengers); }
}

/** The gland that makes the messengers: liver-sized in the one-to-one world. */
export function glandBig(relay) { return !relay.amplify && relay.done; }

// -- drawing --------------------------------------------------------------------

/** The warm kitchen wall, so the scene never sits on a bare void. */
export function drawBackdrop(ctx, c) { drawWall(ctx, c); }

/** The blood vessel band across the top, with red cells drifting in it. */
export function drawBlood(ctx, c, t, o = {}) {
  const col = mix(c.s6, c.bgDeep, 0.52);
  ctx.fillStyle = col;
  ctx.fillRect(0, 0, W, LAY.blood.h);
  const rnd = mulberry32(9);
  for (let i = 0; i < 5; i++) {
    const rx = 12 + rnd() * 4;
    const bx = ((rnd() * W + t * (7 + i * 3)) % (W + 100)) - 50;
    const by = 16 + rnd() * 26;
    ellipse(ctx, bx, by + 2, rx, rx * 0.8);
    ctx.fillStyle = alpha(darken(c.s6, 0.5), 0.75);
    ctx.fill();
    ellipse(ctx, bx, by, rx, rx * 0.8);
    ctx.fillStyle = mix(c.s6, c.bgSurface, 0.18);
    ctx.fill();
    ellipse(ctx, bx - rx * 0.3, by - rx * 0.26, rx * 0.3, rx * 0.18, -0.5);
    ctx.fillStyle = alpha(lighten(c.s6, 0.5), 0.8);
    ctx.fill();
  }
  if (o.gland) drawGland(ctx, c, o.gland, t);
}

/** The gland that makes the messengers, and the liver it would have to match. */
function drawGland(ctx, c, o, t) {
  const big = o.big ? 1 : 0;
  const x = o.x ?? 556, y = o.y ?? 32;
  // a pale pocket in the blood, so the gland is not lost among the red cells
  const plate = big ? { w: 250, h: 52 } : { w: 96, h: 46 };
  rr(ctx, x - plate.w / 2, y - plate.h / 2 + 2, plate.w, plate.h, 12);
  ctx.fillStyle = alpha(darken(mix(c.bgSurface, c.s6, 0.2), 0.5), 0.55);
  ctx.fill();
  rr(ctx, x - plate.w / 2, y - plate.h / 2, plate.w, plate.h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.s6, 0.3);
  ctx.fill();
  if (big) {
    // the liver it would have to match, at the same scale
    ellipse(ctx, x - 88, y + 2, 27, 21);
    ctx.fillStyle = darken(c.meat, 0.35);
    ctx.fill();
    ellipse(ctx, x - 88, y - 3, 27, 21);
    ctx.fillStyle = c.meat;
    ctx.fill();
    ellipse(ctx, x - 96, y - 9, 9, 5, -0.5);
    ctx.fillStyle = alpha(lighten(c.meat, 0.5), 0.8);
    ctx.fill();
  }
  const r = (big ? 25 : 17) + (big ? Math.sin(t * 2.2) * 1.2 : 0);
  const col = big ? c.warning : c.s3;
  ellipse(ctx, x, y + 3, r + 2, r * 0.9 + 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.9);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.8);
  ctx.fill();
  drawFace(ctx, c, x, y + 2, r * 0.72, big ? 'sad' : 'wait', t, col);
}

/** The wall: a lipid bilayer band with the receptor standing in it. */
export function drawWallBand(ctx, c) {
  const y = LAY.wall.y, h = LAY.wall.h;
  const col = mix(c.bgSurface, c.s5, 0.34);
  ctx.fillStyle = col;
  ctx.fillRect(0, y, W, h);
  const head = mix(c.s5, c.label, 0.3);
  for (let x = 8; x < W; x += 15) {
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.arc(x + (k ? 7 : 0), y + 8 + k * (h - 16), 5.5, 0, Math.PI * 2);
      ctx.fillStyle = head;
      ctx.fill();
    }
  }
  ctx.strokeStyle = alpha(darken(col, 0.45), 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y + 1); ctx.lineTo(W, y + 1);
  ctx.moveTo(0, y + h - 1); ctx.lineTo(W, y + h - 1);
  ctx.stroke();
}

/** The cell body: a big soft bag with a little soup in it. */
export function drawCellBody(ctx, c) {
  const b = LAY.cell;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 30);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s1, 0.16), 0.4);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 30);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.16);
  ctx.fill();
  const rnd = mulberry32(21);
  for (let i = 0; i < 18; i++) {
    const dx = b.x + 30 + rnd() * (b.w - 60);
    const dy = b.y + 36 + rnd() * (b.h - 66);
    if (dy < LAY.tideFloor + 14 && rnd() < 0.6) continue;
    ellipse(ctx, dx, dy, 4 + rnd() * 5, 3 + rnd() * 4, rnd() * 3);
    ctx.fillStyle = alpha(mix(c.bgDeep, c.glass, 0.45), 0.45);
    ctx.fill();
  }
  ctx.strokeStyle = alpha(darken(mix(c.s1, c.bgDeep, 0.3), 0.55), 0.9);
  ctx.lineWidth = 3;
  rr(ctx, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 29);
  ctx.stroke();
  ellipse(ctx, b.x + 130, b.y + 16, 96, 13, -0.04);
  ctx.fillStyle = alpha(lighten(c.s1, 0.5), 0.18);
  ctx.fill();
}

/** A flood of glucose filling the cytoplasm up to relay.tideY. */
export function drawTide(ctx, c, tideY, t) {
  if (tideY >= LAY.tideFloor - 2) return;
  const b = LAY.cell;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(b.x + 6, LAY.tideFloor);
  ctx.lineTo(b.x + 6, tideY);
  for (let x = b.x + 6; x <= b.x + b.w - 6; x += 24) {
    ctx.lineTo(x, tideY + Math.sin(x * 0.06 + t * 1.6) * 3.5);
  }
  ctx.lineTo(b.x + b.w - 6, LAY.tideFloor);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.broth, 0.2);
  ctx.fill();
  ctx.clip();
  for (const p of FLOOD) {
    if (p.y < tideY) continue;
    drawBead(ctx, c, p.x, p.y, 7);
  }
  ctx.restore();
}

/** The receptor: a V of two prongs that close on the messenger, and an inside arm that swings. */
export function drawReceptor(ctx, c, lay, relay, t) {
  const x = lay.receptorX;
  const fit = relay.fit, bend = relay.bend;
  const col = mix(c.s1, c.accent, fit * 0.55);
  const inn = { x: x + bend * 24, y: 112 };
  // the trunk through the wall
  ctx.save();
  ctx.translate(x, 0);
  ctx.rotate(bend * 0.14);
  rr(ctx, -11, 56, 22, 52, 10);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  rr(ctx, -9, 54, 18, 54, 9);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  // two prongs, opened into a V, closing on the fit
  const open = 0.66 - fit * 0.32;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(x, 64);
    ctx.rotate(s * open);
    rr(ctx, -8, -34, 16, 40, 8);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
    rr(ctx, -6, -36, 12, 40, 6);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, 0, -32, 5, 7);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.75);
    ctx.fill();
    ctx.restore();
  }
  // the inside arm: it swings out as the fold bends, and it watches
  const ir = 21;
  ctx.save();
  ctx.translate(x, 100);
  ctx.rotate(bend * 0.2);
  rr(ctx, -8, -4, 16, 22, 7);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  ctx.restore();
  blob(ctx, inn.x, inn.y + 3, ir + 2, ir * 0.9 + 2, 7, 0.07, 2.4 + bend);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, inn.x, inn.y, ir, ir * 0.9, 7, 0.07, 2.4 + bend);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, inn.x - ir * 0.34, inn.y - ir * 0.36, ir * 0.3, ir * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.75);
  ctx.fill();
  drawFace(ctx, c, inn.x, inn.y + 1, ir * 0.82, bend > 0.05 ? 'surprised' : 'wait', t, col);
  if (bend > 0.05) {
    ctx.beginPath();
    ctx.arc(inn.x, inn.y, ir + 8 + (1 - bend) * 10, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.accent, 0.5 * bend);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** The messenger molecule: a small two-lobed bead with a bright core. */
export function drawMessenger(ctx, c, x, y, r, o = {}) {
  const col = o.col ?? c.s4;
  const sq = o.squash ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, sq);
  for (const dx of [-r * 0.42, r * 0.4]) {
    ctx.beginPath();
    ctx.arc(dx, 2, dx < 0 ? r * 0.78 : r * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.34);
    ctx.fill();
  }
  for (const dx of [-r * 0.42, r * 0.4]) {
    ctx.beginPath();
    ctx.arc(dx, 0, dx < 0 ? r * 0.78 : r * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ellipse(ctx, -r * 0.6, -r * 0.5, r * 0.26, r * 0.15, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.9);
  ctx.fill();
  ctx.restore();
}

/** Where the one drawn messenger is: it rides in from the left and slots into the V. */
export function drawArriving(ctx, c, relay, lay, t) {
  const fit = relay.fit;
  const u = fit <= 0.3 ? fit / 0.3 : 1;
  const x = lay.receptorX - (1 - u) * Math.min(260, lay.receptorX - 34);
  const y = 10 + u * 30 + Math.sin(t * 2 + x * 0.02) * 2.5 * (1 - u);
  const extra = Math.max(0, relay.dots() - 1);
  for (let i = 0; i < extra; i++) {
    const px = ((lay.receptorX - 340 + i * 54 + t * 15) % 440) + 16;
    drawMessenger(ctx, c, px, 14 + i * 11, 8, { col: c.s4 });
  }
  drawMessenger(ctx, c, x, y, 12, { col: c.s4, squash: 1 - 0.28 * fit });
}

/** Glucose leaving for the blood: a sample of beads streaming away along the top. */
export function drawOutgoing(ctx, c, relay, t) {
  if (relay.out <= 0) return;
  const n = Math.max(3, Math.min(18, Math.round(Math.log10(relay.out + 1) * 7)));
  for (let i = 0; i < n; i++) {
    const row = i % 3;
    const speed = 24 + (i % 5) * 10;
    const x = ((i * 79 + t * speed) % (W + 90)) - 45;
    const y = 12 + row * 15 + Math.sin(t * 2 + i) * 2;
    drawBead(ctx, c, x, y, 6);
  }
}

/** One relay protein in a tile: a blob with a cleft that opens when it is lit. */
export function drawStation(ctx, c, x, y, w, o = {}) {
  const on = o.on ?? 0;
  const lit = o.lit ?? false;
  const th = o.th ?? LAY.tile.h;
  const cx = x + w / 2, cy = y + th * 0.44, r = th * 0.28;
  const base = lit ? c.s5 : (o.alt ? c.s7 : c.s1);
  const col = mix(base, c.bgSurface, (1 - on) * 0.5);
  rr(ctx, x, y + 4, w, th, 12);
  ctx.fillStyle = darken(mix(c.bgSurface, base, 0.22), 0.34);
  ctx.fill();
  rr(ctx, x, y, w, th, 12);
  ctx.fillStyle = mix(c.bgSurface, base, 0.2 + 0.2 * on);
  ctx.fill();
  ctx.strokeStyle = alpha(mix(base, c.bgDeep, 0.35), 0.5 + 0.5 * on);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the protein: it swells a little as the wave reaches it
  const pop = 0.9 + 0.14 * outBack(Math.min(1, on * 1.4));
  const rr0 = r * (0.92 + 0.1 * on);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.translate(-cx, -cy);
  blob(ctx, cx, cy + 3, rr0 + 2, rr0 * 0.9 + 2, 7, 0.06, 3.1 + on);
  ctx.fillStyle = darken(col, 0.34);
  ctx.fill();
  blob(ctx, cx, cy, rr0, rr0 * 0.9, 7, 0.06, 3.1 + on);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, cx - rr0 * 0.34, cy - rr0 * 0.52, rr0 * 0.26, rr0 * 0.14, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.75);
  ctx.fill();
  ctx.restore();
  // the cleft, bitten out of the right: shut and dark, then open and bright
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.translate(-cx, -cy);
  ellipse(ctx, cx + rr0 * 0.8, cy + rr0 * 0.05, rr0 * (0.15 + 0.17 * on), rr0 * (0.19 + 0.24 * on));
  ctx.fillStyle = alpha(darken(base, 0.5), on > 0.15 ? 0.92 : 0.7);
  ctx.fill();
  ctx.restore();
  if (on > 0.3) drawMessenger(ctx, c, cx + rr0 * 0.86, cy + rr0 * 0.05, rr0 * 0.2, { col: c.s4 });
  if (o.tag) {
    ctx.save();
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(o.tag, cx, y + 15);
    ctx.restore();
  }
  drawFace(ctx, c, cx - rr0 * 0.28, cy + 2, rr0 * 0.8,
    on > 0.5 ? 'happy' : on > 0.05 ? 'surprised' : 'wait', o.t ?? 0, col);
  if (o.count != null) {
    pill(ctx, c, compact(o.count), cx, y + th - 18, {
      bg: on > 0.5 ? base : c.raised, ink: on > 0.5 ? undefined : c.label, size: o.chipSize ?? 15,
    });
  }
}

/** A face on a body colour: two eyes and a mouth, derived from the body so it reads in both themes. */
export function drawFace(ctx, c, x, y, r, mood, t, body) {
  const white = lighten(body, 0.88), pupil = darken(body, 0.8);
  const ex = r * 0.34, ey = y - r * 0.12, er = r * 0.26;
  const blink = Math.sin(t * 1.2 + x * 0.01) > 0.965 ? 0.14 : 1;
  for (const s of [-1, 1]) {
    if (mood === 'angry') {
      ctx.strokeStyle = darken(body, 0.6);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s * ex - 5, ey - 5);
      ctx.lineTo(x + s * ex + 5, ey + 4);
      ctx.stroke();
    } else {
      ellipse(ctx, x + s * ex, ey, er, er * 1.15 * blink);
      ctx.fillStyle = white;
      ctx.fill();
      ellipse(ctx, x + s * ex + er * 0.2, ey + er * 0.18, er * 0.58, er * 0.64 * blink);
      ctx.fillStyle = pupil;
      ctx.fill();
    }
  }
  ctx.strokeStyle = darken(body, 0.62);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + r * 0.24, r * 0.24, 0.14 * Math.PI, 0.86 * Math.PI);
  else if (mood === 'sad' || mood === 'angry') ctx.arc(x, y + r * 0.52, r * 0.24, 1.16 * Math.PI, 1.84 * Math.PI);
  else if (mood === 'surprised') ctx.arc(x, y + r * 0.32, r * 0.14, 0, Math.PI * 2);
  else {
    ctx.moveTo(x - r * 0.18, y + r * 0.3);
    ctx.lineTo(x + r * 0.18, y + r * 0.3);
  }
  ctx.stroke();
}

/** The sugar bank: a tray with a rim, packed with glucose that empties as it pays out. */
export function drawBank(ctx, c, box, frac, t) {
  const b = box;
  const wood = mix(c.wood, c.bgDeep, 0.42);
  const lip = 30;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 14);
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = wood;
  ctx.fill();
  const inner = { x: b.x + 8, y: b.y + 8, w: b.w - 16, h: b.h - 16 };
  ctx.save();
  rr(ctx, inner.x, inner.y, inner.w, inner.h, 9);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.broth, 0.2);
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
  const cols = Math.max(6, Math.round((inner.w - 20) / 19));
  const rows = 4;
  const step = (inner.w - 22) / cols;
  const shown = Math.round(frac * cols * rows);
  const floor = b.y + b.h - lip - 5;
  for (let k = 0; k < shown; k++) {
    const row = Math.floor(k / cols);
    const col = k % cols;
    const jit = ((col * 7 + row * 13) % 5) - 2;
    drawBead(ctx, c, inner.x + 11 + col * step + jit, floor - row * 15 + (jit > 1 ? 3 : 0), 8);
  }
  ctx.restore();
  ctx.strokeStyle = alpha(darken(wood, 0.45), 0.9);
  ctx.lineWidth = 3;
  rr(ctx, inner.x, inner.y, inner.w, inner.h, 9);
  ctx.stroke();
  // the face on the front lip
  const mood = frac > 0.5 ? 'happy' : frac > 0.15 ? 'wait' : 'sad';
  drawFace(ctx, c, b.x + 56, b.y + b.h - lip / 2 - 3, lip * 0.68, mood, t, darken(wood, 0.34));
}

/** A glucose bead: the course's hexagon, scaled down. */
export function drawBead(ctx, c, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 16, r / 16);
  drawGlucose(ctx, c, 0, 0, false);
  ctx.restore();
}

/** The out card: a big held number, with the full figure under it when there is room. */
/** Where a station's protein sits, so a scene can point a leader at it. */
export function stationPoint(lay, i) {
  const t = lay.tiles[Math.max(0, Math.min(lay.tiles.length - 1, i))];
  return { x: t.x + t.w / 2, y: t.y + lay.th * 0.44 };
}

/** A chip with a dashed leader to the thing it names. */
export function taggedPill(ctx, c, text, x, y, tx, ty, o = {}) {
  const r = pill(ctx, c, text, x, y, o);
  leader(ctx, r.x0 + r.w / 2, r.y0 + r.h, tx, ty, o.ink ?? c.labelMuted, 0.7);
  return r;
}

export function drawOutCard(ctx, c, box, o) {
  const b = box;
  rr(ctx, b.x, b.y + 5, b.w, b.h, 12);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s3, 0.16), 0.32);
  ctx.fill();
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.16);
  ctx.fill();
  ctx.save();
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.labelMuted;
  ctx.fillText('glucose out', b.x + 14, b.y + 17);
  ctx.restore();
  const big = o.held.get('out', () => compact(o.n));
  const size = Math.min(36, Math.max(22, Math.round((b.w - 34) / (big.length * 0.62))));
  ctx.save();
  ctx.font = font(c, 800, size, true);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(big, b.x + 14, b.y + b.h * 0.5 + (o.tall ? 2 : -6));
  ctx.restore();
  const full = o.held.get('outfull', () => commas(o.n));
  if (full !== big) {
    pill(ctx, c, full, b.x + 14, b.y + b.h - 18, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
  }
  if (o.note) pill(ctx, c, o.note, b.x + b.w - 12, b.y + 17, { bg: c.bad, size: 14, align: 'right' });
  else {
    drawBead(ctx, c, b.x + b.w - 26, b.y + 17, 8);
    drawBead(ctx, c, b.x + b.w - 46, b.y + 21, 6);
  }
}

/** A dashed arrow along the relay, from one station's protein to the next. */
export function drawRelayArrow(ctx, c, x1, y1, x2, y2, on, col) {
  const lit = on > 0.4;
  ctx.save();
  ctx.strokeStyle = lit ? col : alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (!lit) ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2 + 2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.6) * 13, y2 - Math.sin(a - 0.6) * 13);
  ctx.lineTo(x2 - Math.cos(a + 0.6) * 13, y2 - Math.sin(a + 0.6) * 13);
  ctx.closePath();
  ctx.fillStyle = lit ? col : alpha(c.labelMuted, 0.8);
  ctx.fill();
  ctx.restore();
}

// -- deterministic decoration ---------------------------------------------------

const FLOOD = (() => {
  const rnd = mulberry32(5);
  const a = [];
  const cols = 30, rows = 10;
  const dx = (LAY.cell.w - 44) / cols, dy = (LAY.tideFloor - LAY.tideTop - 12) / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      a.push({
        x: LAY.cell.x + 22 + k * dx + (r % 2 ? dx * 0.5 : 0) + (rnd() - 0.5) * 5,
        y: LAY.tideTop + 8 + r * dy + (rnd() - 0.5) * 5,
      });
    }
  }
  return a;
})();
